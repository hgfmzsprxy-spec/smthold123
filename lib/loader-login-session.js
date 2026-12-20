import { buildLoaderAccount } from "./loader-login-account";
import { formatFrozenSlugs, formatLoaderSubscriptions } from "./loader-login-subscriptions";
import { extractDiscordProfile, LOADER_APP_IDS } from "./loader-redeem";
import { fetchActiveLicensesForProfile, fetchMaintenanceAppIds } from "./loader-subscription";
import { getSupabaseAdmin } from "./supabase-admin";

/** Calls Supabase Auth as the public client. Throws only when Supabase cannot be reached. */
export async function callSupabaseAuth(path, body, accessToken = "") {
  const supabaseUrl = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const anonKey = String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  const response = await fetch(`${supabaseUrl}/auth/v1/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: anonKey,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  return { status: response.status, data: await response.json().catch(() => null) };
}

/**
 * Signs the loader in with a Supabase grant ("pkce" or "refresh_token") and returns what it shows.
 * 401 means the login is no longer valid; 503 means "try again later", the loader keeps its session then.
 * `action(profile)` runs for the signed-in user before the subscriptions are read; its result is added.
 */
export async function loaderLoginResponse(grantType, body, action = null) {
  const { status, data: session } = await callSupabaseAuth(`token?grant_type=${grantType}`, body);
  if (status === 429 || status >= 500) {
    return Response.json({ error: "Login service is unavailable. Try again later." }, { status: 503 });
  }
  const user = session?.user;
  if (status !== 200 || !user || !session.refresh_token) {
    return Response.json({ error: "Login failed. Try again." }, { status: 401 });
  }

  const profile = extractDiscordProfile(user);
  if (!profile.discordUserId) {
    return Response.json({ error: "This account is not connected to Discord." }, { status: 401 });
  }
  const identity = user.identities?.find((entry) => entry?.provider === "discord")?.identity_data || {};
  const displayName =
    identity.custom_claims?.global_name || user.user_metadata?.custom_claims?.global_name || profile.username;
  const extra = action ? await action(profile) : {};
  const admin = getSupabaseAdmin();
  // Licenses of a product in Maintenance are frozen, but the user keeps the subscription: still Active in the loader.
  const maintenanceAppIds = await fetchMaintenanceAppIds(admin, Object.values(LOADER_APP_IDS).filter(Boolean));
  const [activeLicenses, account] = await Promise.all([
    fetchActiveLicensesForProfile(admin, profile, maintenanceAppIds),
    buildLoaderAccount(admin, profile, user, LOADER_APP_IDS, maintenanceAppIds),
  ]);
  const subscriptions = formatLoaderSubscriptions(activeLicenses, LOADER_APP_IDS);
  const frozen = formatFrozenSlugs(activeLicenses, LOADER_APP_IDS);

  // The loader reads only string values.
  return Response.json(
    {
      discordUserId: profile.discordUserId,
      displayName: String(displayName),
      avatarUrl: profile.avatarUrl,
      // Products, not keys: two active keys for one product are one subscription.
      activeSubscriptions: String(subscriptions.split(";").filter(Boolean).length),
      subscriptions,
      // Products whose active key is frozen (Maintenance): loader marks them "(frozen)".
      frozen,
      // "Remember me": works once, every refresh returns the next one.
      refreshToken: session.refresh_token,
      ...account,
      ...extra,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
