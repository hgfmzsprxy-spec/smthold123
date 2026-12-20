import { openHandoff, pkceChallenge } from "../../../../../lib/loader-handoff";
import { loaderLoginResponse } from "../../../../../lib/loader-login-session";

export const dynamic = "force-dynamic";

/**
 * Desktop loader side of "Launch": trades the sealed code (from /api/loader-login/handoff) for the login,
 * only with the PKCE verifier whose challenge the code was made for. Same response as the other logins.
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const payload = openHandoff(body?.code);
    const verifier = String(body?.verifier || "");
    if (!payload || !(payload.exp > Date.now()) || !verifier || pkceChallenge(verifier) !== payload.ch) {
      return Response.json({ error: "Login failed. Try again." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }
    return await loaderLoginResponse("refresh_token", { refresh_token: String(payload.rt || "") });
  } catch (error) {
    return Response.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
