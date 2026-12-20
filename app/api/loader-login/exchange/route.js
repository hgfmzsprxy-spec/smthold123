import { loaderLoginResponse } from "../../../../lib/loader-login-session";

export const dynamic = "force-dynamic";

/**
 * Desktop loader login: trades the OAuth code for the Discord profile.
 * The code works only with the verifier that never left the loader (PKCE).
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    return await loaderLoginResponse("pkce", {
      auth_code: String(body?.code || ""),
      code_verifier: String(body?.verifier || ""),
    });
  } catch (error) {
    return Response.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
