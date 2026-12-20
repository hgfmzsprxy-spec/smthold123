import { NextResponse } from "next/server";
import { isBannedLicense } from "../../../lib/license-freeze";
import {
  LICENSE_SELECT,
  LOADER_BUCKET,
  getCurrentLoader,
  listLoaderLicenses,
  profileHasLoaderAccess,
  publicLoaderMeta,
  requireSiteUser,
} from "../../../lib/loader-binary";
import { isExpiredLicenseRecord, normalizeLicenseStatus } from "../../../lib/loader-redeem";
import { licenseBelongsToProfile } from "../../../lib/loader-subscription";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

// License gate for the loader download on /loader.
//   GET               → current loader info (+ whether the signed-in user may download)
//   POST {check}      → signed out: is this key redeemable? (Not Activated only; nothing is changed)
//   POST {redeem}     → links a Not Activated license (any product) to the Discord account; it stays
//                       Not Activated (shown as locked to that user in the admin panel)
//   POST {download}   → short-lived signed URL, only for accounts with an Active or redeemed
//                       (Not Activated) license

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INACTIVE_STATUSES = new Set(["", "not activated", "inactive", "not_activated"]);

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function isInactive(license) {
  return !license.activated_at && !license.hwid && INACTIVE_STATUSES.has(normalizeLicenseStatus(license.status));
}

function ownerPatch(profile) {
  return {
    discord_auth_user_id: profile.authUserId,
    discord_user_id: profile.discordUserId || null,
    discord_username: profile.username,
    discord_avatar_url: profile.avatarUrl || null,
    ...(profile.email ? { discord_email: profile.email } : {}),
  };
}

export async function GET(request) {
  try {
    const admin = getSupabaseAdmin();
    const loader = publicLoaderMeta(await getCurrentLoader(admin));

    let signedIn = false;
    let licenses = [];
    if (request.headers.get("authorization")) {
      const auth = await requireSiteUser(request);
      if (!auth.error) {
        signedIn = true;
        // Only the signed-in owner gets their own keys (like the desktop loader's Account page).
        licenses = await listLoaderLicenses(admin, auth.profile);
      }
    }
    const hasAccess = licenses.length > 0;

    return json({
      ok: true,
      loader,
      signedIn,
      hasAccess,
      licenses,
      ...(signedIn && !hasAccess ? { message: NO_ACCESS_MESSAGE } : {}),
    });
  } catch (error) {
    return json({ error: error?.message || String(error) }, 500);
  }
}

const NO_ACCESS_MESSAGE = "No active subscription found. Redeem a license first.";

function cleanKey(rawKey) {
  const licenseKey = String(rawKey || "").trim();
  return licenseKey && licenseKey.length <= 128 ? licenseKey : "";
}

/**
 * Picks the key a redeem would use, or the reason it cannot be redeemed.
 * Only Not Activated keys can be redeemed; an activated one is refused.
 * With `profile`, a key already linked to that account counts as redeemed.
 */
async function resolveRedeemKey(admin, licenseKey, profile = null) {
  // Global: the key may belong to any product.
  const { data, error } = await admin.from("licenses").select(LICENSE_SELECT).eq("license_key", licenseKey);
  if (error) throw error;
  const rows = data || [];
  if (!rows.length) return { error: "License not found.", status: 404 };

  const own = profile ? rows.find((row) => licenseBelongsToProfile(row, profile)) : null;
  if (own) {
    if (isBannedLicense(own)) return { error: "This license is not available.", status: 403 };
    if (isExpiredLicenseRecord(own)) return { error: "This license has expired.", status: 403 };
    if (!isInactive(own)) return { error: "This license is already activated.", status: 409 };
    return { alreadyOwn: true };
  }

  const usable = rows.filter((row) => !isBannedLicense(row) && !isExpiredLicenseRecord(row));
  if (!usable.length) {
    return isBannedLicense(rows[0])
      ? { error: "This license is not available.", status: 403 }
      : { error: "This license has expired.", status: 403 };
  }

  const inactive = usable.filter(isInactive);
  if (!inactive.length) return { error: "This license is already activated.", status: 409 };

  const key = inactive.find((row) => !row.discord_auth_user_id && !row.discord_user_id);
  if (!key) return { error: "This license belongs to another Discord account.", status: 403 };
  return { key };
}

// Before the Discord sign-in: tells the page whether the key can be redeemed, without claiming it.
async function check(admin, rawKey) {
  const licenseKey = cleanKey(rawKey);
  if (!licenseKey) return json({ ok: false, error: "Enter your license key." }, 400);
  const result = await resolveRedeemKey(admin, licenseKey);
  if (result.error) return json({ ok: false, error: result.error }, result.status);
  return json({ ok: true, message: "License found. Sign in with Discord to link it." });
}

async function redeem(admin, profile, rawKey) {
  const licenseKey = cleanKey(rawKey);
  if (!licenseKey) return json({ ok: false, error: "Enter your license key." }, 400);

  const result = await resolveRedeemKey(admin, licenseKey, profile);
  if (result.error) return json({ ok: false, error: result.error }, result.status);
  if (result.alreadyOwn) {
    return json({ ok: true, hasAccess: true, message: "This license is already on your account." });
  }
  const { key } = result;

  // Link only: the key stays inactive (its time starts at the first launch).
  // Guarded so two concurrent redeems cannot both claim it.
  const { data: updated, error: updateError } = await admin
    .from("licenses")
    .update(ownerPatch(profile))
    .eq("id", key.id)
    .is("discord_auth_user_id", null)
    .is("discord_user_id", null)
    .is("activated_at", null)
    .is("hwid", null)
    .select("id");
  if (updateError) throw updateError;
  if ((updated || []).length !== 1) return json({ ok: false, error: "This license was just used." }, 409);

  return json({ ok: true, hasAccess: true, message: "License redeemed. You can download the loader now." });
}

async function download(admin, profile) {
  if (!(await profileHasLoaderAccess(admin, profile))) {
    return json({ ok: false, error: NO_ACCESS_MESSAGE }, 403);
  }
  const current = await getCurrentLoader(admin);
  if (!current) return json({ ok: false, error: "The loader is not available yet." }, 404);

  const signed = await admin.storage
    .from(LOADER_BUCKET)
    .createSignedUrl(current.entry.name, 60, { download: current.filename });
  if (signed.error || !signed.data?.signedUrl) {
    return json({ ok: false, error: signed.error?.message || "Could not prepare the download." }, 500);
  }
  return json({ ok: true, url: signed.data.signedUrl, filename: current.filename });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const admin = getSupabaseAdmin();

    // The only action that works signed out: validate a key before sending the user to Discord.
    if (body?.action === "check") return await check(admin, body.licenseKey);

    const auth = await requireSiteUser(request);
    if (auth.error) return json({ ok: false, error: auth.error }, auth.status);

    if (body?.action === "redeem") return await redeem(admin, auth.profile, body.licenseKey);
    if (body?.action === "download") return await download(admin, auth.profile);
    return json({ ok: false, error: "Unknown action." }, 400);
  } catch (error) {
    return json({ ok: false, error: error?.message || String(error) }, 500);
  }
}
