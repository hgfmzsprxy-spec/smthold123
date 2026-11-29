import { requireAdmin } from "../../../lib/admin-auth";
import { assertPermission } from "../../../lib/panel-permissions";
import { publicAnnouncementAttachments, readAnnouncements, withAuthorProfile } from "../../../lib/announcements";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

// Public list of announcements. Admins (valid token with changelog permission) also get canManage.
export async function GET(request) {
  try {
    const admin = getSupabaseAdmin();
    const stored = await readAnnouncements(admin);
    // Attachments go out as short-lived signed links; storage paths never leave the server.
    const items = await Promise.all(
      stored.map(async (item) => ({
        ...item,
        author: withAuthorProfile(item.author),
        attachments: await publicAnnouncementAttachments(admin, item.attachments),
      }))
    );

    let canManage = false;
    if ((request.headers.get("authorization") || "").startsWith("Bearer ")) {
      const auth = await requireAdmin(request);
      canManage = !auth.error && !assertPermission(auth.permissions, "changelogs.edit");
    }

    return Response.json({ items, canManage });
  } catch (error) {
    return Response.json({ error: error?.message || String(error), items: [], canManage: false }, { status: 500 });
  }
}
