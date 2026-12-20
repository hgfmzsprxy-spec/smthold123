import { getCurrentLoader, publicLoaderMeta } from "../../../lib/loader-binary";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

// Current loader build version, read by the desktop loader on startup to decide whether it is
// running an outdated binary. Public (no license): it returns only the version string embedded in
// the newest upload, nothing downloadable. `version` is null when no build is uploaded yet or when
// the uploaded build had no readable version marker.
//
// Fail-open contract for the loader: anything other than a non-empty `version` here (503, 500, 404,
// null) must NOT trigger the mandatory update screen — only a version that differs from the running
// one does. See MAIN-LOADER/src/core/update.cpp.

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  try {
    if (!String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim()) {
      return json({ error: "Loader version requires SUPABASE_SERVICE_ROLE_KEY.", version: null }, 503);
    }

    const admin = getSupabaseAdmin();
    const current = await getCurrentLoader(admin);
    const meta = publicLoaderMeta(current);
    return json({ version: meta?.version || null });
  } catch (error) {
    return json({ error: error?.message || String(error), version: null }, 500);
  }
}
