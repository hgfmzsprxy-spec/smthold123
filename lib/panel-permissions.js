/** Boolean permission keys + optional numeric limits for panel team staff. */

export const RESELLER_VIEW_PERMS = [
  "view.welcome",
  "view.applications",
  "view.licenses",
  "view.transactions",
  "view.notifications",
  "view.deposit",
  "view.redeem",
  "view.guides",
  "view.settings",
  "view.team",
];

export const RESELLER_ACTION_PERMS = [
  "licenses.view",
  "licenses.generate",
  "licenses.copy",
  "licenses.delete",
  "licenses.ban",
  "licenses.reset_hwid",
  "licenses.info",
  "deposit.view",
  "deposit.checkout",
  "store.purchase",
  "store.redeem",
  "loader.view",
  "loader.edit",
  "loader.generate",
  "settings.view",
  "settings.edit_prefs",
];

/**
 * What can be granted in the admin panel, one entry for each tab. `id` is the name of the tab in the panel.
 * Without `view` the tab is locked in the menu. Without `read` it opens, but its content is hidden and the server
 * does not send it. `actions` are what can be done there.
 */
export const ADMIN_SECTIONS = [
  { id: "welcome", group: "Getting Started", label: "Welcome", view: "view.welcome" },
  {
    id: "store",
    group: "Store",
    label: "Overview",
    view: "view.store",
    read: { key: "store.read", label: "See sales and statistics" },
  },
  {
    id: "store-orders",
    group: "Store",
    label: "Orders",
    view: "view.orders",
    read: { key: "orders.read", label: "Read orders" },
    actions: [{ key: "orders.details", label: "Open details: keys, IP, payment" }],
  },
  {
    id: "store-discounts",
    group: "Store",
    label: "Discounts",
    view: "view.discounts",
    read: { key: "discounts.read", label: "See codes" },
    actions: [{ key: "discounts.edit", label: "Create, edit and delete codes" }],
  },
  {
    id: "store-tickets",
    group: "Store",
    label: "Tickets",
    view: "view.tickets",
    read: { key: "tickets.read", label: "Read tickets" },
    actions: [
      { key: "tickets.reply", label: "Respond to tickets" },
      { key: "tickets.close", label: "Close tickets" },
    ],
  },
  {
    id: "applications",
    group: "General",
    label: "Applications",
    view: "view.applications",
    read: { key: "apps.view", label: "See applications" },
    actions: [
      { key: "apps.edit", label: "Create and edit" },
      { key: "apps.package", label: "Upload packages" },
      { key: "apps.freeze", label: "Freeze and unfreeze" },
      { key: "apps.delete", label: "Delete" },
    ],
  },
  {
    id: "licenses",
    group: "General",
    label: "Licenses",
    view: "view.licenses",
    read: { key: "licenses.view", label: "See licenses" },
    actions: [
      { key: "licenses.generate", label: "Generate" },
      { key: "licenses.edit", label: "Extend time" },
      { key: "licenses.reset_hwid", label: "Reset HWID" },
      { key: "licenses.ban", label: "Ban and unban" },
      { key: "licenses.delete", label: "Delete" },
    ],
  },
  {
    id: "transactions",
    group: "General",
    label: "Transactions",
    view: "view.transactions",
    read: { key: "transactions.read", label: "Read transactions" },
  },
  {
    id: "changelogs",
    group: "General",
    label: "Changelogs",
    view: "view.changelogs",
    read: { key: "changelogs.view", label: "Read changelogs" },
    actions: [{ key: "changelogs.edit", label: "Write, edit and delete" }],
  },
  {
    id: "notifications",
    group: "General",
    label: "Notifications",
    view: "view.notifications",
    read: { key: "notifications.view", label: "Read notifications" },
    actions: [{ key: "notifications.edit", label: "Publish and delete" }],
  },
  {
    id: "resellers",
    group: "Resell",
    label: "Resellers",
    view: "view.resellers",
    read: { key: "resellers.view", label: "See resellers" },
    actions: [
      { key: "resellers.edit", label: "Add and edit" },
      { key: "resellers.balance", label: "Change balance" },
      { key: "resellers.delete", label: "Delete" },
    ],
  },
  {
    id: "deposit-plans",
    group: "Resell",
    label: "Deposit Plans",
    view: "view.products",
    read: { key: "products.view", label: "See plans" },
    actions: [{ key: "products.edit", label: "Edit plans and coupons" }],
  },
  {
    id: "protection-logs",
    group: "Protections",
    label: "Protections-Logs",
    view: "view.protection_logs",
    read: { key: "protections.view", label: "Read logs" },
    actions: [{ key: "protections.edit", label: "Delete logs, ignore users" }],
  },
  {
    id: "threat-logs",
    group: "Protections",
    label: "Threat-Logs",
    view: "view.threat_logs",
    read: { key: "threats.view", label: "Read logs" },
    actions: [{ key: "threats.edit", label: "Delete logs" }],
  },
  {
    id: "banned-users",
    group: "Protections",
    label: "Banned users",
    view: "view.banned_users",
    read: { key: "bans.view", label: "See banned users" },
    actions: [{ key: "bans.edit", label: "Ban and unban" }],
  },
  {
    id: "team",
    group: "Other",
    label: "Team",
    view: "view.team",
    read: { key: "team.view", label: "See admin staff" },
    actions: [
      { key: "resellers.team_view", label: "See reseller teams" },
      { key: "resellers.team_edit", label: "Edit reseller team members" },
      { key: "resellers.team_limits", label: "Change team limits" },
    ],
  },
  { id: "settings", group: "Other", label: "Settings", view: "view.settings" },
];

export const ADMIN_VIEW_PERMS = [...ADMIN_SECTIONS.map((section) => section.view), "view.faq"];

export const ADMIN_ACTION_PERMS = ADMIN_SECTIONS.flatMap((section) => [
  ...(section.read ? [section.read.key] : []),
  ...(section.actions || []).map(({ key }) => key),
]);

// Members saved before a permission existed keep what the older, wider one allowed them.
const ADMIN_PERMS_BEFORE = {
  "store.read": "view.store",
  "view.orders": "view.store",
  "orders.read": "view.store",
  "orders.details": "view.store",
  "view.discounts": "view.store",
  "discounts.read": "view.store",
  "view.tickets": "view.store",
  "tickets.read": "view.store",
  "tickets.reply": "tickets.edit",
  "tickets.close": "tickets.edit",
  "apps.delete": "apps.edit",
  "transactions.read": "view.transactions",
  "bans.view": "threats.view",
  "bans.edit": "threats.edit",
  "team.view": "view.team",
};

/** Never grant these to reseller team staff (owner-only tabs / branding). */
export const RESELLER_STAFF_FORBIDDEN_PERMS = [
  "view.team",
  "loader.view",
  "loader.edit",
  "loader.generate",
];

/** Always on for reseller team staff — not assignable in the permission editor. */
export const RESELLER_STAFF_ALWAYS_ON_PERMS = [
  "view.welcome",
  "view.settings",
  "settings.view",
  "settings.edit_prefs",
];

export const RESELLER_STAFF_ASSIGNABLE_VIEW_PERMS = RESELLER_VIEW_PERMS.filter(
  (key) =>
    !RESELLER_STAFF_FORBIDDEN_PERMS.includes(key) && !RESELLER_STAFF_ALWAYS_ON_PERMS.includes(key)
);

/** Always on for admin second-staff — not assignable in the permission editor. */
export const ADMIN_STAFF_ALWAYS_ON_PERMS = ["view.faq"];

export const RESELLER_PERM_GROUPS = [
  {
    id: "views",
    label: "Views / tabs",
    keys: RESELLER_STAFF_ASSIGNABLE_VIEW_PERMS,
  },
  {
    id: "licenses",
    label: "Licenses",
    keys: [
      "licenses.view",
      "licenses.generate",
      "licenses.copy",
      "licenses.delete",
      "licenses.ban",
      "licenses.reset_hwid",
      "licenses.info",
    ],
  },
  {
    id: "money",
    label: "Deposit & coupons",
    keys: [
      "deposit.view",
      "deposit.checkout",
      "store.purchase",
      "store.redeem",
    ],
  },
];

const PERM_LABELS = {
  "view.welcome": "Welcome",
  "view.applications": "Applications",
  "view.licenses": "Licenses",
  "view.transactions": "Transactions",
  "view.notifications": "Notifications",
  "view.deposit": "Deposit",
  "view.store": "Store",
  "view.redeem": "Redeem",
  "view.guides": "Guides",
  "view.settings": "Settings",
  "view.team": "Team",
  "view.faq": "FAQ",
  "view.changelogs": "Changelogs",
  "view.resellers": "Resellers",
  "view.products": "Deposit Plans",
  "view.protection_logs": "Protections-Logs",
  "view.threat_logs": "Threat-Logs",
  "view.banned_users": "Banned users",
  "licenses.view": "View licenses",
  "licenses.generate": "Generate licenses",
  "licenses.copy": "Copy license keys",
  "licenses.delete": "Delete licenses",
  "licenses.ban": "Ban licenses",
  "licenses.reset_hwid": "Reset HWID",
  "licenses.info": "Open license info",
  "licenses.edit": "Edit / extend licenses",
  "deposit.view": "View deposit",
  "deposit.checkout": "Buy deposits",
  "store.purchase": "Buy custom license format",
  "store.redeem": "Redeem coupons",
  "loader.view": "View loader branding",
  "loader.edit": "Edit loader branding",
  "loader.generate": "Generate loader",
  "settings.view": "View settings",
  "settings.edit_prefs": "Edit preferences",
  "resellers.view": "View resellers",
  "resellers.edit": "Edit resellers",
  "resellers.delete": "Delete resellers",
  "resellers.balance": "Adjust reseller balance",
  "resellers.team_view": "View reseller teams",
  "resellers.team_edit": "Edit reseller team members",
  "resellers.team_limits": "Change reseller team limits",
  "apps.view": "View applications",
  "apps.edit": "Edit applications",
  "apps.freeze": "Freeze / unfreeze apps",
  "apps.package": "Manage app packages",
  "discounts.edit": "Edit store discounts",
  "products.view": "View deposit plans",
  "products.edit": "Edit deposit plans",
  "notifications.view": "View notifications",
  "notifications.edit": "Edit notifications",
  "changelogs.view": "View changelogs",
  "changelogs.edit": "Edit changelogs",
  "protections.view": "View protections",
  "protections.edit": "Edit protections",
  "threats.view": "View threat logs",
  "threats.edit": "Delete threat logs",
};

export function permissionLabel(key) {
  if (PERM_LABELS[key]) return PERM_LABELS[key];
  const section = ADMIN_SECTIONS.find(({ view, read, actions = [] }) => view === key || read?.key === key || actions.some((action) => action.key === key));
  if (!section) return key;
  const part = section.view === key ? { label: "open the tab" } : section.read?.key === key ? section.read : section.actions.find((action) => action.key === key);
  return `${section.label}, ${part.label.charAt(0).toLowerCase()}${part.label.slice(1)}`;
}

export function emptyResellerPermissions() {
  const flags = {};
  [...RESELLER_VIEW_PERMS, ...RESELLER_ACTION_PERMS].forEach((key) => {
    flags[key] = false;
  });
  return {
    ...flags,
    "apps.all": false,
    "apps.ids": [],
    "limits.generate_per_day": null,
    "limits.generate_max_qty": null,
  };
}

export function emptyAdminPermissions() {
  const flags = {};
  [...ADMIN_VIEW_PERMS, ...ADMIN_ACTION_PERMS].forEach((key) => {
    flags[key] = false;
  });
  return {
    ...flags,
    "apps.all": true,
    "apps.ids": [],
    "limits.generate_per_day": null,
    "limits.generate_max_qty": null,
  };
}

export function defaultResellerStaffPermissions() {
  return {
    ...emptyResellerPermissions(),
    "view.welcome": true,
    "view.applications": true,
    "view.licenses": true,
    "view.settings": true,
    "licenses.view": true,
    "licenses.generate": true,
    "licenses.copy": true,
    "licenses.info": true,
    "settings.view": true,
    "settings.edit_prefs": true,
    "apps.all": true,
    "apps.ids": [],
  };
}

export function defaultAdminStaffPermissions() {
  return {
    ...emptyAdminPermissions(),
    "view.welcome": true,
    "view.applications": true,
    "view.licenses": true,
    "view.resellers": true,
    "view.team": true,
    "view.faq": true,
    "view.settings": true,
    "licenses.view": true,
    "licenses.generate": true,
    "resellers.view": true,
    "resellers.team_view": true,
    "team.view": true,
    "apps.view": true,
    "apps.all": true,
  };
}

export function normalizePermissions(raw, kind = "reseller") {
  const base = kind === "admin" ? emptyAdminPermissions() : emptyResellerPermissions();
  const source = raw && typeof raw === "object" ? raw : {};
  const next = { ...base };

  Object.keys(base).forEach((key) => {
    if (key === "apps.ids") {
      next[key] = Array.isArray(source[key])
        ? [...new Set(source[key].map((value) => String(value || "").trim()).filter(Boolean))]
        : [];
      return;
    }
    if (key === "limits.generate_per_day" || key === "limits.generate_max_qty") {
      const value = source[key];
      if (value == null || value === "") {
        next[key] = null;
        return;
      }
      const num = Number(value);
      next[key] = Number.isFinite(num) && num >= 0 ? Math.floor(num) : null;
      return;
    }
    if (key in source) next[key] = Boolean(source[key]);
    else if (kind === "admin" && ADMIN_PERMS_BEFORE[key] in source) next[key] = Boolean(source[ADMIN_PERMS_BEFORE[key]]);
  });

  // Admin second-staff: FAQ is always available.
  if (kind === "admin") {
    ADMIN_STAFF_ALWAYS_ON_PERMS.forEach((key) => {
      next[key] = true;
    });
  } else {
    // Reseller team staff: locked-off branding/team tabs, always-on welcome/settings/prefs.
    RESELLER_STAFF_FORBIDDEN_PERMS.forEach((key) => {
      next[key] = false;
    });
    RESELLER_STAFF_ALWAYS_ON_PERMS.forEach((key) => {
      next[key] = true;
    });
  }

  return next;
}

export function clampResellerStaffPermissions(permissions) {
  return normalizePermissions(permissions, "reseller");
}

export function hasPermission(permissions, key) {
  if (!permissions || typeof permissions !== "object") return false;
  if (permissions.__full === true) return true;
  return Boolean(permissions[key]);
}

export function canAccessApp(permissions, applicationId, ownerAppIds = null) {
  if (!permissions) return false;
  const appId = String(applicationId || "").trim();
  if (!appId) return false;

  // Admin-assigned reseller access always wins — even for owner `__full` permissions.
  if (Array.isArray(ownerAppIds)) {
    const allowedOwner = ownerAppIds.map((value) => String(value || "").trim()).filter(Boolean);
    if (!allowedOwner.includes(appId)) return false;
  }

  if (permissions.__full === true) return true;
  if (permissions["apps.all"]) return true;
  const ids = Array.isArray(permissions["apps.ids"]) ? permissions["apps.ids"] : [];
  return ids.map((value) => String(value || "").trim()).includes(appId);
}

export function fullPermissions(kind = "reseller") {
  const base = kind === "admin" ? emptyAdminPermissions() : emptyResellerPermissions();
  const next = { ...base, __full: true, "apps.all": true, "apps.ids": [] };
  Object.keys(base).forEach((key) => {
    if (key === "apps.ids" || key.startsWith("limits.")) return;
    next[key] = true;
  });
  return next;
}

export function permissionDeniedResponse(message = "You do not have permission for this action.") {
  return Response.json({ error: message, code: "ERR_PERMISSION_DENIED" }, { status: 403 });
}

/** For work on one application: an answer to send when it is not among those given to this admin. */
export function assertAppAccess(permissions, applicationId) {
  if (permissions?.__full === true || canAccessApp(permissions, applicationId)) return null;
  return permissionDeniedResponse("You do not have access to this application.");
}

export function assertPermission(permissions, key) {
  if (hasPermission(permissions, key)) return null;
  return permissionDeniedResponse(`Missing permission: ${permissionLabel(key)}.`);
}
