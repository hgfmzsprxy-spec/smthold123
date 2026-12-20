import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Desktop loader login: the loader opens this URL and the browser lands straight on Discord.
 * After that Supabase returns to the loader itself, on http://127.0.0.1:<port>/callback?code=...
 */
export function GET(request) {
  const params = request.nextUrl.searchParams;
  const port = Number(params.get("port"));
  const challenge = params.get("challenge") || "";
  const supabaseUrl = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, "");

  if (!Number.isInteger(port) || port < 1024 || port > 65535 || !/^[A-Za-z0-9_-]{43}$/.test(challenge)) {
    return NextResponse.json({ error: "Open the loader and click Login with Discord." }, { status: 400 });
  }
  if (!supabaseUrl) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 503 });
  }

  const url = new URL(`${supabaseUrl}/auth/v1/authorize`);
  url.searchParams.set("provider", "discord");
  url.searchParams.set("redirect_to", `http://127.0.0.1:${port}/callback`);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "s256");
  return NextResponse.redirect(url);
}
