import { NextResponse } from "next/server";
import { LOADER_APP_IDS } from "../../../lib/loader-redeem";
import {
  listNetworkDevices,
  networkKeyFromRequest,
  readLoaderDevicesStore,
  touchDevice,
  writeLoaderDevicesStore,
} from "../../../lib/loader-devices";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

const VALID_APP_IDS = new Set(Object.values(LOADER_APP_IDS).filter(Boolean));
const DEVICE_ID_PATTERN = /^[a-zA-Z0-9-]{8,64}$/;

// Lists the devices on this network for a product. POST also records the calling device as seen.
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const appId = String(body?.appId || "").trim();
    const deviceId = String(body?.deviceId || "").trim();
    const name = String(body?.name || "Device").trim().slice(0, 60) || "Device";
    if (!VALID_APP_IDS.has(appId)) return NextResponse.json({ error: "Unknown product." }, { status: 400 });
    if (!DEVICE_ID_PATTERN.test(deviceId)) return NextResponse.json({ error: "Invalid device id." }, { status: 400 });

    const admin = getSupabaseAdmin();
    const networkKey = networkKeyFromRequest(request);
    const store = await readLoaderDevicesStore(admin);
    touchDevice(store, { appId, deviceId, name, networkKey });
    await writeLoaderDevicesStore(store, admin);
    return NextResponse.json({ devices: listNetworkDevices(store, { appId, networkKey, deviceId }) });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
