import { NextResponse } from "next/server";
import { listAccountKeys } from "../../../lib/account";
import { requireSiteUser } from "../../../lib/loader-binary";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The signed-in user's own keys. */
export async function GET(request) {
  try {
    const auth = await requireSiteUser(request);
    if (auth.error) return reply({ error: auth.error }, auth.status);
    return reply({ keys: await listAccountKeys(getSupabaseAdmin(), auth.user) });
  } catch (error) {
    console.error("[account] keys failed:", error.message);
    return reply({ error: "Your keys could not be loaded." }, 500);
  }
}
