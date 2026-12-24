import { getLicenseRemainingMs } from "./license-freeze";
import { LOADER_APP_IDS } from "./loader-redeem";
import { licenseBelongsToProfile, resolveSubscriptionMode } from "./loader-subscription";

const KEY_SELECT =
  "id, license_key, app_id, status, activated_at, expires_at, duration_value, duration_unit, frozen_at, frozen_remaining_ms, discord_auth_user_id, discord_user_id";
const MODE_ORDER = ["active", "frozen", "pending", "banned"];

/**
 * The Discord id confirmed by Discord itself. `user_metadata` is skipped on purpose:
 * people can edit it, and this id decides whose keys are shown.
 */
function getVerifiedProfile(user) {
  const discord = (user.identities || []).find((identity) => identity?.provider === "discord")?.identity_data || {};
  const discordUserId = [discord.provider_id, discord.sub].map(String).find((id) => /^\d{17,20}$/.test(id)) || "";
  return { authUserId: user.id, discordUserId };
}

/** Every key linked to this account that has not expired, best ones first. */
export async function listAccountKeys(admin, user) {
  const profile = getVerifiedProfile(user);
  const filters = [`discord_auth_user_id.eq.${profile.authUserId}`];
  if (profile.discordUserId) filters.push(`discord_user_id.eq.${profile.discordUserId}`);

  const { data, error } = await admin.from("licenses").select(KEY_SELECT).or(filters.join(","));
  if (error) throw error;
  const licenses = (data || []).filter((license) => licenseBelongsToProfile(license, profile));
  if (!licenses.length) return [];

  const appIds = [...new Set(licenses.map((license) => license.app_id))];
  const { data: apps } = await admin.from("applications").select("app_id, name").in("app_id", appIds);
  const names = new Map((apps || []).map((app) => [app.app_id, app.name]));
  const slugs = new Map(Object.entries(LOADER_APP_IDS).map(([slug, appId]) => [appId, slug]));

  return licenses
    .map((license) => {
      const remaining = getLicenseRemainingMs(license);
      return {
        id: license.id,
        key: license.license_key,
        slug: slugs.get(license.app_id) || "",
        product: names.get(license.app_id) || "Product",
        // Freezing an application freezes its licenses. The loader still calls them active, here they show as frozen.
        mode: resolveSubscriptionMode(license),
        remainingMs: Number.isFinite(remaining) ? remaining : null,
        activatedAt: license.activated_at || null,
      };
    })
    .filter(({ mode }) => mode !== "expired")
    .sort(
      (a, b) =>
        MODE_ORDER.indexOf(a.mode) - MODE_ORDER.indexOf(b.mode) ||
        (Date.parse(b.activatedAt || "") || 0) - (Date.parse(a.activatedAt || "") || 0)
    );
}
