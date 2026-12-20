import { NextResponse } from "next/server";
import { isHwidBanned } from "../../../lib/hwid-bans";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

// Startup gate for the loader: is this machine (HWID) banned?
// Accepts GET ?hwid=... or POST { hwid }. Open, like the other loader endpoints.
async function resolve(hwid) {
  const id = String(hwid || "").trim();
  if (!id) {
    return NextResponse.json({ ok: false, banned: false, error: "hwid is required." }, { status: 400 });
  }
  try {
    const banned = await isHwidBanned(id, getSupabaseAdmin());
    return NextResponse.json({ ok: true, banned: Boolean(banned) });
  } catch (error) {
    // Fail-open: on a backend error the loader should still run.
    return NextResponse.json({ ok: false, banned: false, error: error?.message || String(error) });
  }
}

export async function GET(request) {
  const hwid = new URL(request.url).searchParams.get("hwid");
  return resolve(hwid);
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  return resolve(body?.hwid || body?.hardware_id || body?.hardwareId);
}
