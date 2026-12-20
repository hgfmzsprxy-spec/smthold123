// Server-side helpers for the desktop loader binary uploaded in
// /admin?view=applications (bucket `loader-binaries`), and for the
// license gate on the public /loader page.

import { createClient } from "@supabase/supabase-js";
import { isBannedLicense, isFrozenLicense } from "./license-freeze";
import { LOADER_APP_IDS, extractDiscordProfile, isExpiredLicenseRecord, normalizeLicenseStatus } from "./loader-redeem";
import { licenseBelongsToProfile } from "./loader-subscription";

export const LOADER_BUCKET = "loader-binaries";

const OBJECT_NAME_RE = /^\d{8}T\d{6}Z_[0-9a-f]{16}_(.+)$/i;

/** Original filename from a `<ts>_<sha16>_<name>` storage key. */
export function filenameFromObjectName(objectName) {
  const match = OBJECT_NAME_RE.exec(objectName || "");
  return match ? match[1] : objectName;
}

/**
 * The newest uploaded loader with its manifest, or null when nothing was
 * uploaded yet. `manifest` is null for old uploads that have none.
 */
export async function getCurrentLoader(admin) {
  const { data: entries, error } = await admin.storage
    .from(LOADER_BUCKET)
    .list("", { limit: 50, sortBy: { column: "created_at", order: "desc" } });
  if (error) throw error;

  const entry = (entries || []).find((item) => item && !item.name.endsWith(".json"));
  if (!entry) return null;

  let manifest = null;
  const dl = await admin.storage.from(LOADER_BUCKET).download(`${entry.name}.json`);
  if (!dl.error && dl.data) {
    try {
      manifest = JSON.parse(await dl.data.text());
    } catch {
      manifest = null;
    }
  }

  return {
    entry,
    manifest,
    filename: String(manifest?.filename || "").trim() || filenameFromObjectName(entry.name),
  };
}

/** Fields of the current loader that are safe to show to anyone. */
export function publicLoaderMeta(current) {
  if (!current) return null;
  const { entry, manifest, filename } = current;
  return {
    filename,
    version: manifest?.loader_version || null,
    size_bytes: manifest?.size_bytes ?? entry.metadata?.size ?? null,
    sha256: manifest?.sha256 || null,
    uploaded_at: manifest?.uploaded_at || entry.created_at || null,
  };
}

/** Validates the Supabase access token from `Authorization: Bearer …`. */
export async function requireSiteUser(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return { error: "Sign in with Discord first.", status: 401 };

  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  if (!url || !anonKey) return { error: "Server misconfigured.", status: 500 };

  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return { error: "Your session expired. Sign in again.", status: 401 };

  const profile = extractDiscordProfile(data.user);
  if (!profile.authUserId) return { error: "Sign in with Discord first.", status: 401 };
  return { user: data.user, profile };
}

const LICENSE_SELECT =
  "id, license_key, app_id, status, activated_at, expires_at, hwid, discord_auth_user_id, discord_user_id, discord_username, discord_avatar_url, discord_email";

/** Every license (any product) linked to this Discord account. */
export async function findProfileLicenses(admin, profile) {
  const filters = [`discord_auth_user_id.eq.${profile.authUserId}`];
  if (profile.discordUserId) filters.push(`discord_user_id.eq.${profile.discordUserId}`);
  const { data, error } = await admin.from("licenses").select(LICENSE_SELECT).or(filters.join(","));
  if (error) throw error;
  return (data || []).filter((row) => licenseBelongsToProfile(row, profile));
}

const ACTIVE_STATUSES = new Set(["active", "activated"]);
const NOT_ACTIVATED_STATUSES = new Set(["", "not activated", "inactive", "not_activated"]);

/**
 * Whether a license linked to the account grants the loader download. Only two cases do:
 *   - Active / Activated and not expired (no expiry = lifetime), or
 *   - redeemed but still Not Activated (never started, no HWID).
 * Expired, Banned / Revoked / Disabled, Freezed / Paused and any other status do not.
 */
export function grantsLoaderDownload(license) {
  if (!license || isBannedLicense(license) || isFrozenLicense(license) || isExpiredLicenseRecord(license)) {
    return false;
  }
  const status = normalizeLicenseStatus(license.status);
  if (ACTIVE_STATUSES.has(status)) return true;
  return NOT_ACTIVATED_STATUSES.has(status) && !license.activated_at && !license.hwid;
}

export async function profileHasLoaderAccess(admin, profile) {
  const licenses = await findProfileLicenses(admin, profile);
  return licenses.some(grantsLoaderDownload);
}

/**
 * The account's licenses that grant the loader, like the desktop loader's Account page: one per product
 * (Active first, then the most recently activated), with the product name and the key.
 * `activated` is false for a redeemed key that is still Not Activated.
 */
export async function listLoaderLicenses(admin, profile) {
  const usable = (await findProfileLicenses(admin, profile))
    .filter(grantsLoaderDownload)
    .map((row) => ({ row, active: ACTIVE_STATUSES.has(normalizeLicenseStatus(row.status)) }))
    .sort(
      (a, b) =>
        Number(b.active) - Number(a.active) ||
        (Date.parse(b.row.activated_at || "") || 0) - (Date.parse(a.row.activated_at || "") || 0),
    )
    .filter((item, index, all) => all.findIndex((other) => other.row.app_id === item.row.app_id) === index);
  if (!usable.length) return [];

  const appIds = [...new Set(usable.map((item) => item.row.app_id))];
  const { data: apps } = await admin.from("applications").select("app_id, name").in("app_id", appIds);
  const names = new Map((apps || []).map((app) => [app.app_id, app.name]));
  const slugs = new Map(Object.entries(LOADER_APP_IDS).map(([slug, appId]) => [appId, slug]));

  return usable.map(({ row, active }) => ({
    slug: slugs.get(row.app_id) || "",
    product: names.get(row.app_id) || row.app_id,
    key: row.license_key,
    activated: active,
    expires_at: row.expires_at || null,
  }));
}

export { LICENSE_SELECT };
