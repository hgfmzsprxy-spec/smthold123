import { getSupabaseAdmin } from "./supabase-admin";
import { writeStorageJson } from "./storage-json";

export const APPLICATION_CHANGELOGS_BUCKET = "application-changelogs";

function emptyStore() {
  return { entries: [] };
}

function normalizeNotes(notes) {
  if (!Array.isArray(notes)) return [];
  return notes.map((note) => String(note || "").trim()).filter(Boolean);
}

export function normalizeChangelogEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const id = String(entry.id || "").trim();
  const title = String(entry.title || "").trim();
  if (!id || !title) return null;

  const releasedAt = String(entry.released_at || entry.created_at || "").trim() || new Date().toISOString();
  return {
    id,
    title,
    notes: normalizeNotes(entry.notes),
    // Application version at the moment this entry was created (empty for older entries).
    app_version: String(entry.app_version || "").trim(),
    released_at: releasedAt,
    updated_at: String(entry.updated_at || releasedAt).trim() || releasedAt,
  };
}

export function sortChangelogEntries(entries) {
  return [...entries].sort((a, b) => {
    const aTime = new Date(a.released_at || 0).getTime();
    const bTime = new Date(b.released_at || 0).getTime();
    return bTime - aTime;
  });
}

export function formatChangelogDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

export function toLoaderChangelogEntry(entry) {
  const normalized = normalizeChangelogEntry(entry);
  if (!normalized) return null;
  return {
    version: normalized.title,
    date: formatChangelogDate(normalized.released_at),
    notes: normalized.notes,
  };
}

export async function ensureChangelogBucket(admin = getSupabaseAdmin()) {
  const { data: buckets } = await admin.storage.listBuckets();
  const exists = (buckets || []).some((bucket) => bucket.name === APPLICATION_CHANGELOGS_BUCKET);
  if (exists) return;

  const { error } = await admin.storage.createBucket(APPLICATION_CHANGELOGS_BUCKET, {
    public: false,
    fileSizeLimit: 2 * 1024 * 1024,
    allowedMimeTypes: ["application/json", "text/plain"],
  });

  if (error && !/already exists/i.test(error.message || "")) {
    throw error;
  }
}

function changelogObjectPath(applicationId) {
  return `${applicationId}/changelogs.json`;
}

// Reads a JSON object through a fresh signed URL. Storage's direct download() can keep serving an
// older copy of an overwritten file for a while, which made the loader show stale changes.
async function downloadFresh(admin, path) {
  const { data: signed, error: signError } = await admin.storage.from(APPLICATION_CHANGELOGS_BUCKET).createSignedUrl(path, 60);
  if (signError || !signed?.signedUrl) {
    return { data: null, error: signError || { message: "Object not found" } };
  }

  const response = await fetch(`${signed.signedUrl}&t=${Date.now()}`, { cache: "no-store" });
  if (response.status === 404) {
    return { data: null, error: { message: "Object not found" } };
  }
  if (!response.ok) {
    return { data: null, error: { message: `Storage read failed: HTTP ${response.status}` } };
  }

  const text = await response.text();
  return { data: { text: async () => text }, error: null };
}

export async function readChangelogStore(applicationId, admin = getSupabaseAdmin()) {
  if (!applicationId) return emptyStore();

  await ensureChangelogBucket(admin);
  const path = changelogObjectPath(applicationId);
  const { data, error } = await downloadFresh(admin, path);

  if (error) {
    if (/not found|does not exist|404/i.test(error.message || "")) {
      return emptyStore();
    }
    throw error;
  }

  try {
    const text = await data.text();
    const parsed = JSON.parse(text || "{}");
    const entries = Array.isArray(parsed?.entries)
      ? parsed.entries.map(normalizeChangelogEntry).filter(Boolean)
      : [];
    return { entries: sortChangelogEntries(entries) };
  } catch {
    return emptyStore();
  }
}

export async function writeChangelogStore(applicationId, entries, admin = getSupabaseAdmin()) {
  if (!applicationId) throw new Error("applicationId is required.");

  await ensureChangelogBucket(admin);
  const normalized = sortChangelogEntries(
    (Array.isArray(entries) ? entries : []).map(normalizeChangelogEntry).filter(Boolean)
  );
  const path = changelogObjectPath(applicationId);
  await writeStorageJson(APPLICATION_CHANGELOGS_BUCKET, path, { entries: normalized }, admin);
  return { entries: normalized };
}

// Product history: one event per real change of applications.version ("version")
// or applications.status ("status"), kept next to the changelog store.
function versionEventsPath(applicationId) {
  return `${applicationId}/version-events.json`;
}

function normalizeProductEvent(event) {
  if (!event || typeof event !== "object") return null;
  const id = String(event.id || "").trim();
  const changedAt = String(event.changed_at || "").trim();
  if (!id || !changedAt) return null;

  if (event.kind === "licenses") {
    return {
      id,
      kind: "licenses",
      license_action: event.license_action === "unfreeze" ? "unfreeze" : "freeze",
      changed_at: changedAt,
    };
  }

  // Events written before status tracking have no kind and are version events.
  if (event.kind === "status") {
    const toStatus = String(event.to_status || "").trim();
    if (!toStatus) return null;
    return {
      id,
      kind: "status",
      from_status: String(event.from_status || "").trim(),
      to_status: toStatus,
      changed_at: changedAt,
    };
  }

  const toVersion = String(event.to_version || "").trim();
  if (!toVersion) return null;
  return {
    id,
    kind: "version",
    from_version: String(event.from_version || "").trim(),
    to_version: toVersion,
    changed_at: changedAt,
  };
}

export async function readVersionEventStore(applicationId, admin = getSupabaseAdmin()) {
  if (!applicationId) return { events: [] };

  await ensureChangelogBucket(admin);
  const { data, error } = await downloadFresh(admin, versionEventsPath(applicationId));

  if (error) {
    if (/not found|does not exist|404/i.test(error.message || "")) {
      return { events: [] };
    }
    throw error;
  }

  try {
    const parsed = JSON.parse((await data.text()) || "{}");
    const events = Array.isArray(parsed?.events)
      ? parsed.events.map(normalizeProductEvent).filter(Boolean)
      : [];
    return { events: events.sort((a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime()) };
  } catch {
    return { events: [] };
  }
}

// Appends one or more product events in a single write. Invalid events are dropped.
export async function appendProductEvents(applicationId, events, admin = getSupabaseAdmin()) {
  if (!applicationId) throw new Error("applicationId is required.");

  const normalized = (Array.isArray(events) ? events : []).map(normalizeProductEvent).filter(Boolean);
  if (!normalized.length) return { events: (await readVersionEventStore(applicationId, admin)).events };

  const store = await readVersionEventStore(applicationId, admin);
  const merged = [...normalized, ...store.events].slice(0, 500);
  await writeStorageJson(APPLICATION_CHANGELOGS_BUCKET, versionEventsPath(applicationId), { events: merged }, admin);
  return { events: merged };
}

// Permanently removes product events (version / status history) by id.
export async function removeProductEvents(applicationId, ids, admin = getSupabaseAdmin()) {
  if (!applicationId) throw new Error("applicationId is required.");

  const idSet = new Set((Array.isArray(ids) ? ids : []).map((id) => String(id || "").trim()).filter(Boolean));
  const store = await readVersionEventStore(applicationId, admin);
  const events = store.events.filter((event) => !idSet.has(event.id));
  await writeStorageJson(APPLICATION_CHANGELOGS_BUCKET, versionEventsPath(applicationId), { events }, admin);
  return { removed: store.events.length - events.length };
}

export async function findApplicationByLoaderAppId(appId, admin = getSupabaseAdmin()) {
  if (!appId) return null;

  const { data, error } = await admin
    .from("applications")
    .select("id, app_id, name, version")
    .eq("app_id", appId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function findApplicationById(applicationId, admin = getSupabaseAdmin()) {
  if (!applicationId) return null;

  const { data, error } = await admin
    .from("applications")
    .select("id, app_id, name, version")
    .eq("id", applicationId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}
