import { HANDOFF_TTL_MS, isPkceChallenge, sealHandoff } from "../../../../lib/loader-handoff";
import { callSupabaseAuth } from "../../../../lib/loader-login-session";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function fail(error, status) {
  return Response.json({ error }, { status, headers: NO_STORE });
}

/**
 * "Launch" on /loader: the signed-in site user asks for a code that signs the desktop loader in as them.
 * Body: { challenge } from the loader. Auth: the site session (Bearer access token).
 * A new Supabase session is minted for the loader (admin magic link, verified right here, nothing is e-mailed),
 * so the site's own session and refresh token are never shared or rotated.
 */
export async function POST(request) {
  try {
    const header = request.headers.get("authorization") || "";
    const accessToken = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!accessToken) return fail("Log in on the site first.", 401);

    const body = await request.json().catch(() => ({}));
    const challenge = String(body?.challenge || "");
    if (!isPkceChallenge(challenge)) return fail("Open the loader first.", 400);

    const admin = getSupabaseAdmin();
    const { data: userData, error: userError } = await admin.auth.getUser(accessToken);
    const user = userData?.user;
    if (userError || !user) return fail("Log in on the site first.", 401);
    if (!user.email) return fail("This account has no e-mail. Use Login with Discord in the loader.", 400);

    const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: "magiclink", email: user.email });
    const tokenHash = link?.properties?.hashed_token;
    if (linkError || !tokenHash) return fail("Login service is unavailable. Try again later.", 503);

    const { status, data: session } = await callSupabaseAuth("verify", { type: "magiclink", token_hash: tokenHash });
    if (status !== 200 || !session?.refresh_token || session.user?.id !== user.id) {
      return fail("Login service is unavailable. Try again later.", 503);
    }

    const code = sealHandoff({
      rt: session.refresh_token,
      ch: challenge,
      uid: user.id,
      exp: Date.now() + HANDOFF_TTL_MS,
    });
    return Response.json({ code }, { headers: NO_STORE });
  } catch (error) {
    return fail(error?.message || String(error), 500);
  }
}
