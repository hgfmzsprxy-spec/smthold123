import { readVersionEventStore } from "../../../lib/application-changelogs";
import { LOADER_APP_IDS } from "../../../lib/loader-redeem";
import { buildStatusHistory } from "../../../lib/loader-status-history";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

// Same order as the product list in /guide (Products Launch). Products that have no guide entry come last.
const GUIDE_PRODUCT_ORDER = [
  "fortnite-private",
  "call-of-duty",
  "apex-legends",
  "rob-run",
  "arc-raiders",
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

// app_id -> { history, down, uptime, historyEnd }. A product whose history cannot be read is left out.
async function readStatusHistories(admin, applications, tzMinutes) {
  const stores = (
    await Promise.all(
      applications.map((app) =>
        readVersionEventStore(app.id, admin)
          .then((store) => ({ app, events: store.events }))
          .catch((error) => {
            console.error("[loader-current-status] status history", app.app_id, error);
            return null;
          })
      )
    )
  ).filter(Boolean);
  const now = Date.now();
  return new Map(
    stores.map(({ app, events }) => [
      app.app_id,
      buildStatusHistory({ events, currentStatus: app.status, tzMinutes, now }),
    ])
  );
}

// ?history=1&tz=60 adds the 30-day status bars (tz = minutes east of UTC). Only the desktop loader needs them.
export async function GET(request) {
  try {
    if (!hasServiceRoleKey()) {
      return Response.json({ error: "Current status requires SUPABASE_SERVICE_ROLE_KEY.", rows: [] }, { status: 503 });
    }

    const admin = getSupabaseAdmin();
    const { data: applications, error } = await admin
      .from("applications")
      .select("id, app_id, name, status, version")
      .in("app_id", LOADER_APP_ID_LIST);
    if (error) throw error;

    const params = new URL(request.url).searchParams;
    const tzMinutes = Math.max(-840, Math.min(840, Math.trunc(Number(params.get("tz"))) || 0));
    const histories =
      params.get("history") === "1" ? await readStatusHistories(admin, applications || [], tzMinutes) : new Map();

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
          ...histories.get(appId),
        },
      ];
    });

    return Response.json({ rows });
  } catch (error) {
    return Response.json({ error: error?.message || String(error), rows: [] }, { status: 500 });
  }
}
