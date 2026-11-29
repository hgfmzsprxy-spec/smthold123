import { LOADER_APP_IDS } from "../../../lib/loader-redeem";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

// Same order as the product list in /guide (Products Launch). Products that have no guide entry come last.
const GUIDE_PRODUCT_ORDER = [
  "fortnite-private",
  "call-of-duty",
  "apex-legends",
  "rob-run",
  "kbm-aim-assist",
  "permanent-spoofer",
  "temporary-spoofer",
];
const PRODUCT_ORDER = [
  ...GUIDE_PRODUCT_ORDER.filter((slug) => LOADER_APP_IDS[slug]),
  ...Object.keys(LOADER_APP_IDS)
    .filter((slug) => !GUIDE_PRODUCT_ORDER.includes(slug) && LOADER_APP_IDS[slug])
    .sort(),
].map((slug) => [slug, LOADER_APP_IDS[slug]]);
const LOADER_APP_ID_LIST = [...new Set(PRODUCT_ORDER.map(([, appId]) => appId))];

function hasServiceRoleKey() {
  return Boolean(String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim());
}

// Same label the recent-changes card uses: the internal "Undetected" state shows as "Updated".
function displayStatus(value) {
  const status = String(value || "").trim();
  return status === "Undetected" || status === "Active" ? "Updated" : status;
}

export async function GET() {
  try {
    if (!hasServiceRoleKey()) {
      return Response.json({ error: "Current status requires SUPABASE_SERVICE_ROLE_KEY.", rows: [] }, { status: 503 });
    }

    const admin = getSupabaseAdmin();
    const { data: applications, error } = await admin
      .from("applications")
      .select("app_id, name, status, version")
      .in("app_id", LOADER_APP_ID_LIST);
    if (error) throw error;

    const byAppId = new Map((applications || []).map((app) => [app.app_id, app]));
    const rows = PRODUCT_ORDER.flatMap(([slug, appId]) => {
      const app = byAppId.get(appId);
      if (!app) return [];
      return [
        {
          productName: app.name,
          productSlug: slug,
          status: displayStatus(app.status),
          version: app.version || "",
        },
      ];
    });

    return Response.json({ rows });
  } catch (error) {
    return Response.json({ error: error?.message || String(error), rows: [] }, { status: 500 });
  }
}
