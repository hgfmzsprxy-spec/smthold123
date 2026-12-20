import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/admin-auth";
import { assertPermission } from "../../../../lib/panel-permissions";
import {
  deleteAllThreatLogs,
  deleteThreatLogById,
  readThreatLogs,
  signThreatScreenshots,
} from "../../../../lib/loader-threat-logs";
import { banHwid, readHwidBans, unbanHwid } from "../../../../lib/hwid-bans";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const denied = assertPermission(auth.permissions, "threats.view");
    if (denied) return denied;

    const admin = getSupabaseAdmin();
    let entries = [];
    try {
      entries = await readThreatLogs(admin);
      await signThreatScreenshots(entries, admin);
    } catch (e) {
      console.error("readThreatLogs error:", e);
      return NextResponse.json(
        { ok: false, error: e?.message || String(e), entries: [], banned_hwids: [] },
        { status: 500 }
      );
    }

    const bans = await readHwidBans(admin).catch(() => []);
    const bannedSet = new Set(bans.map((ban) => ban.hwid));
    for (const entry of entries) {
      entry.hwid_banned = Boolean(entry.hwid && bannedSet.has(entry.hwid));
    }

    return NextResponse.json({ ok: true, entries, banned_hwids: Array.from(bannedSet) });
  } catch (error) {
    console.error("GET threat-logs ERROR:", error);
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const denied = assertPermission(auth.permissions, "threats.edit");
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || "").trim().toLowerCase();
    const hwid = String(body?.hwid || "").trim();
    if (!hwid) {
      return NextResponse.json({ error: "hwid is required." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    if (action === "unban") {
      await unbanHwid(hwid, admin);
      return NextResponse.json({ ok: true, hwid, banned: false });
    }
    if (action === "ban") {
      await banHwid(
        {
          hwid,
          reason: String(body?.reason || "manual").trim(),
          type: "manual",
          discord_user_id: String(body?.discord_user_id || "").trim(),
          discord_username: String(body?.discord_username || "").trim(),
        },
        admin
      );
      return NextResponse.json({ ok: true, hwid, banned: true });
    }
    return NextResponse.json({ error: `Unsupported action "${action}".` }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const denied = assertPermission(auth.permissions, "threats.edit");
    if (denied) return denied;

    const admin = getSupabaseAdmin();
    const id = String(new URL(request.url).searchParams.get("id") || "").trim();

    const result = id
      ? await deleteThreatLogById(id, admin)
      : await deleteAllThreatLogs(admin);

    return NextResponse.json({ ok: true, deleted: result.deleted, ids: result.ids });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
