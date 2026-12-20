import { loaderLoginResponse } from "../../../../lib/loader-login-session";

export const dynamic = "force-dynamic";

/** Desktop loader "remember me": signs in again with the refresh token saved by the loader. */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    return await loaderLoginResponse("refresh_token", { refresh_token: String(body?.refreshToken || "") });
  } catch (error) {
    return Response.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
