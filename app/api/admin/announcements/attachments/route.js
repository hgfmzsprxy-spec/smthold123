import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../../lib/admin-auth";
import { assertPermission } from "../../../../../lib/panel-permissions";
import {
  ATTACHMENT_MAX_PER_ANNOUNCEMENT,
  ATTACHMENT_VISIBILITIES,
  readAnnouncements,
  removeAnnouncementAttachmentFile,
  uploadAnnouncementAttachment,
  validateAttachmentFile,
  writeAnnouncements,
} from "../../../../../lib/announcements";
import { getSupabaseAdmin } from "../../../../../lib/supabase-admin";

// Screenshots on announcements. Admins with changelog permission only.
async function authorize(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return { error: auth.error };
  const denied = assertPermission(auth.permissions, "changelogs.edit");
  if (denied) return { error: denied };
  return { ok: true };
}

function findAnnouncement(items, announcementId) {
  const index = items.findIndex((entry) => entry.id === announcementId);
  return index < 0 ? null : { index, item: items[index] };
}

// Upload one screenshot to an existing announcement.
export async function POST(request) {
  try {
    const auth = await authorize(request);
    if (auth.error) return auth.error;

    const form = await request.formData().catch(() => null);
    const announcementId = String(form?.get("announcementId") || "").trim();
    const visibility = ATTACHMENT_VISIBILITIES.includes(String(form?.get("visibility") || ""))
      ? String(form.get("visibility"))
      : "hidden";
    const file = form?.get("file");

    if (!announcementId) return NextResponse.json({ error: "announcementId is required." }, { status: 400 });
    const fileError = validateAttachmentFile(file);
    if (fileError) return NextResponse.json({ error: fileError }, { status: 400 });

    const admin = getSupabaseAdmin();
    const items = await readAnnouncements(admin);
    const found = findAnnouncement(items, announcementId);
    if (!found) return NextResponse.json({ error: "Announcement not found. Post it first." }, { status: 404 });

    const current = Array.isArray(found.item.attachments) ? found.item.attachments : [];
    if (current.length >= ATTACHMENT_MAX_PER_ANNOUNCEMENT) {
      return NextResponse.json(
        { error: `An announcement can have at most ${ATTACHMENT_MAX_PER_ANNOUNCEMENT} attachments.` },
        { status: 400 }
      );
    }

    const attachment = await uploadAnnouncementAttachment(admin, announcementId, file, visibility);
    const next = [...items];
    next[found.index] = { ...found.item, attachments: [...current, attachment] };
    await writeAnnouncements(next, admin);
    return NextResponse.json({ ok: true, attachment });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}

// Change an attachment between visible and hidden.
export async function PATCH(request) {
  try {
    const auth = await authorize(request);
    if (auth.error) return auth.error;

    const body = await request.json().catch(() => ({}));
    const announcementId = String(body?.announcementId || "").trim();
    const attachmentId = String(body?.attachmentId || "").trim();
    const visibility = String(body?.visibility || "");
    if (!announcementId || !attachmentId || !ATTACHMENT_VISIBILITIES.includes(visibility)) {
      return NextResponse.json({ error: "announcementId, attachmentId and a valid visibility are required." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const items = await readAnnouncements(admin);
    const found = findAnnouncement(items, announcementId);
    if (!found) return NextResponse.json({ error: "Announcement not found." }, { status: 404 });

    const attachments = (found.item.attachments || []).map((entry) =>
      entry.id === attachmentId ? { ...entry, visibility } : entry
    );
    const next = [...items];
    next[found.index] = { ...found.item, attachments };
    await writeAnnouncements(next, admin);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}

// Delete one screenshot: its file and its entry.
export async function DELETE(request) {
  try {
    const auth = await authorize(request);
    if (auth.error) return auth.error;

    const body = await request.json().catch(() => ({}));
    const announcementId = String(body?.announcementId || "").trim();
    const attachmentId = String(body?.attachmentId || "").trim();
    if (!announcementId || !attachmentId) {
      return NextResponse.json({ error: "announcementId and attachmentId are required." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const items = await readAnnouncements(admin);
    const found = findAnnouncement(items, announcementId);
    if (!found) return NextResponse.json({ error: "Announcement not found." }, { status: 404 });

    const existing = found.item.attachments || [];
    const target = existing.find((entry) => entry.id === attachmentId);
    if (!target) return NextResponse.json({ error: "Attachment not found." }, { status: 404 });

    await removeAnnouncementAttachmentFile(admin, target.path);
    const next = [...items];
    next[found.index] = { ...found.item, attachments: existing.filter((entry) => entry.id !== attachmentId) };
    await writeAnnouncements(next, admin);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
