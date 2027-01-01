import { NextResponse } from "next/server";
import { requireAdmin } from "../../../../lib/admin-auth";
import { assertPermission, canAccessApp, permissionDeniedResponse } from "../../../../lib/panel-permissions";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

const ALLOWED_TABLES = new Set(["applications", "licenses", "application_variants", "reseller_store_products"]);

function isHwidResetOnlyPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const keys = Object.keys(payload);
  return keys.length === 1 && keys[0] === "hwid" && (payload.hwid == null || payload.hwid === "");
}

function isBanTogglePayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const status = String(payload.status || "").trim().toLowerCase();
  if (status === "banned") return true;
  // Unban / unfreeze style patches restore status and freeze snapshot fields.
  return (
    "status" in payload &&
    ("frozen_at" in payload || "frozen_remaining_ms" in payload || "expires_at" in payload)
  );
}

const APP_METADATA_FIELDS = new Set(["app_name", "app_version"]);
const PACKAGE_FIELDS = new Set(["version"]);

const onlyHas = (payload, isAllowed) =>
  Boolean(payload) && typeof payload === "object" && !Array.isArray(payload) && Object.keys(payload).length > 0 && Object.keys(payload).every(isAllowed);

/** The permission a request needs. */
function neededPermission(table, action, payload) {
  const isInsert = action === "insert" || action === "post";
  const isUpdate = action === "update" || action === "patch";
  const isDelete = action === "delete";
  if (table === "licenses") {
    if (isInsert) return "licenses.generate";
    if (isDelete) return "licenses.delete";
    if (!isUpdate) return "licenses.view";
    // Renaming an application also renames it on its licenses.
    if (onlyHas(payload, (key) => APP_METADATA_FIELDS.has(key))) return "apps.edit";
    if (isHwidResetOnlyPayload(payload)) return "licenses.reset_hwid";
    if (isBanTogglePayload(payload)) return "licenses.ban";
    return "licenses.edit";
  }
  if (table === "applications" || table === "application_variants") {
    if (isDelete && table === "applications") return "apps.delete";
    // The last step of a package upload.
    if (isUpdate && table === "applications" && onlyHas(payload, (key) => PACKAGE_FIELDS.has(key) || key.startsWith("download_"))) return "apps.package";
    return isInsert || isUpdate || isDelete ? "apps.edit" : "apps.view";
  }
  return isInsert || isUpdate || isDelete ? "products.edit" : "products.view";
}

/** The column that ties a table to an application, for admins who only get some of them. */
const APP_COLUMN = { licenses: "application_id", applications: "id", application_variants: "application_id" };

function gateAdminDataAction(auth, table, action, payload = null) {
  const { permissions } = auth;
  if (permissions?.__full === true) return null;
  const denied = assertPermission(permissions, neededPermission(table, action, payload));
  if (denied) return denied;

  if (action === "insert" || action === "post") {
    const rows = Array.isArray(payload) ? payload : [payload];
    const maximum = permissions["limits.generate_max_qty"];
    if (table === "licenses" && maximum != null && rows.length > maximum) {
      return permissionDeniedResponse(`You can generate ${maximum} licenses at once at most.`);
    }
    if (APP_COLUMN[table] && !permissions["apps.all"]) {
      if (table === "applications") return permissionDeniedResponse("Only admins with access to all applications can add one.");
      if (!rows.every((row) => canAccessApp(permissions, row?.[APP_COLUMN[table]]))) {
        return permissionDeniedResponse("You do not have access to this application.");
      }
    }
  }
  return null;
}

function applyFilters(query, filters) {
  let next = query;
  const entries = filters && typeof filters === "object" ? Object.entries(filters) : [];
  for (const [column, raw] of entries) {
    const value = String(raw ?? "");
    const eqIdx = value.indexOf(".");
    if (eqIdx <= 0) {
      next = next.eq(column, value);
      continue;
    }
    const op = value.slice(0, eqIdx);
    const operand = value.slice(eqIdx + 1);
    if (op === "eq") next = next.eq(column, operand);
    else if (op === "neq") next = next.neq(column, operand);
    else if (op === "in") {
      const list = operand
        .replace(/^\(/, "")
        .replace(/\)$/, "")
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      next = next.in(column, list);
    } else next = next.eq(column, operand);
  }
  return next;
}

/** Keeps a query to the applications this admin was given. */
function limitToApps(query, permissions, table) {
  if (permissions?.__full === true || permissions?.["apps.all"] || !APP_COLUMN[table]) return query;
  return query.in(APP_COLUMN[table], permissions?.["apps.ids"] || []);
}

export async function POST(request) {
  try {
    const auth = await requireAdmin(request);
    if (auth.error) return auth.error;

    const body = await request.json().catch(() => ({}));
    const table = String(body?.table || "").trim();
    const action = String(body?.action || body?.op || "select").trim().toLowerCase();
    const select = String(body?.select || "*").trim() || "*";
    const filters = body?.filters && typeof body.filters === "object" ? body.filters : {};
    const order = String(body?.order || "").trim();
    const payload = body?.data ?? body?.body ?? null;
    const preferRepresentation = body?.prefer !== "minimal";

    if (!ALLOWED_TABLES.has(table)) {
      return NextResponse.json({ error: `Table "${table}" is not allowed.` }, { status: 400 });
    }

    const denied = gateAdminDataAction(auth, table, action, payload);
    if (denied) return denied;

    const admin = getSupabaseAdmin();
    let query;

    if (action === "select" || action === "get") {
      query = admin.from(table).select(select);
      query = applyFilters(query, filters);
      if (order) {
        const [column, direction] = order.split(".");
        query = query.order(column, { ascending: direction !== "desc" });
      }
    } else if (action === "insert" || action === "post") {
      if (payload == null) {
        return NextResponse.json({ error: "data is required for insert." }, { status: 400 });
      }
      query = preferRepresentation
        ? admin.from(table).insert(payload).select(select)
        : admin.from(table).insert(payload);
    } else if (action === "update" || action === "patch") {
      if (payload == null || typeof payload !== "object") {
        return NextResponse.json({ error: "data is required for update." }, { status: 400 });
      }
      if (!Object.keys(filters).length) {
        return NextResponse.json({ error: "filters are required for update." }, { status: 400 });
      }
      query = preferRepresentation
        ? applyFilters(admin.from(table).update(payload).select(select), filters)
        : applyFilters(admin.from(table).update(payload), filters);
    } else if (action === "delete") {
      if (!Object.keys(filters).length) {
        return NextResponse.json({ error: "filters are required for delete." }, { status: 400 });
      }
      query = preferRepresentation
        ? applyFilters(admin.from(table).delete().select(select), filters)
        : applyFilters(admin.from(table).delete(), filters);
    } else {
      return NextResponse.json({ error: `Unsupported action "${action}".` }, { status: 400 });
    }

    if (action !== "insert" && action !== "post") query = limitToApps(query, auth.permissions, table);
    const { data, error, count } = await query;
    if (error) {
      return NextResponse.json({ error: error.message || String(error) }, { status: 400 });
    }

    if (
      preferRepresentation &&
      (action === "update" || action === "patch" || action === "delete") &&
      Array.isArray(data) &&
      data.length === 0
    ) {
      return NextResponse.json(
        { error: `No rows affected in ${table}. Check filters / permissions.`, data: [] },
        { status: 409 }
      );
    }

    return NextResponse.json({ ok: true, data, count: count ?? null });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
