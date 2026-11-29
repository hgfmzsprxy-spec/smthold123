import { NextResponse } from "next/server";
import {
  accountKeyFromRequest,
  readLoaderDevicesStore,
  writeLoaderDevicesStore,
} from "../../../lib/loader-devices";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

const MAX_DEVICES = 512;
const IPV4 = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;
const MAC = /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/;

// Stores the latest LAN scan of the signed-in account (sent by scripts/lan-scan.mjs).
export async function POST(request) {
  try {
    const accountKey = await accountKeyFromRequest(request);
    if (!accountKey) return NextResponse.json({ error: "Sign in to upload a network scan." }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const input = Array.isArray(body?.devices) ? body.devices.slice(0, MAX_DEVICES) : [];
    const devices = input
      .map((device) => ({
        ip: String(device?.ip || "").trim(),
        mac: String(device?.mac || "").trim().toLowerCase(),
        hostname: String(device?.hostname || "").trim().slice(0, 80),
      }))
      .filter((device) => IPV4.test(device.ip))
      .map((device) => ({ ...device, mac: MAC.test(device.mac) ? device.mac : "" }));

    const admin = getSupabaseAdmin();
    const store = await readLoaderDevicesStore(admin);
    store.scans = { ...(store.scans || {}), [accountKey]: { updatedAt: new Date().toISOString(), devices } };
    await writeLoaderDevicesStore(store, admin);
    return NextResponse.json({ ok: true, count: devices.length });
  } catch (error) {
    return NextResponse.json({ error: error?.message || String(error) }, { status: 500 });
  }
}
