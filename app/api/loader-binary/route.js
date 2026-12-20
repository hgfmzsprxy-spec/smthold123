import { LOADER_BUCKET, getCurrentLoader } from "../../../lib/loader-binary";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

// Raw bytes of the newest uploaded Loader.exe. The desktop loader downloads this when the user
// accepts the update prompt (MAIN-LOADER/src/core/selfrenew.cpp -> SelfDownloadAndRelaunch), which
// happens before sign-in, so this endpoint carries no license token and is public by design. The
// .exe is useless without a license to authenticate, so only the build bytes are exposed here;
// licensed, signed-URL downloads stay on /api/loader-current and /api/loader-access.

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    if (!String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim()) {
      return Response.json(
        { error: "Loader binary requires SUPABASE_SERVICE_ROLE_KEY." },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }

    const admin = getSupabaseAdmin();
    const current = await getCurrentLoader(admin);
    if (!current) {
      return Response.json(
        { error: "No loader binary has been uploaded yet." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    const dl = await admin.storage.from(LOADER_BUCKET).download(current.entry.name);
    if (dl.error || !dl.data) {
      return Response.json(
        { error: dl.error?.message || "Could not read the loader binary." },
        { status: 500, headers: { "Cache-Control": "no-store" } },
      );
    }

    const bytes = Buffer.from(await dl.data.arrayBuffer());
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": `attachment; filename="${current.filename.replace(/[^A-Za-z0-9._-]+/g, "_")}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return Response.json(
      { error: error?.message || String(error) },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
