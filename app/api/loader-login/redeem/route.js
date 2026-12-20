import { redeemForLoader } from "../../../../lib/loader-login-redeem";
import { loaderLoginResponse } from "../../../../lib/loader-login-session";
import { LOADER_APP_IDS } from "../../../../lib/loader-redeem";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

/**
 * Desktop loader "Redeem": signs in with the saved token, redeems the license and returns the refreshed
 * subscriptions. The answer is 200 even when the license is refused, because it carries the next token.
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    return await loaderLoginResponse(
      "refresh_token",
      { refresh_token: String(body?.refreshToken || "") },
      async (profile) => {
        const result = await redeemForLoader(getSupabaseAdmin(), profile, {
          licenseKey: body?.licenseKey,
          hwid: body?.hwid, // the loader's machine fingerprint: a new key is activated and locked to it
          preferredAppId: LOADER_APP_IDS[body?.productSlug],
          appIds: [...new Set(Object.values(LOADER_APP_IDS))],
        });
        const slug = Object.keys(LOADER_APP_IDS).find((entry) => LOADER_APP_IDS[entry] === result.appId) || "";
        return { redeemed: result.ok ? "yes" : "no", redeemMessage: result.message, redeemSlug: slug };
      },
    );
  } catch (error) {
    return Response.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
