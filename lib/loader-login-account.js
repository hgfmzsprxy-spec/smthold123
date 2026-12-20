import { isBannedLicense, isFrozenLicense } from "./license-freeze";
import { isExpiredLicenseRecord } from "./loader-redeem";
import { isLoaderActiveLicense, licenseBelongsToProfile } from "./loader-subscription";
import { readBannedHwidSet } from "./hwid-bans";

const SELECT =
  "id, license_key, app_id, status, activated_at, expires_at, hwid, frozen_at, frozen_remaining_ms, discord_auth_user_id, discord_user_id";

async function fetchUsableLicenses(admin, profile, maintenanceAppIds) {
  const isActive = (row) => isLoaderActiveLicense(row, maintenanceAppIds);
  const { data, error } = await admin
    .from("licenses")
    .select(SELECT)
    .or(`discord_auth_user_id.eq.${profile.authUserId},discord_user_id.eq.${profile.discordUserId}`);
  if (error) throw error;

  const rows = (data || []).filter(
    (row) => licenseBelongsToProfile(row, profile) && !isBannedLicense(row)
  );

  // Machine (HWID) ban: a banned machine gets no usable licenses, locking it out
  // of every product until an admin unbans it in the Threat-Logs tab.
  let bannedHwids = new Set();
  try {
    bannedHwids = await readBannedHwidSet(
      rows.map((row) => row.hwid).filter(Boolean),
      admin
    );
  } catch (hwidBanError) {
    console.error("[loader-login] hwid ban check", hwidBanError);
  }

  return rows
    .filter((row) => !(row.hwid && bannedHwids.has(String(row.hwid).trim())))
    .filter((row) => isFrozenLicense(row) || !isExpiredLicenseRecord(row))
    .sort(
      (a, b) =>
        Number(isActive(b)) - Number(isActive(a)) ||
        (Date.parse(b.activated_at || "") || 0) - (Date.parse(a.activated_at || "") || 0),
    );
}

/**
 * Data of the loader's Account page. `licenses` has the most recently activated key of each
 * product with an active subscription, "slug=key;slug=key", URI-encoded.
 * `hwid` is the machine of the newest license that is not expired or banned; a frozen one counts too.
 * A license frozen because its product is in Maintenance is still listed (`maintenanceAppIds`).
 */
export async function buildLoaderAccount(admin, profile, user, appIdsBySlug, maintenanceAppIds = null) {
  const account = {
    username: String(profile.username || "").replace(/#0$/, ""),
    firstSignIn: String(Math.floor((Date.parse(user.created_at || "") || 0) / 1000)),
    hwidLock: "",
    hwid: "",
    licenses: "",
  };
  try {
    const rows = await fetchUsableLicenses(admin, profile, maintenanceAppIds);
    const slugs = new Map(Object.entries(appIdsBySlug).map(([slug, appId]) => [appId, slug]));
    account.hwid = String(rows.find((row) => row.hwid)?.hwid || "");
    account.hwidLock = account.hwid ? "Locked" : "Unlocked";
    account.licenses = rows
      .filter((row) => slugs.has(row.app_id) && isLoaderActiveLicense(row, maintenanceAppIds))
      .filter((row, index, active) => active.findIndex((other) => other.app_id === row.app_id) === index)
      .map((row) => `${slugs.get(row.app_id)}=${encodeURIComponent(row.license_key)}`)
      .join(";");
  } catch (error) {
    console.error("[loader-login] account licenses", error);
  }
  return account;
}
