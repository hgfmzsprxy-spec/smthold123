import { createHash } from "crypto";
import { writeStorageJson } from "./storage-json";
import { getSupabaseAdmin } from "./supabase-admin";

// Devices that opened a loader product, grouped by network (a hash of the public IP), plus pending launches.
const DEVICES_BUCKET = "application-changelogs";
const DEVICES_PATH = "site/loader-devices.json";
export const DEVICE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function networkKeyFromRequest(request) {
  const forwarded = String(request.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const ip = forwarded || String(request.headers.get("x-real-ip") || "").trim();
  if (!ip) return "";
  return createHash("sha256").update(`loader-network:${ip}`).digest("hex");
}

// Fresh read through a signed URL: direct download() can serve an older copy after an overwrite.
export async function readLoaderDevicesStore(admin = getSupabaseAdmin()) {
  const { data: signed, error } = await admin.storage.from(DEVICES_BUCKET).createSignedUrl(DEVICES_PATH, 60);
  if (error || !signed?.signedUrl) return { devices: [], launches: [] };

  const response = await fetch(`${signed.signedUrl}&t=${Date.now()}`, { cache: "no-store" });
  if (!response.ok) return { devices: [], launches: [] };
  const parsed = JSON.parse((await response.text()) || "{}");
  return {
    devices: Array.isArray(parsed.devices) ? parsed.devices : [],
    launches: Array.isArray(parsed.launches) ? parsed.launches : [],
  };
}

export async function writeLoaderDevicesStore(store, admin = getSupabaseAdmin()) {
  const now = Date.now();
  const devices = store.devices.filter((device) => now - Date.parse(device.lastSeen) <= DEVICE_TTL_MS);
  const launches = store.launches.filter((launch) => now - Date.parse(launch.createdAt) <= DEVICE_TTL_MS);
  await writeStorageJson(DEVICES_BUCKET, DEVICES_PATH, { devices, launches }, admin);
  return { devices, launches };
}

// Records (or refreshes) this device as seen on its network for one product.
export function touchDevice(store, { appId, deviceId, name, networkKey }) {
  const now = new Date().toISOString();
  const existing = store.devices.find((device) => device.id === deviceId);
  if (existing) {
    existing.name = name;
    existing.networkKey = networkKey;
    existing.appId = appId;
    existing.lastSeen = now;
  } else {
    store.devices.push({ id: deviceId, appId, name, networkKey, lastSeen: now });
  }
  return store;
}

// Devices on the same network that were seen for this product, newest first.
export function listNetworkDevices(store, { networkKey, deviceId }) {
  if (!networkKey) return [];
  return store.devices
    .filter((device) => device.networkKey === networkKey)
    .sort((a, b) => Date.parse(b.lastSeen) - Date.parse(a.lastSeen))
    .map((device) => ({
      id: device.id,
      name: device.name,
      lastSeen: device.lastSeen,
      isThisDevice: device.id === deviceId,
    }));
}
