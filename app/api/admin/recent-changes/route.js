import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/admin-auth";
import { assertPermission } from "../../../../lib/panel-permissions";
import {
  findApplicationById,
  readChangelogStore,
  removeProductEvents,
  writeChangelogStore,
} from "../../../../lib/application-changelogs";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";

// Permanently deletes the records behind one log in the loader's "Recent product changes" card.
// items: [{ kind: "changelog" | "version" | "status", id }]
export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const denied = assertPermission(auth.permissions, "changelogs.edit");
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    const applicationId = String(body?.applicationId || "").trim();
    const items = Array.isArray(body?.items) ? body.items : [];

    if (!applicationId || !items.length) {
      return NextResponse.json({ error: "applicationId and items are required." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const app = await findApplicationById(applicationId, admin);
    if (!app) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }

    const changelogIds = new Set(
      items.filter((item) => item?.kind === "changelog" && item?.id).map((item) => String(item.id))
    );
    const eventIds = items
      .filter((item) => item?.kind !== "changelog" && item?.id)
      .map((item) => String(item.id));

    let removedChangelogs = 0;
    if (changelogIds.size) {
      const store = await readChangelogStore(applicationId, admin);
      const entries = store.entries.filter((entry) => !changelogIds.has(entry.id));
      removedChangelogs = store.entries.length - entries.length;
      if (removedChangelogs) await writeChangelogStore(applicationId, entries, admin);
    }

    let removedEvents = 0;
    if (eventIds.length) {
      const result = await removeProductEvents(applicationId, eventIds, admin);
      removedEvents = result.removed;
    }

    return NextResponse.json({ ok: true, removedChangelogs, removedEvents });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
