import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { requireAdmin } from "../../../../lib/admin-auth";
import { assertPermission } from "../../../../lib/panel-permissions";
import {
  ANNOUNCEMENT_MAX_LENGTH,
  buildAnnouncementAuthor,
  normalizeAnnouncementBody,
  normalizeAnnouncementTitle,
  readAnnouncements,
  writeAnnouncements,
} from "../../../../lib/announcements";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";

// Create, edit and delete site announcements. Requires an admin with changelog permission.
async function authorize(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return { error: auth.error };
  const denied = assertPermission(auth.permissions, "changelogs.edit");
  if (denied) return { error: denied };
  return { ok: true, discord: auth.discord };
}

function validateBody(value) {
  const body = normalizeAnnouncementBody(value);
  if (!body) return { error: "Announcement text is required." };
  if (body.length > ANNOUNCEMENT_MAX_LENGTH) {
    return { error: `Announcement is longer than ${ANNOUNCEMENT_MAX_LENGTH} characters.` };
  }
  return { body };
}

export async function POST(request) {
  try {
    const auth = await authorize(request);
    if (auth.error) return auth.error;

    const payload = await request.json().catch(() => ({}));
    const checked = validateBody(payload?.body);
    if (checked.error) return NextResponse.json({ error: checked.error }, { status: 400 });
    const title = normalizeAnnouncementTitle(payload?.title);

    const admin = getSupabaseAdmin();
    const items = await readAnnouncements(admin);
    const now = new Date().toISOString();
    const item = {
      id: randomUUID(),
      title,
      body: checked.body,
      author: buildAnnouncementAuthor(auth.discord),
      created_at: now,
      updated_at: now,
    };
    await writeAnnouncements([item, ...items], admin);
    return NextResponse.json({ ok: true, item });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const auth = await authorize(request);
    if (auth.error) return auth.error;

    const payload = await request.json().catch(() => ({}));
    const id = String(payload?.id || "").trim();
    if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

    const checked = validateBody(payload?.body);
    if (checked.error) return NextResponse.json({ error: checked.error }, { status: 400 });

    const admin = getSupabaseAdmin();
    const items = await readAnnouncements(admin);
    const index = items.findIndex((entry) => entry.id === id);
    if (index < 0) return NextResponse.json({ error: "Announcement not found." }, { status: 404 });

    const updated = {
      ...items[index],
      title: normalizeAnnouncementTitle(payload?.title),
      body: checked.body,
      updated_at: new Date().toISOString(),
    };
    const next = [...items];
    next[index] = updated;
    await writeAnnouncements(next, admin);
    return NextResponse.json({ ok: true, item: updated });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const auth = await authorize(request);
    if (auth.error) return auth.error;

    const payload = await request.json().catch(() => ({}));
    const id = String(payload?.id || "").trim();
    if (!id) return NextResponse.json({ error: "id is required." }, { status: 400 });

    const admin = getSupabaseAdmin();
    const items = await readAnnouncements(admin);
    const next = items.filter((entry) => entry.id !== id);
    if (next.length === items.length) {
      return NextResponse.json({ error: "Announcement not found." }, { status: 404 });
    }
    await writeAnnouncements(next, admin);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
