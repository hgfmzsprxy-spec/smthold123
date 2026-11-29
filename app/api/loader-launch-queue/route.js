import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { LOADER_APP_IDS } from "../../../lib/loader-redeem";
import {
  listNetworkDevices,
  accountKeyFromRequest,
  networkKeyFromRequest,
  readLoaderDevicesStore,
  writeLoaderDevicesStore,
} from "../../../lib/loader-devices";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

const VALID_APP_IDS = new Set(Object.values(LOADER_APP_IDS).filter(Boolean));
const DEVICE_ID_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

// Queues a launch for another device on the same network. That device's loader picks it up (next step).
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const appId = String(body?.appId || "").trim();
    const targetDeviceId = String(body?.targetDeviceId || "").trim();
    const licenseKey = String(body?.licenseKey || "").trim();
    if (!VALID_APP_IDS.has(appId)) return NextResponse.json({ error: "Unknown product." }, { status: 400 });
    if (!DEVICE_ID_PATTERN.test(targetDeviceId)) return NextResponse.json({ error: "Invalid device." }, { status: 400 });
    if (!licenseKey) return NextResponse.json({ error: "A redeemed license is required." }, { status: 400 });

    const admin = getSupabaseAdmin();
    const networkKey = networkKeyFromRequest(request);
    const accountKey = await accountKeyFromRequest(request);
    const store = await readLoaderDevicesStore(admin);
    const target = listNetworkDevices(store, { networkKey, accountKey, deviceId: "" }).find((device) => device.id === targetDeviceId);
    if (!target) return NextResponse.json({ error: "That device is not on your network anymore." }, { status: 404 });

    store.launches.push({ id: randomUUID(), appId, targetDeviceId, licenseKey, createdAt: new Date().toISOString() });
    await writeLoaderDevicesStore(store, admin);
    return NextResponse.json({ ok: true, deviceName: target.name });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
