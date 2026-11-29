#!/usr/bin/env node
// LAN scanner: finds the devices on your local network (IP, MAC, name) and sends the list to
// phantom-cheats.com for your account, so the Choose device window can show them.
//
// Usage (Node 18+, no installs needed):
//   node scripts/lan-scan.mjs --token <your session access token> [--site https://phantom-cheats.com]
//
// The access token is the one the site keeps for your signed-in session (it expires; run again with a new one).
// Only scans the network this computer is connected to.

import os from "node:os";
import dns from "node:dns/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const isWindows = process.platform === "win32";

function parseArgs(argv) {
  const out = { site: "https://phantom-cheats.com", token: "" };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--token") out.token = argv[i + 1] || "";
    if (argv[i] === "--site") out.site = argv[i + 1] || out.site;
  }
  return out;
}

// Hosts of every IPv4 subnet this computer is on (limited to /24 around each address).
function localHosts() {
  const hosts = new Set();
  for (const list of Object.values(os.networkInterfaces())) {
    for (const net of list || []) {
      if (net.family !== "IPv4" || net.internal) continue;
      const [a, b, c] = net.address.split(".");
      for (let host = 1; host < 255; host += 1) {
        const ip = `${a}.${b}.${c}.${host}`;
        if (ip !== net.address) hosts.add(ip);
      }
    }
  }
  return [...hosts];
}

async function pingOnce(ip) {
  try {
    if (isWindows) await run("ping", ["-n", "1", "-w", "300", ip], { timeout: 2000 });
    else await run("ping", ["-c", "1", "-W", "1", ip], { timeout: 2000 });
    return true;
  } catch {
    return false;
  }
}

// Pings every host with limited parallelism. Devices that answer are "awake" and get listed.
async function pingSweep(ips) {
  const alive = new Set();
  let index = 0;
  async function worker() {
    while (index < ips.length) {
      const ip = ips[index];
      index += 1;
      if (await pingOnce(ip)) alive.add(ip);
    }
  }
  await Promise.all(Array.from({ length: 48 }, worker));
  return alive;
}

// MAC addresses from the ARP table (filled in by the ping sweep).
async function arpTable() {
  const macs = new Map();
  try {
    const { stdout } = await run("arp", isWindows ? ["-a"] : ["-an"], { timeout: 5000 });
    for (const line of stdout.split(/\r?\n/)) {
      const ip = line.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})/);
      const mac = line.match(/([0-9a-f]{2}[-:][0-9a-f]{2}[-:][0-9a-f]{2}[-:][0-9a-f]{2}[-:][0-9a-f]{2}[-:][0-9a-f]{2})/i);
      if (ip && mac) macs.set(ip[1], mac[1].replace(/-/g, ":").toLowerCase());
    }
  } catch {
    // ARP not available: devices are still listed by IP.
  }
  return macs;
}

async function hostname(ip) {
  try {
    const names = await Promise.race([
      dns.reverse(ip),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 1000)),
    ]);
    return names[0] || "";
  } catch {
    return "";
  }
}

async function main() {
  const { site, token } = parseArgs(process.argv.slice(2));
  if (!token) {
    console.error("Missing --token. Paste the access token of your signed-in session.");
    process.exit(1);
  }

  console.log("Scanning your local network...");
  const alive = await pingSweep(localHosts());
  const macs = await arpTable();
  const ips = [...new Set([...alive, ...macs.keys()])].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const devices = [];
  for (const ip of ips) {
    devices.push({ ip, mac: macs.get(ip) || "", hostname: await hostname(ip) });
  }
  console.log(`Found ${devices.length} device(s). Sending to ${site} ...`);

  const response = await fetch(`${site.replace(/\/+$/, "")}/api/loader-network-scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ devices }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error(`Upload failed: ${data.error || response.status}`);
    process.exit(1);
  }
  for (const device of devices) {
    console.log(`  ${device.ip.padEnd(16)} ${(device.mac || "-").padEnd(18)} ${device.hostname || ""}`);
  }
  console.log("Done. Open Choose device on the site to see them.");
}

main().catch((error) => {
  console.error(error?.message || error);
  process.exit(1);
});
