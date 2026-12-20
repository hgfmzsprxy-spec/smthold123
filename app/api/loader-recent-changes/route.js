import { LOADER_APP_IDS } from "../../../lib/loader-redeem";
import { readChangelogStore, readVersionEventStore } from "../../../lib/application-changelogs";
import { requireAdmin } from "../../../lib/admin-auth";
import { assertPermission } from "../../../lib/panel-permissions";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

const RECENT_CHANGES_LIMIT = 10;
// The desktop loader pages through the thread with ?limit= ("Load more"); the site card keeps the default.
const RECENT_CHANGES_MAX_LIMIT = 200;

function requestedLimit(request) {
  const value = Number.parseInt(new URL(request.url).searchParams.get("limit") || "", 10);
  if (!Number.isFinite(value) || value < 1) return RECENT_CHANGES_LIMIT;
  return Math.min(value, RECENT_CHANGES_MAX_LIMIT);
}
const SUMMARY_WORD_LIMIT = 8;
// Actions on the same product that happen within this window of a log's first action belong to that log.
const LOG_GROUP_WINDOW_MS = 15 * 60 * 1000;
// The card shows only activity recorded at or after this moment. Older history stays in storage and on the
// loader page; it is just not listed here.
const RECENT_CHANGES_SINCE_MS = Date.parse("2026-11-29T13:27:00Z");
const LOADER_APP_ID_LIST = [...new Set(Object.values(LOADER_APP_IDS).filter(Boolean))];
const PRODUCT_SLUG_BY_APP_ID = Object.fromEntries(
  Object.entries(LOADER_APP_IDS)
    .filter(([, appId]) => Boolean(appId))
    .map(([slug, appId]) => [appId, slug])
);

function hasServiceRoleKey() {
  return Boolean(String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim());
}

// First few words of the changelog description, so the table stays one line per change.
function summarizeNotes(notes) {
  const text = (Array.isArray(notes) ? notes : []).join(" ").replace(/\s+/g, " ").trim();
  if (!text) return "";
  const words = text.split(" ");
  if (words.length <= SUMMARY_WORD_LIMIT) return text;
  return `${words.slice(0, SUMMARY_WORD_LIMIT).join(" ")}…`;
}

// The internal "Undetected" product state is shown as "Updated" on the card (same as in the admin panel).
function displayStatus(value) {
  const status = String(value || "").trim();
  return status === "Undetected" || status === "Active" ? "Updated" : status;
}

// When a changelog actually happened: its save time if it was saved from the panel, otherwise its release date.
// (The release date is only a day picked in the form, so it is not the moment of the action.)
function changelogActionTime(entry) {
  return entry.updated_at && entry.updated_at !== entry.released_at ? entry.updated_at : entry.released_at;
}

function parseTime(value) {
  const time = Date.parse(value || "");
  return Number.isNaN(time) ? 0 : time;
}

// Thread item order: status changes first, then version changes, then changelogs; each group in time order.
const CHILD_RANK = { status: 0, licenses: 1, version: 2, changelog: 3 };

function compareThreadItems(a, b) {
  if (CHILD_RANK[a.type] !== CHILD_RANK[b.type]) return CHILD_RANK[a.type] - CHILD_RANK[b.type];
  return parseTime(a.releasedAt) - parseTime(b.releasedAt);
}

function toChild(action) {
  if (action.kind === "status") {
    return {
      type: "status",
      id: action.event.id,
      fromStatus: displayStatus(action.event.from_status),
      toStatus: displayStatus(action.event.to_status),
      releasedAt: action.event.changed_at,
    };
  }
  if (action.kind === "licenses") {
    return {
      type: "licenses",
      id: action.event.id,
      // "All sessions frozen" / "All sessions unfrozen"
      text: action.event.license_action === "unfreeze" ? "All sessions unfrozen" : "All sessions frozen",
      releasedAt: action.event.changed_at,
    };
  }
  if (action.kind === "version") {
    return {
      type: "version",
      id: action.event.id,
      fromVersion: action.event.from_version,
      toVersion: action.event.to_version,
      releasedAt: action.event.changed_at,
    };
  }
  return {
    type: "changelog",
    id: action.entry.id,
    title: action.entry.title,
    summary: (Array.isArray(action.entry.notes) ? action.entry.notes : []).join(" · "),
    releasedAt: changelogActionTime(action.entry),
  };
}

function actionId(action) {
  return action.kind === "changelog" ? action.entry.id : action.event.id;
}

// One log row per group. The row is an "Update" when the group has a version change, otherwise a
// "Changelog" row when it has a changelog, otherwise a "Status" row. Everything else in the group is nested.
function buildGroupRow(app, productSlug, group) {
  const versions = group.actions.filter((action) => action.kind === "version");
  const statuses = group.actions.filter((action) => action.kind === "status");
  const changelogs = group.actions.filter((action) => action.kind === "changelog");
  const licenseActions = group.actions.filter((action) => action.kind === "licenses");
  const primary = versions[0] || changelogs[0] || statuses[0] || licenseActions[0];
  const others = primary.kind === "changelog" ? group.actions : group.actions.filter((action) => action !== primary);
  const children = others.map(toChild).sort(compareThreadItems);

  const latestTime = Math.max(...group.actions.map((action) => action.time));
  // A log without its own status change shows the product's current status.
  const latestStatus = statuses.length
    ? displayStatus(statuses[statuses.length - 1].event.to_status)
    : displayStatus(app.status);
  // Every record behind this log, so an admin can delete the whole log at once.
  const items = group.actions.map((action) => ({ kind: action.kind, id: actionId(action) }));
  const base = {
    key: `${primary.kind}-${actionId(primary)}`,
    applicationId: app.id,
    items,
    productName: app.name,
    productSlug,
    status: latestStatus,
    sortAt: new Date(latestTime).toISOString(),
    children,
  };

  if (primary.kind === "licenses") {
    return {
      ...base,
      action: "Licenses",
      version: app.version || "",
      changelogTitle: "",
      changelogSummary: "",
    };
  }

  if (primary.kind === "version") {
    const event = primary.event;
    return {
      ...base,
      action: "Update",
      version: event.from_version ? `${event.from_version} → ${event.to_version}` : event.to_version,
    };
  }

  if (primary.kind === "changelog") {
    return {
      ...base,
      action: "Changelog",
      // Application version recorded when this changelog entry was created.
      version: primary.entry.app_version || "",
      changelogTitle: primary.entry.title,
      changelogSummary: summarizeNotes(primary.entry.notes),
    };
  }

  const statusFrom = displayStatus(statuses[0].event.from_status);
  const statusTo = displayStatus(statuses[statuses.length - 1].event.to_status);
  return {
    ...base,
    action: "Status",
    // Status-only logs show the product's current version.
    version: app.version || "",
    statusFrom,
    statusTo,
    // No changelog in a status-only log: the Changelog column reads "none"; the status change is in the Status column.
    changelogTitle: "",
    changelogSummary: "",
  };
}

// Groups all product actions (version changes, status changes, changelogs) into logs: sorted by time, an action
// joins the open log while it is within LOG_GROUP_WINDOW_MS of that log's first action.
function buildProductRows(app, productEvents, changelogEntries) {
  const productSlug = PRODUCT_SLUG_BY_APP_ID[app.app_id] || "";

  // Filter by when each record was saved, not by its release date, so back-dated changelogs still show when new.
  const actions = [
    ...productEvents
      .filter((event) => parseTime(event.changed_at) >= RECENT_CHANGES_SINCE_MS)
      .map((event) =>
        event.kind === "status"
          ? { kind: "status", time: parseTime(event.changed_at), event }
          : event.kind === "licenses"
            ? { kind: "licenses", time: parseTime(event.changed_at), event }
            : { kind: "version", time: parseTime(event.changed_at), event }
      ),
    // A changelog counts as new only if it was saved after the cutoff. Entries without their own save time
    // (updated_at falls back to released_at) are treated as history.
    ...changelogEntries
      .filter(
        (entry) =>
          entry.updated_at &&
          entry.updated_at !== entry.released_at &&
          parseTime(entry.updated_at) >= RECENT_CHANGES_SINCE_MS
      )
      .map((entry) => ({ kind: "changelog", time: parseTime(changelogActionTime(entry)), entry })),
  ];
  // Same timestamp: version first, then status, then changelog, so a saved-together change starts the log.
  const kindOrder = { version: 0, status: 1, changelog: 2, licenses: 3 };
  actions.sort((a, b) => a.time - b.time || kindOrder[a.kind] - kindOrder[b.kind]);

  const groups = [];
  for (const action of actions) {
    const open = groups[groups.length - 1];
    // The window is measured from the log's latest action, so a chain of actions each within 15 minutes stays in one log.
    const lastTime = open ? open.actions[open.actions.length - 1].time : 0;
    if (open && action.time - lastTime <= LOG_GROUP_WINDOW_MS) {
      open.actions.push(action);
    } else {
      groups.push({ startTime: action.time, actions: [action] });
    }
  }

  return groups.map((group) => {
    const row = buildGroupRow(app, productSlug, group);
    // A status change from Updated to Maintenance means the product went down: the log is labelled Down.
    const wentDown = group.actions.some(
      (action) =>
        action.kind === "status" &&
        displayStatus(action.event.from_status) === "Updated" &&
        displayStatus(action.event.to_status) === "Maintenance"
    );
    return wentDown ? { ...row, action: "Down" } : row;
  });
}

// Admins (valid bearer token with changelog permission) get deletion rights on the card.
async function canManageRecentChanges(request) {
  const header = request.headers.get("authorization") || "";
  if (!header.startsWith("Bearer ")) return false;
  const auth = await requireAdmin(request);
  if (auth.error) return false;
  return !assertPermission(auth.permissions, "changelogs.edit");
}

export async function GET(request) {
  try {
    if (!hasServiceRoleKey()) {
      return Response.json(
        { error: "Recent changes require SUPABASE_SERVICE_ROLE_KEY.", rows: [] },
        { status: 503 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data: applications, error } = await admin
      .from("applications")
      .select("id, app_id, name, status, version")
      .in("app_id", LOADER_APP_ID_LIST);
    if (error) throw error;

    const rows = [];
    await Promise.all(
      (applications || []).map(async (app) => {
        // One broken product store must not blank the whole table.
        const [changelogStore, productStore] = await Promise.all([
          readChangelogStore(app.id, admin).catch(() => ({ entries: [] })),
          readVersionEventStore(app.id, admin).catch(() => ({ events: [] })),
        ]);
        rows.push(...buildProductRows(app, productStore.events, changelogStore.entries));
      })
    );

    rows.sort((a, b) => parseTime(b.sortAt) - parseTime(a.sortAt));

    const canManage = await canManageRecentChanges(request).catch(() => false);
    const limit = requestedLimit(request);
    return Response.json({ rows: rows.slice(0, limit), hasMore: rows.length > limit, canManage });
  } catch (error) {
    return Response.json({ error: error?.message || String(error), rows: [] }, { status: 500 });
  }
}
