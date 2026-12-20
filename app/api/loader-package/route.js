// Public download-metadata endpoint for the MAIN-LOADER desktop app.
// Given a product slug (or raw appId), returns the live cheat package the
// loader should download + launch after the driver init stage.
//
// GET /api/loader-package?slug=fortnite-private
// GET /api/loader-package?appId=1c4ff4689590600f
//
// Response:
//   {
//     slug, appId, version, status,
//     fileName, mimeType, size, sha256,
//     downloadUrl,
//     updatedAt
//   }
//
// The storage bucket (`application-packages`) is already public, so the
// download URL requires no additional auth. This mirrors the way the web
// loader page fetches the file — the desktop loader just needs a single
// endpoint that resolves slug -> URL.

import { getSupabaseAdmin } from "../../../lib/supabase-admin";
import { LOADER_APP_IDS } from "../../../lib/loader-redeem";
import {
  getApplicationPackagePublicUrl,
  isApplicationPackageStorageRef,
} from "../../../lib/application-package-storage";

export const dynamic = "force-dynamic";

function hasServiceRoleKey() {
  return Boolean(String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim());
}

function resolveAppId(slug, explicitAppId) {
  const cleanSlug = String(slug || "").trim();
  const cleanAppId = String(explicitAppId || "").trim();
  if (cleanAppId) return { appId: cleanAppId, slug: cleanSlug };
  if (cleanSlug && LOADER_APP_IDS[cleanSlug]) {
    return { appId: LOADER_APP_IDS[cleanSlug], slug: cleanSlug };
  }
  return { appId: "", slug: cleanSlug };
}

function resolveSlugForAppId(appId) {
  const entry = Object.entries(LOADER_APP_IDS).find(([, id]) => id === appId);
  return entry ? entry[0] : "";
}

export async function GET(request) {
  try {
    if (!hasServiceRoleKey()) {
      return Response.json(
        { error: "loader-package requires SUPABASE_SERVICE_ROLE_KEY." },
        { status: 503 },
      );
    }

    const params = new URL(request.url).searchParams;
    const { appId, slug } = resolveAppId(params.get("slug"), params.get("appId"));
    if (!appId) {
      return Response.json({ error: "Unknown product (pass ?slug=... or ?appId=...)." }, { status: 400 });
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("applications")
      .select(
        "id, app_id, version, status, download_file_name, download_file_type, download_file_size, download_file_sha256, download_file_data_base64, download_updated_at",
      )
      .eq("app_id", appId)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return Response.json({ error: "Application not found." }, { status: 404 });
    }

    const rawPayload = String(data.download_file_data_base64 || "").trim();
    const isStorageRef = isApplicationPackageStorageRef(rawPayload);
    const downloadUrl = isStorageRef
      ? getApplicationPackagePublicUrl(rawPayload, data.download_updated_at || "")
      : "";

    return Response.json({
      slug: slug || resolveSlugForAppId(appId),
      appId,
      version: data.version || "",
      status: data.status || "",
      fileName: data.download_file_name || "",
      mimeType: data.download_file_type || "application/octet-stream",
      size: Number(data.download_file_size || 0),
      sha256: String(data.download_file_sha256 || "").toLowerCase(),
      downloadUrl,
      inlineBase64: isStorageRef ? "" : rawPayload,
      updatedAt: data.download_updated_at || "",
    });
  } catch (error) {
    return Response.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
