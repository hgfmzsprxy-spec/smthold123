import { getTotalWeight, pickPrize } from "./packs-config";

/**
 * Provably fair draws. The same code runs on the server, which draws, and in the browser, which checks.
 *
 * 1. Before a pack is opened the server fixes a secret seed and shows only its SHA-256 hash.
 * 2. The customer brings a seed of their own and picks a pack.
 * 3. HMAC-SHA256(server seed, "customer seed:day:pack") gives the number that decides the card.
 *    For a random license the next digits pick the product, and the ones after that its variant.
 * 4. Afterwards the server seed is revealed, so the hash and the number can be calculated again.
 */
const ROLL_DIGITS = 13; // 52 bits, the most a JavaScript number holds without rounding

const encoder = new TextEncoder();
const toHex = (buffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");

export function createSeed(byteCount) {
  return toHex(crypto.getRandomValues(new Uint8Array(byteCount)).buffer);
}

/** What a customer may type as their seed; anything else is dropped. */
export function cleanClientSeed(value) {
  return String(value ?? "").replace(/[^\w-]/g, "").slice(0, 32);
}

export async function hashSeed(serverSeed) {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(serverSeed)));
}

/** The n-th group of digits as a number from 0 up to (not including) 1. */
function readNumber(hmac, index) {
  const start = index * ROLL_DIGITS;
  return parseInt(hmac.slice(start, start + ROLL_DIGITS), 16) / 16 ** ROLL_DIGITS;
}

function pickLicense(hmac, licenses) {
  const pick = (list, index) => list[Math.floor(readNumber(hmac, index) * list.length)];
  const { slug, product, variants } = pick(licenses, 1);
  return { slug, product, variant: pick(variants, 2) };
}

/** `roll` is from 0 up to (not including) 1; `prizes` need an `id` and a `weight`, `licenses` are only for a random license. */
export async function drawFromSeeds({ serverSeed, clientSeed, day, pack, prizes, licenses }) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(serverSeed), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const hmac = toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(`${clientSeed}:${day}:${pack}`)));
  const roll = readNumber(hmac, 0);
  const prize = pickPrize(roll * getTotalWeight(prizes), prizes);
  return { hmac, roll, prize, license: prize.isLicense ? pickLicense(hmac, licenses) : null };
}

/** The hex digits a roll was made from. */
export function rollToDigits(roll) {
  return Math.round(roll * 16 ** ROLL_DIGITS).toString(16).padStart(ROLL_DIGITS, "0");
}
