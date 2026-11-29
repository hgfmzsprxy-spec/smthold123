import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { requireAdmin } from "../../../../lib/admin-auth";
import { assertPermission } from "../../../../lib/panel-permissions";
import { appendProductEvents, findApplicationById } from "../../../../lib/application-changelogs";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";

// Records real changes of applications.version and applications.status so the loader's
// recent changes can show them. Only the fields that actually changed are recorded.
export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const denied = assertPermission(auth.permissions, "changelogs.edit");
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    const applicationId = String(body?.applicationId || "").trim();
    const fromVersion = String(body?.fromVersion || "").trim();
    const toVersion = String(body?.toVersion || "").trim();
    const fromStatus = String(body?.fromStatus || "").trim();
    const toStatus = String(body?.toStatus || "").trim();

    if (!applicationId) {
      return NextResponse.json({ error: "applicationId is required." }, { status: 400 });
    }

    const changedAt = new Date().toISOString();
    const events = [];
    if (toVersion && toVersion !== fromVersion) {
      events.push({ id: randomUUID(), kind: "version", from_version: fromVersion, to_version: toVersion, changed_at: changedAt });
    }
    if (toStatus && toStatus !== fromStatus) {
      events.push({ id: randomUUID(), kind: "status", from_status: fromStatus, to_status: toStatus, changed_at: changedAt });
    }
    if (!events.length) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const admin = getSupabaseAdmin();
    const app = await findApplicationById(applicationId, admin);
    if (!app) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const store = await appendProductEvents(applicationId, events, admin);
    return NextResponse.json({ ok: true, events: store.events });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
