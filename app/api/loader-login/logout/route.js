import { callSupabaseAuth } from "../../../../lib/loader-login-session";

export const dynamic = "force-dynamic";

/** Ends the loader's own session, so its saved token stops working. Browser sessions are not touched. */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { data: session } = await callSupabaseAuth("token?grant_type=refresh_token", {
      refresh_token: String(body?.refreshToken || ""),
    });
    if (session?.access_token) await callSupabaseAuth("logout?scope=local", {}, session.access_token);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
