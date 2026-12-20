import { getLicenseRemainingMs, isBannedLicense, isFrozenLicense } from "./license-freeze";
import { isExpiredLicenseRecord, normalizeLicenseStatus } from "./loader-redeem";
import { isActiveLinkedLicense, licenseBelongsToProfile } from "./loader-subscription";

const SELECT =
  "id, license_key, app_id, app_name, status, activated_at, expires_at, hwid, duration_value, duration_unit, frozen_at, frozen_remaining_ms, discord_auth_user_id, discord_user_id, discord_username, discord_avatar_url, discord_email";
const UNIT_MS = {
  seconds: 1000,
  minutes: 60 * 1000,
  hours: 60 * 60 * 1000,
  days: 24 * 60 * 60 * 1000,
  weeks: 7 * 24 * 60 * 60 * 1000,
  months: 30 * 24 * 60 * 60 * 1000, // same as the admin panel
};

class RedeemError extends Error {}

/** Infinity for lifetime keys, null when the key has no usable duration. */
function durationMs(license) {
  const unit = String(license.duration_unit || "").trim().toLowerCase();
  if (unit === "unlimited") return Number.POSITIVE_INFINITY;
  const ms = Number(license.duration_value) * UNIT_MS[unit];
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

export function formatDuration(ms) {
  const minutes = Math.round(ms / 60000);
  const parts = [
    [Math.floor(minutes / 1440), "Day"],
    [Math.floor(minutes / 60) % 24, "Hour"],
    [minutes % 60, "Minute"],
  ];
  return parts
    .filter(([value]) => value > 0)
    .map(([value, unit]) => `${value} ${unit}${value === 1 ? "" : "s"}`)
    .join(" ");
}

function ownerPatch(profile) {
  return {
    discord_auth_user_id: profile.authUserId,
    discord_user_id: profile.discordUserId,
    discord_username: profile.username,
    discord_avatar_url: profile.avatarUrl || null,
    ...(profile.email ? { discord_email: profile.email } : {}),
  };
}

/** Adds filters that make the update a no-op when the row changed since it was read. */
function unchanged(query, row, columns) {
  return columns.reduce(
    (result, column) => (row[column] == null ? result.is(column, null) : result.eq(column, row[column])),
    query.eq("id", row.id),
  );
}

async function updateUnchanged(admin, row, columns, patch) {
  const { data, error } = await unchanged(admin.from("licenses").update(patch), row, columns).select("id");
  if (error) throw error;
  return (data || []).length === 1;
}

async function findKey(admin, licenseKey, preferredAppId, appIds) {
  const { data, error } = await admin.from("licenses").select(SELECT).eq("license_key", licenseKey).in("app_id", appIds);
  if (error) throw error;
  return (data || []).find((row) => row.app_id === preferredAppId) || (data || [])[0] || null;
}

async function findOwnLicenses(admin, appId, profile) {
  const { data, error } = await admin
    .from("licenses")
    .select(SELECT)
    .eq("app_id", appId)
    .or(`discord_auth_user_id.eq.${profile.authUserId},discord_user_id.eq.${profile.discordUserId}`);
  if (error) throw error;
  return (data || []).filter((row) => licenseBelongsToProfile(row, profile));
}

/** The running (or frozen) subscription that gets the time of the new key. */
function pickRunning(licenses, now) {
  return licenses
    .filter((row) => isActiveLinkedLicense(row) || (isFrozenLicense(row) && row.activated_at))
    .map((row) => ({ row, remaining: getLicenseRemainingMs(row, now) }))
    .filter(({ remaining }) => remaining > 0)
    .sort((a, b) => b.remaining - a.remaining)[0]?.row;
}

function extensionPatch(license, addedMs) {
  if (addedMs === Number.POSITIVE_INFINITY) {
    return { expires_at: null, frozen_remaining_ms: null, frozen_at: null, duration_value: null, duration_unit: "unlimited" };
  }
  const patch = {};
  if (license.expires_at) patch.expires_at = new Date(new Date(license.expires_at).getTime() + addedMs).toISOString();
  if (isFrozenLicense(license) && license.frozen_remaining_ms != null) {
    patch.frozen_remaining_ms = Number(license.frozen_remaining_ms) + addedMs;
  }
  return patch;
}

async function extend(admin, running, key, profile, now) {
  const addedMs = durationMs(key);
  if (addedMs == null) throw new RedeemError("This license has no duration. Contact support.");

  // Use up the new key first. If two requests race, only one of them gets past this update.
  const usedAt = new Date(now).toISOString();
  const keyState = ["status", "activated_at", "hwid", "discord_auth_user_id"];
  const used = await updateUnchanged(admin, key, keyState, {
    ...ownerPatch(profile),
    status: "Active",
    activated_at: usedAt,
    expires_at: usedAt,
  });
  if (!used) throw new RedeemError("This license was just used.");

  let extended = false;
  try {
    const state = ["status", "expires_at", "frozen_remaining_ms"];
    extended = await updateUnchanged(admin, running, state, extensionPatch(running, addedMs));
  } finally {
    if (!extended) {
      // Give the key back, the time was not added.
      const { error } = await admin
        .from("licenses")
        .update({
          status: key.status,
          activated_at: key.activated_at,
          expires_at: key.expires_at,
          discord_auth_user_id: key.discord_auth_user_id,
          discord_user_id: key.discord_user_id,
          discord_username: key.discord_username,
          discord_avatar_url: key.discord_avatar_url,
          discord_email: key.discord_email,
        })
        .eq("id", key.id);
      if (error) console.error("[loader-redeem] could not give back license", key.id, error);
    }
  }
  if (!extended) throw new RedeemError("Your subscription just changed. Try again.");
  return addedMs === Number.POSITIVE_INFINITY ? "Subscription upgraded to Lifetime." : `Added ${formatDuration(addedMs)} to your subscription.`;
}

/**
 * The loader's machine fingerprint, in the products' format: "CPU=...|BOARD=...|GPU=...|RAM=...". Anything else
 * (an old loader sends none) is ignored, and the product binds the HWID itself at its first launch.
 */
function cleanHwid(value) {
  const hwid = String(value || "").trim();
  if (!hwid || hwid.length > 512 || !/^CPU=/i.test(hwid) || !/\|BOARD=/i.test(hwid)) return null;
  return hwid;
}

/**
 * Starts a key right away, the same way a product does at its first launch: status "Activated", activated now,
 * expiry counted from now, and locked to this machine when the loader sent its HWID.
 */
async function activateNow(admin, key, profile, hwid, now) {
  const ms = durationMs(key);
  if (ms == null) throw new RedeemError("This license has no duration. Contact support.");
  const activatedAt = new Date(now).toISOString();
  const activated = await updateUnchanged(admin, key, ["status", "activated_at", "hwid", "discord_auth_user_id", "discord_user_id"], {
    ...ownerPatch(profile),
    status: "Activated",
    activated_at: activatedAt,
    expires_at: ms === Number.POSITIVE_INFINITY ? null : new Date(now + ms).toISOString(),
    ...(hwid ? { hwid } : {}),
  });
  if (!activated) throw new RedeemError("This license was just used.");
  return ms === Number.POSITIVE_INFINITY
    ? "License activated: Lifetime."
    : `License activated: ${formatDuration(ms)}, counting from now.`;
}

async function redeem(admin, profile, licenseKey, preferredAppId, appIds, now, hwid) {
  const key = licenseKey ? await findKey(admin, licenseKey, preferredAppId, appIds) : null;
  if (!key) throw new RedeemError("License not found.");
  if (isBannedLicense(key)) throw new RedeemError("This license is not available.");

  const own = licenseBelongsToProfile(key, profile);
  if (!own && (key.discord_auth_user_id || key.discord_user_id)) {
    throw new RedeemError("This license belongs to another Discord account.");
  }
  if (isExpiredLicenseRecord(key)) throw new RedeemError("This license has expired or was already used.");

  // A key that already runs somewhere can be added to the account, but its time cannot be moved.
  const fresh = !key.activated_at && !key.hwid && normalizeLicenseStatus(key.status) === "not activated";
  if (fresh) {
    const running = pickRunning(await findOwnLicenses(admin, key.app_id, profile), now);
    if (running) {
      if (getLicenseRemainingMs(running, now) === Number.POSITIVE_INFINITY) {
        throw new RedeemError("You already have a lifetime subscription.");
      }
      return { appId: key.app_id, message: await extend(admin, running, key, profile, now) };
    }
  }
  // A key that was never started is activated on the spot (also one already on the account, still Not Activated).
  if (fresh) return { appId: key.app_id, message: await activateNow(admin, key, profile, hwid, now) };
  if (own) throw new RedeemError("This license is already on your account.");

  const linked = await updateUnchanged(admin, key, ["status", "discord_auth_user_id", "discord_user_id"], ownerPatch(profile));
  if (!linked) throw new RedeemError("This license was just used.");
  return { appId: key.app_id, message: "License added to your account." };
}

/**
 * Redeems a license for the signed-in Discord user. A new key is activated right away (its time starts now and it is
 * locked to the loader's HWID), or, when the user already has a running subscription for that product, its time is
 * added there and the key is used up.
 */
export async function redeemForLoader(admin, profile, { licenseKey, preferredAppId, appIds, hwid, now = Date.now() }) {
  try {
    const result = await redeem(admin, profile, String(licenseKey || "").trim(), preferredAppId, appIds, now, cleanHwid(hwid));
    return { ok: true, ...result };
  } catch (error) {
    if (error instanceof RedeemError) return { ok: false, appId: "", message: error.message };
    console.error("[loader-redeem]", error);
    return { ok: false, appId: "", message: "Could not redeem the license. Try again later." };
  }
}
