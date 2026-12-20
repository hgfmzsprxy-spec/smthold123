import { NextResponse } from "next/server";
import { LOADER_BUCKET, getCurrentLoader, profileHasLoaderAccess, requireSiteUser } from "../../../lib/loader-binary";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

// Download of the newest Loader.exe uploaded in /admin?view=applications.
//
// No longer public: the caller must send the site session (`Authorization: Bearer <supabase access token>`)
// of a Discord account with an Active or redeemed (Not Activated) license. The answer is a short-lived
// signed URL, never the file itself. The /loader page uses /api/loader-access (same rules); admins use
// /api/admin/loader-binary?download=1.

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(body, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request) {
  try {
    const auth = await requireSiteUser(request);
    if (auth.error) return json({ ok: false, error: auth.error }, auth.status);

    const admin = getSupabaseAdmin();
    if (!(await profileHasLoaderAccess(admin, auth.profile))) {
      return json({ ok: false, error: "No active subscription found. Redeem a license first." }, 403);
    }

    const current = await getCurrentLoader(admin);
    if (!current) return json({ ok: false, error: "No loader binary has been uploaded yet." }, 404);

    const signed = await admin.storage
      .from(LOADER_BUCKET)
      .createSignedUrl(current.entry.name, 60, { download: current.filename });
    if (signed.error || !signed.data?.signedUrl) {
      return json({ ok: false, error: signed.error?.message || "Could not sign download URL." }, 500);
    }
    return json({ ok: true, url: signed.data.signedUrl, filename: current.filename });
  } catch (error) {
    return json({ ok: false, error: error?.message || String(error) }, 500);
  }
}
