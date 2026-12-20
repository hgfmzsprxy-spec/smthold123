import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/admin-auth";
import { assertPermission } from "../../../../lib/panel-permissions";
import { banHwid, readHwidBans, unbanHwid } from "../../../../lib/hwid-bans";
import {
  readThreatLogsForHwids,
  signThreatScreenshots,
} from "../../../../lib/loader-threat-logs";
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
    const bans = await readHwidBans(admin);

    // Enrich each ban with the newest matching threat log (detail / session / shots).
    const logs = await readThreatLogsForHwids(
      bans.map((ban) => ban.hwid),
      admin
    ).catch(() => []);
    await signThreatScreenshots(logs, admin).catch(() => {});

    const latestByHwid = new Map();
    for (const log of logs) {
      // logs are newest-first, so the first seen per hwid is the latest.
      if (log.hwid && !latestByHwid.has(log.hwid)) latestByHwid.set(log.hwid, log);
    }

    const entries = bans.map((ban) => {
      const log = latestByHwid.get(ban.hwid) || null;
      const manual = String(ban.type || "").toLowerCase() === "manual";
      return {
        hwid: ban.hwid,
        ban_source: manual ? "manual" : "auto",
        type: ban.type,
        reason: ban.reason,
        created_at: ban.created_at,
        discord_user_id: ban.discord_user_id,
        discord_username: ban.discord_username,
        detail: log?.detail || (manual ? "" : ban.reason) || "",
        session_id: log?.session_id || "",
        last_detected_at: log?.created_at || "",
        os: log?.os || "",
        loader_version: log?.loader_version || "",
        screenshots: log?.screenshots || [],
      };
    });

    return NextResponse.json({ ok: true, entries });
  } catch (error) {
    console.error("GET banned-users ERROR:", error);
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
    const action = String(body?.action || "ban").trim().toLowerCase();
    const hwid = String(body?.hwid || "").trim();
    if (!hwid) {
      return NextResponse.json({ error: "hwid is required." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    if (action === "unban") {
      await unbanHwid(hwid, admin);
      return NextResponse.json({ ok: true, hwid, banned: false });
    }

    await banHwid(
      {
        hwid,
        reason: String(body?.reason || "manual").trim() || "manual",
        type: "manual",
        discord_user_id: String(body?.discord_user_id || "").trim(),
        discord_username: String(body?.discord_username || "").trim(),
      },
      admin
    );
    return NextResponse.json({ ok: true, hwid, banned: true });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
