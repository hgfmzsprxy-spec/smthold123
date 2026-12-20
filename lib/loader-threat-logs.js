import { randomUUID } from "crypto";
import { getSupabaseAdmin } from "./supabase-admin";

const TABLE = "loader_threat_logs";
const MAX_THREAT_LOGS = 500;
export const THREAT_SCREENSHOTS_BUCKET = "threat-screenshots";
const SCREENSHOT_SIGNED_URL_SECONDS = 60 * 60;
const MAX_SCREENSHOTS_PER_REPORT = 8;

// Known detection types the loader reports, with friendly labels for the dashboard.
// Unknown types still store/display (falling back to the raw key).
export const THREAT_TYPE_LABELS = {
  debugger: "Debugger",
  "analysis-tool": "Analysis tool",
  "ntdll-hook": "ntdll hook",
  integrity: "Code tamper",
  "virtual-machine": "VM / sandbox",
};

export function threatTypeLabel(type) {
  const key = String(type || "").trim();
  return THREAT_TYPE_LABELS[key] || key || "Unknown";
}

const SELECT_COLUMNS = [
  "id",
  "created_at",
  "type",
  "detail",
  "hwid",
  "discord_user_id",
  "discord_username",
  "license",
  "session_id",
  "os",
  "loader_version",
  "screenshots",
].join(", ");

function toNum(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function normalizeThreatScreenshots(value) {
  let source = value;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      source = [];
    }
  }
  if (!Array.isArray(source)) return [];
  return source
    .map((shot) => {
      if (!shot || typeof shot !== "object") return null;
      const path = String(shot.path || "").trim();
      const url = String(shot.url || "").trim();
      if (!path && !url) return null;
      return {
        path,
        url,
        monitor: toNum(shot.monitor),
        width: toNum(shot.width),
        height: toNum(shot.height),
        mime: String(shot.mime || "image/jpeg").trim() || "image/jpeg",
      };
    })
    .filter(Boolean);
}

export function normalizeThreatLogEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const id = String(entry.id || "").trim();
  if (!id) return null;
  return {
    id,
    created_at: String(entry.created_at || entry.createdAt || "").trim() || new Date().toISOString(),
    type: String(entry.type || "").trim(),
    detail: String(entry.detail || "").trim(),
    hwid: String(entry.hwid || entry.hardware_id || "").trim(),
    discord_user_id: String(entry.discord_user_id || entry.discordUserId || "").trim(),
    discord_username: String(entry.discord_username || entry.discordUsername || "").trim(),
    license: String(entry.license || entry.license_key || "").trim(),
    session_id: String(entry.session_id || entry.sessionId || "").trim(),
    os: String(entry.os || "").trim(),
    loader_version: String(entry.loader_version || entry.loaderVersion || "").trim(),
    screenshots: normalizeThreatScreenshots(entry.screenshots),
  };
}

/**
 * Upload base64 monitor screenshots from a loader report to private storage.
 * Returns persist-ready screenshot meta ({ path, monitor, width, height, mime }).
 * Best effort: a failed upload is skipped, never throwing away the whole report.
 */
export async function uploadThreatScreenshots(value, admin = getSupabaseAdmin()) {
  let source = value;
  if (typeof source === "string") {
    try {
      source = JSON.parse(source);
    } catch {
      source = [];
    }
  }
  if (!Array.isArray(source) || !source.length) return [];

  const out = [];
  for (const shot of source.slice(0, MAX_SCREENSHOTS_PER_REPORT)) {
    if (!shot || typeof shot !== "object") continue;
    const data = String(shot.data || shot.b64 || shot.base64 || "").trim();
    if (!data) continue;
    let buffer;
    try {
      buffer = Buffer.from(data, "base64");
    } catch {
      continue;
    }
    if (!buffer?.length) continue;

    const mime = String(shot.mime || "image/jpeg").trim() || "image/jpeg";
    const ext = mime.includes("png") ? "png" : "jpg";
    const path = `${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`;
    const { error } = await admin.storage
      .from(THREAT_SCREENSHOTS_BUCKET)
      .upload(path, buffer, { contentType: mime, upsert: false });
    if (error) continue;

    out.push({
      path,
      monitor: toNum(shot.monitor),
      width: toNum(shot.width),
      height: toNum(shot.height),
      mime,
    });
  }
  return out;
}

/** Replace each screenshot's path with a short-lived signed URL, in place. */
export async function signThreatScreenshots(entries, admin = getSupabaseAdmin()) {
  const list = Array.isArray(entries) ? entries : [];
  const paths = new Set();
  for (const entry of list) {
    for (const shot of entry?.screenshots || []) {
      if (shot?.path && !shot?.url) paths.add(shot.path);
    }
  }
  if (!paths.size) return list;

  const urlByPath = new Map();
  const all = Array.from(paths);
  for (let i = 0; i < all.length; i += 100) {
    const chunk = all.slice(i, i + 100);
    try {
      const { data } = await admin.storage
        .from(THREAT_SCREENSHOTS_BUCKET)
        .createSignedUrls(chunk, SCREENSHOT_SIGNED_URL_SECONDS);
      for (const item of data || []) {
        if (item?.path && (item?.signedUrl || item?.signedURL)) {
          urlByPath.set(item.path, item.signedUrl || item.signedURL);
        }
      }
    } catch {
      // leave these unsigned
    }
  }

  for (const entry of list) {
    if (!entry?.screenshots?.length) continue;
    entry.screenshots = entry.screenshots.map((shot) =>
      shot?.path && urlByPath.has(shot.path) ? { ...shot, url: urlByPath.get(shot.path) } : shot
    );
  }
  return list;
}

/** Best-effort removal of a log's screenshot objects from storage. */
export async function removeThreatScreenshots(entries, admin = getSupabaseAdmin()) {
  const list = Array.isArray(entries) ? entries : [entries];
  const paths = [];
  for (const entry of list) {
    for (const shot of normalizeThreatScreenshots(entry?.screenshots)) {
      if (shot.path) paths.push(shot.path);
    }
  }
  if (paths.length) {
    await admin.storage.from(THREAT_SCREENSHOTS_BUCKET).remove(paths).catch(() => {});
  }
}

/** Build a persist-ready row from a loader report body (trusted only after sanitising). */
export function buildThreatLogRow(body = {}) {
  const clip = (value, max = 512) => String(value ?? "").trim().slice(0, max);
  return {
    type: clip(body.type, 64) || "unknown",
    detail: clip(body.detail, 1024),
    hwid: clip(body.hwid || body.hardware_id, 1024),
    discord_user_id: clip(body.discord_user_id || body.discordUserId, 64),
    discord_username: clip(body.discord_username || body.discordUsername, 128),
    license: clip(body.license || body.license_key, 256),
    session_id: clip(body.session_id || body.sessionId, 64),
    os: clip(body.os, 128),
    loader_version: clip(body.loader_version || body.loaderVersion, 32),
  };
}

export async function appendThreatLog(row, admin = getSupabaseAdmin()) {
  const { data, error } = await admin.from(TABLE).insert(row).select(SELECT_COLUMNS).maybeSingle();
  if (error) throw error;

  // Best-effort cap: trim anything beyond the newest MAX_THREAT_LOGS rows.
  void trimThreatLogs(admin).catch(() => {});

  return { entry: normalizeThreatLogEntry(data) };
}

async function trimThreatLogs(admin = getSupabaseAdmin()) {
  const { data, error } = await admin
    .from(TABLE)
    .select("id")
    .order("created_at", { ascending: false })
    .range(MAX_THREAT_LOGS, MAX_THREAT_LOGS + 999);
  if (error || !Array.isArray(data) || !data.length) return;
  const ids = data.map((row) => row.id).filter(Boolean);
  if (ids.length) await admin.from(TABLE).delete().in("id", ids);
}

/** Normalized threat logs for the given HWIDs, newest first (for the Banned-users tab). */
export async function readThreatLogsForHwids(hwids, admin = getSupabaseAdmin()) {
  const list = Array.from(
    new Set((Array.isArray(hwids) ? hwids : []).map((v) => String(v || "").trim()).filter(Boolean))
  );
  if (!list.length) return [];
  const { data, error } = await admin
    .from(TABLE)
    .select(SELECT_COLUMNS)
    .in("hwid", list)
    .order("created_at", { ascending: false })
    .limit(MAX_THREAT_LOGS);
  if (error) throw error;
  return (data || []).map(normalizeThreatLogEntry).filter(Boolean);
}

export async function readThreatLogs(admin = getSupabaseAdmin()) {
  const { data, error } = await admin
    .from(TABLE)
    .select(SELECT_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(MAX_THREAT_LOGS);
  if (error) throw error;
  return (data || []).map(normalizeThreatLogEntry).filter(Boolean);
}

export async function deleteThreatLogById(id, admin = getSupabaseAdmin()) {
  const logId = String(id || "").trim();
  if (!logId) throw new Error("Log id is required.");

  const { data } = await admin.from(TABLE).select("id, screenshots").eq("id", logId).maybeSingle();
  if (data) await removeThreatScreenshots(data, admin);

  const { error } = await admin.from(TABLE).delete().eq("id", logId);
  if (error) throw error;
  return { deleted: 1, ids: [logId] };
}

export async function deleteAllThreatLogs(admin = getSupabaseAdmin()) {
  const { data, error } = await admin
    .from(TABLE)
    .select("id, screenshots")
    .order("created_at", { ascending: false })
    .limit(MAX_THREAT_LOGS);
  if (error) throw error;
  const ids = (data || []).map((row) => row.id).filter(Boolean);
  if (!ids.length) return { deleted: 0, ids: [] };

  await removeThreatScreenshots(data, admin);

  const { error: delError } = await admin.from(TABLE).delete().in("id", ids);
  if (delError) throw delError;
  return { deleted: ids.length, ids };
}
