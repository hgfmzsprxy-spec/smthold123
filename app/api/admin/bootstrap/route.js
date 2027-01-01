import { NextResponse } from "next/server";
import { isMainAdminDiscordId, requireAdmin } from "../../../../lib/admin-auth";
import { readChangelogStore } from "../../../../lib/application-changelogs";
import {
  ADMIN_APPLICATION_SELECT,
  ADMIN_LICENSE_SELECT,
  stripApplicationBlobs,
} from "../../../../lib/panel-bootstrap-selects";
import {
  LOCAL_PROTECTION_SOURCE_ID,
  LOCAL_PROTECTION_SOURCE_LABEL,
  PROTECTION_LOG_COLUMNS,
  defaultProtectionLogColumns,
  readProtectionLogStore,
} from "../../../../lib/panel-protection-logs";
import { readNotificationStore } from "../../../../lib/panel-notifications";
import { canAccessApp, hasPermission } from "../../../../lib/panel-permissions";
import { PROTECTION_OPTIONS, readProtectionStore } from "../../../../lib/panel-protections";
import { readDepositVariantsStore } from "../../../../lib/reseller-deposit-variants";
import { readResellerProductsStore } from "../../../../lib/reseller-products";
import {
  computeResellerMetrics,
  getResellerDisplayName,
  readResellersStore,
} from "../../../../lib/resellers";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";
import { listTransactions } from "../../../../lib/transactions";

export const dynamic = "force-dynamic";

async function safe(promise, fallback) {
  try {
    return await promise;
  } catch (error) {
    console.error("[admin/bootstrap]", error?.message || error);
    return fallback;
  }
}

async function buildChangelogSummaries(apps, admin) {
  const list = Array.isArray(apps) ? apps : [];
  if (!list.length) return {};

  const pairs = await Promise.all(
    list.map(async (app) => {
      const id = String(app?.id || "").trim();
      if (!id) return null;
      try {
        const store = await readChangelogStore(id, admin);
        const entries = Array.isArray(store?.entries) ? store.entries : [];
        return [
          id,
          {
            total: entries.length,
            latestTitle: entries[0]?.title || "-",
          },
        ];
      } catch {
        return [id, { total: 0, latestTitle: "-" }];
      }
    })
  );

  return Object.fromEntries(pairs.filter(Boolean));
}

// Selects this database refused because a column is missing. They would fail again on every load.
const refusedSelects = new Set();
const PAGE_SIZE = 1000;

/** All rows of a table, newest first. The database gives out 1000 at once at most. */
async function fetchAllRows(admin, table, select) {
  const columns = refusedSelects.has(select) ? "*" : select;
  const rows = [];
  for (;;) {
    const { data, error } = await admin
      .from(table)
      .select(columns)
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) {
      if (columns === "*" || !/column|schema cache/i.test(error.message || "")) throw error;
      refusedSelects.add(select);
      return fetchAllRows(admin, table, select);
    }
    rows.push(...(data || []));
    if ((data || []).length < PAGE_SIZE) return rows;
  }
}

const fetchApplications = async (admin) => stripApplicationBlobs(await fetchAllRows(admin, "applications", ADMIN_APPLICATION_SELECT));
const fetchLicenses = (admin) => fetchAllRows(admin, "licenses", ADMIN_LICENSE_SELECT);

// Tabs that only need the names of the applications, for lists and filters.
const APP_NAME_PERMS = ["licenses.view", "changelogs.view", "protections.view", "threats.view", "resellers.view", "resellers.edit"];
const APP_NAME_FIELDS = ["id", "app_id", "name", "version", "status", "created_at", "image_url", "image_updated_at", "image_missing", "image_file_type"];

/** Takes out of the answer what this admin may not read. The panel hides it too, but the browser must not get it at all. */
function limitToPermissions(payload, permissions) {
  if (permissions?.__full === true) return payload;
  const can = (key) => hasPermission(permissions, key);

  const allowedApps = payload.applications.filter((app) => canAccessApp(permissions, app.id));
  const allowedIds = new Set(allowedApps.map((app) => String(app.id)));
  const allowedAppIds = new Set(allowedApps.map((app) => String(app.app_id || "")).filter(Boolean));
  const applications = can("apps.view")
    ? allowedApps
    : APP_NAME_PERMS.some(can)
      ? allowedApps.map((app) => Object.fromEntries(APP_NAME_FIELDS.filter((field) => field in app).map((field) => [field, app[field]])))
      : [];

  let licenses = [];
  if (can("licenses.view")) {
    licenses = payload.licenses.filter(
      (license) => permissions["apps.all"] || allowedIds.has(String(license.application_id || "")) || allowedAppIds.has(String(license.app_id || ""))
    );
    if (!can("resellers.view")) {
      // The panel tells licenses of resellers by the list of resellers, which this admin does not get.
      const ofResellers = new Set(payload.resellers.flatMap((reseller) => (reseller.generated_license_ids || []).map(String)));
      licenses = licenses.filter((license) => !String(license.reseller_id || "").trim() && !ofResellers.has(String(license.id)));
    }
  }

  const resellers = can("resellers.view") ? payload.resellers : [];
  return {
    ...payload,
    applications,
    licenses,
    resellers,
    resellerMetrics: computeResellerMetrics(resellers),
    protections: can("protections.view") ? payload.protections : { options: [], flags: {}, updated_at: "", updated_by: "", can_edit: false },
    notifications: can("notifications.view") ? payload.notifications : [],
    storeProducts: can("products.view") ? payload.storeProducts : [],
    depositVariants: can("products.view") ? payload.depositVariants : [],
    transactions: can("transactions.read") ? payload.transactions : [],
    protectionLogSources: can("protections.view")
      ? payload.protectionLogSources.map((source) => (can("resellers.view") ? source : { ...source, email: "" }))
      : payload.protectionLogSources.filter((source) => source.type === "local"),
    changelogSummaries: can("changelogs.view")
      ? Object.fromEntries(Object.entries(payload.changelogSummaries).filter(([id]) => allowedIds.has(id)))
      : {},
  };
}

export async function GET(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const admin = getSupabaseAdmin();

    const applicationsRead = fetchApplications(admin);
    const [
      applications,
      licenses,
      resellerStore,
      protectionStore,
      notificationStore,
      productsStore,
      depositStore,
      transactions,
      changelogSummaries,
    ] = await Promise.all([
      applicationsRead,
      fetchLicenses(admin),
      safe(readResellersStore(admin), { resellers: [] }),
      safe(readProtectionStore(admin), { flags: {}, updated_at: "", updated_by: "" }),
      safe(readNotificationStore(admin), { entries: [] }),
      safe(readResellerProductsStore(admin), { products: [] }),
      safe(readDepositVariantsStore(admin, { skipSeed: true }), { variants: [] }),
      safe(listTransactions({ limit: 500 }, admin), []),
      safe(applicationsRead.then((list) => buildChangelogSummaries(list, admin)), {}),
    ]);

    const resellers = Array.isArray(resellerStore?.resellers) ? resellerStore.resellers : [];

    const protectionLogSources = [
      { id: LOCAL_PROTECTION_SOURCE_ID, label: LOCAL_PROTECTION_SOURCE_LABEL, type: "local" },
      ...resellers.map((reseller) => ({
        id: reseller.id,
        label: getResellerDisplayName(reseller) || reseller.email || reseller.id,
        type: "reseller",
        email: reseller.email || "",
      })),
    ];

    const payload = {
      ok: true,
      applications,
      licenses,
      resellers,
      resellerMetrics: computeResellerMetrics(resellers),
      protections: {
        options: PROTECTION_OPTIONS,
        flags: protectionStore?.flags || {},
        updated_at: protectionStore?.updated_at || "",
        updated_by: protectionStore?.updated_by || "",
        can_edit: isMainAdminDiscordId(auth.discord?.discordUserId),
      },
      notifications: Array.isArray(notificationStore?.entries) ? notificationStore.entries : [],
      storeProducts: Array.isArray(productsStore?.products) ? productsStore.products : [],
      depositVariants: Array.isArray(depositStore?.variants) ? depositStore.variants : [],
      transactions: Array.isArray(transactions) ? transactions : [],
      protectionLogs: [],
      protectionLogIgnoredUserIds: [],
      protectionLogSources,
      protectionLogColumns: PROTECTION_LOG_COLUMNS,
      protectionLogDefaultColumns: defaultProtectionLogColumns(),
      localProtectionSourceId: LOCAL_PROTECTION_SOURCE_ID,
      changelogSummaries,
      screenshotsSigned: false,
      fetchedAt: new Date().toISOString(),
    };
    return NextResponse.json(limitToPermissions(payload, auth.permissions));
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
