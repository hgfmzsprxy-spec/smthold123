import { NextResponse } from "next/server";
import {
  appendThreatLog,
  buildThreatLogRow,
  uploadThreatScreenshots,
} from "../../../lib/loader-threat-logs";
import { banHwid } from "../../../lib/hwid-bans";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Written by the loader's self-protection layer when it detects a threat, right
// before it terminates. Open by default so a detection is never lost; set
// LOADER_THREAT_LOG_SECRET to require the loader to send a matching x-loader-token.
export async function POST(request) {
  try {
    const secret = String(process.env.LOADER_THREAT_LOG_SECRET || "").trim();
    if (secret) {
      const token = String(request.headers.get("x-loader-token") || "").trim();
      if (token !== secret) {
        return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
      }
    }

    const body = await request.json().catch(() => ({}));
    const row = buildThreatLogRow(body || {});

    if (!row.type && !row.detail && !row.hwid) {
      return NextResponse.json({ error: "Empty report." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();

    // Store the monitor screenshots (base64 -> private bucket), keep only paths.
    row.screenshots = await uploadThreatScreenshots(body?.screenshots, admin).catch(() => []);

    const written = await appendThreatLog(row, admin);

    // Every detection bans the machine (HWID) — reversible from the admin tab.
    if (row.hwid) {
      await banHwid(
        {
          hwid: row.hwid,
          reason: `${row.type || "threat"}${row.detail ? `: ${row.detail}` : ""}`,
          type: row.type,
          discord_user_id: row.discord_user_id,
          discord_username: row.discord_username,
        },
        admin
      ).catch(() => {});
    }

    return NextResponse.json({ ok: true, entry: written.entry });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
