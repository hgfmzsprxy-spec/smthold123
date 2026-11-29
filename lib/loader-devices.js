import { createHash } from "crypto";
import { createClient } from "@supabase/supabase-js";
import { writeStorageJson } from "./storage-json";
import { getSupabaseAdmin } from "./supabase-admin";

// Devices that opened a loader product, grouped by network (a hash of the public IP), plus pending launches.
const DEVICES_BUCKET = "application-changelogs";
const DEVICES_PATH = "site/loader-devices.json";
export const DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// Account key from the signed-in user's session token (verified by Supabase). Empty when signed out.
export async function accountKeyFromRequest(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return "";
  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  if (!url || !anonKey) return "";
  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data?.user?.id) return "";
  return createHash("sha256").update(`loader-account:${data.user.id}`).digest("hex");
}

export function networkKeyFromRequest(request) {
  const forwarded = String(request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const ip = forwarded || String(request.headers.get("x-real-ip") || "").trim();
  if (!ip) return "";
  return createHash("sha256").update(`loader-network:${ip}`).digest("hex");
}

// Fresh read through a signed URL: direct download() can serve an older copy after an overwrite.
export async function readLoaderDevicesStore(admin = getSupabaseAdmin()) {
  const empty = { devices: [], launches: [], scans: {} };
  const { data: signed, error } = await admin.storage.from(DEVICES_BUCKET).createSignedUrl(DEVICES_PATH, 60);
  if (error || !signed?.signedUrl) return empty;

  const response = await fetch(`${signed.signedUrl}&t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) return empty;
  const parsed = JSON.parse((await response.text()) || "{}");
  return {
    devices: Array.isArray(parsed.devices) ? parsed.devices : [],
    launches: Array.isArray(parsed.launches) ? parsed.launches : [],
    // Latest LAN scan per account: { [accountKey]: { updatedAt, devices: [{ ip, mac, hostname }] } }.
    scans: parsed.scans && typeof parsed.scans === "object" ? parsed.scans : {},
  };
}

export async function writeLoaderDevicesStore(store, admin = getSupabaseAdmin()) {
  const now = Date.now();
  const devices = store.devices.filter((device) => now - Date.parse(device.lastSeen) <= DEVICE_TTL_MS);
  const launches = store.launches.filter((launch) => now - Date.parse(launch.createdAt) <= DEVICE_TTL_MS);
  const scans = store.scans || {};
  await writeStorageJson(DEVICES_BUCKET, DEVICES_PATH, { devices, launches, scans }, admin);
  return { devices, launches, scans };
}

// Records (or refreshes) this device as seen on its network for one product.
export function touchDevice(store, { appId, deviceId, name, networkKey, accountKey = "" }) {
  const now = new Date().toISOString();
  const existing = store.devices.find((device) => device.id === deviceId);
  if (existing) {
    existing.name = name;
    existing.networkKey = networkKey;
    existing.accountKey = accountKey;
    existing.appId = appId;
    existing.lastSeen = now;
  } else {
    store.devices.push({ id: deviceId, appId, name, networkKey, accountKey, lastSeen: now });
  }
  return store;
}

// Devices on the same network that were seen for this product, newest first.
// Signed in: every device linked to this account. Signed out: every device seen on this network.
export function listNetworkDevices(store, { networkKey, accountKey = "", deviceId }) {
  if (!accountKey && !networkKey) return [];
  const matching = accountKey
    ? store.devices.filter((device) => device.accountKey === accountKey)
    : store.devices.filter((device) => device.networkKey === networkKey);
  return matching
    .sort((a, b) => Date.parse(b.lastSeen) - Date.parse(a.lastSeen))
    .map((device) => ({
      id: device.id,
      name: device.name,
      lastSeen: device.lastSeen,
      isThisDevice: device.id === deviceId,
    }));
}
