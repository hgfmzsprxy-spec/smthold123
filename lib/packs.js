import { randomInt } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { KOMERZA_STORE_ID } from "./komerza";
import { cleanClientSeed, createSeed, drawFromSeeds, hashSeed } from "./pack-proof";
import { getCalendarSeason, getGiftEnd, getPackPeriod, getPrizesForToday, LICENSE_POOL, PACK_CODE_PREFIX, PACK_COUNT } from "./packs-config";
import { createBucketStore, createLocalStore } from "./packs-store";
import { SELLAUTH_CUSTOMER_SHOP_ID } from "./sellauth";
import { getSupabaseAdmin } from "./supabase-admin";

/**
 * Discount packs, server side. An opened pack becomes a one-use coupon in the store, or a random license
 * that the customer gets by hand: they open a ticket on Discord with the claim ID of their card.
 *
 * Files (each is written once):
 *   seeds/<day>/<user id>.json   the secret seed of the draw, fixed before the pack is opened (see pack-proof.js)
 *   drawn/<day>/<user id>.json   what the account drew that day
 *   active/<day>/<user id>.json  the coupon made for it; removed once the coupon is switched off
 *   opened/<user id>/<day>.json  the finished card, kept for the calendar
 *   licenses/<claim id>.json     who won which license, to check a ticket against
 */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CLEANUP_EVERY_MS = 10 * 60 * 1000;
const CLEANUP_BATCH = 40;

const komerzaKey = () => String(process.env.KOMERZA_API_KEY || "").trim();
const sellauthKey = () => String(process.env.SELLAUTH_API_KEY || "").trim();

const isTestMode = () => getPackMode() === "test";
const getStore = () => (isTestMode() ? createLocalStore() : createBucketStore(getSupabaseAdmin()));

/** "live" creates real coupons, "test" plays along without them (local development), "off" hides packs. */
export function getPackMode() {
  if (komerzaKey() && KOMERZA_STORE_ID) return "live";
  return process.env.NODE_ENV === "production" ? "off" : "test";
}

export async function getRequestUser(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const url = String(process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = String(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();
  if (!token || !url || !anonKey) return null;

  const client = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getUser(token);
  return error ? null : data?.user || null;
}

function createCode(prefix) {
  return prefix + Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

/** The secret seed of this account for one day. Whoever writes it first decides it, afterwards it never changes. */
async function getServerSeed(store, userId, day) {
  const path = `seeds/${day}/${userId}.json`;
  const saved = await store.read(path);
  if (saved) return saved.seed;

  await store.prepare();
  const seed = createSeed(32);
  if (await store.writeOnce(path, { seed, createdAt: new Date().toISOString() })) return seed;
  return (await store.read(path)).seed;
}

async function drawCard({ serverSeed, clientSeed, pack, day, openedDays }) {
  const prizes = getPrizesForToday(getCalendarSeason(), openedDays);
  const { roll, prize, license } = await drawFromSeeds({ serverSeed, clientSeed, day, pack, prizes, licenses: LICENSE_POOL });
  const { id, title, rarity, percent } = prize;
  const isReal = !isTestMode();
  return {
    prizeId: id,
    title,
    rarity,
    percent: percent || 0,
    license,
    claimId: isReal && license ? createCode("WIN-") : "",
    code: isReal && !license ? createCode(PACK_CODE_PREFIX) : "",
    expiresAt: getGiftEnd(day),
    openedAt: new Date().toISOString(),
    proof: {
      serverSeed,
      hash: await hashSeed(serverSeed),
      clientSeed,
      pack,
      day,
      roll,
      prizes: prizes.map((option) => ({ id: option.id, weight: option.weight, percent: option.percent || 0, isLicense: Boolean(option.isLicense) })),
      licenses: license ? LICENSE_POOL : null,
    },
  };
}

/** `body` is left out when only reading. */
async function callStore(url, key, method, body) {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      "User-Agent": "storefront-packs/1.0",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || data?.success === false) {
    throw new Error(`${new URL(url).hostname} ${response.status}: ${data?.message || "request failed"}`);
  }
  return data;
}

const komerzaUrl = (path = "") => `https://api.komerza.com/stores/${KOMERZA_STORE_ID}/coupons${path}`;
const isTaken = (error) => /exist|taken|unique|duplicate|already/i.test(error?.message || "");

async function createCoupon({ code, percent, expiresAt }) {
  const coupon = { code, percent, komerzaId: null, crypto: false };

  try {
    const created = await callStore(komerzaUrl(), komerzaKey(), "POST", {
      code,
      percentageDecrease: percent,
      maximumUses: 1,
      isEnabled: true,
    });
    coupon.komerzaId = created?.data?.id || null;
  } catch (error) {
    // The same code can only be there because an earlier try for this pack got through.
    if (!isTaken(error)) throw error;
  }

  if (sellauthKey()) {
    try {
      await callStore(`https://api.sellauth.com/v1/shops/${SELLAUTH_CUSTOMER_SHOP_ID}/coupons`, sellauthKey(), "POST", {
        code,
        global: true,
        type: "percentage",
        discount: percent,
        max_uses: 1,
        uses_count_mode: "paid",
        // Only takes a date, so the coupon runs until the day after the card.
        expiration_date: getPackPeriod(new Date(expiresAt).getTime()).id,
      });
      coupon.crypto = true;
    } catch (error) {
      coupon.crypto = isTaken(error);
      if (!coupon.crypto) console.error("[packs] crypto coupon failed:", error.message);
    }
  }

  return coupon;
}

function toPublicPack(card, day) {
  return {
    day,
    prizeId: card.prizeId,
    title: card.title,
    rarity: card.rarity,
    percent: card.percent,
    license: card.license || null,
    claimId: card.claimId || "",
    code: card.code,
    crypto: Boolean(card.crypto),
    expiresAt: getGiftEnd(day),
    test: isTestMode(),
    // Cards drawn before draws could be checked have none.
    proof: card.proof || null,
  };
}

async function listOpenedDays(store, userId) {
  const names = await store.list(`opened/${userId}`);
  return names.map((name) => name.replace(/\.json$/, "")).sort();
}

/** Today's card, the days with an opened card and the hash that fixes today's draw. Reads nothing for guests. */
export async function getPackState(userId) {
  if (!userId) return { pack: null, openedDays: [], seedHash: null };

  const store = getStore();
  const openedDays = await listOpenedDays(store, userId);
  const today = getPackPeriod().id;
  if (openedDays.includes(today)) {
    const card = await store.read(`opened/${userId}/${today}.json`);
    return { pack: toPublicPack(card, today), openedDays, seedHash: card.proof?.hash || null };
  }
  return { pack: null, openedDays, seedHash: await hashSeed(await getServerSeed(store, userId, today)) };
}

/** The cards this account opened during the running calendar, by day. Old codes are left out. */
export async function getCalendarCards(userId) {
  const season = getCalendarSeason();
  if (!season || !userId) return {};

  const store = getStore();
  const days = (await listOpenedDays(store, userId)).filter((day) => season.days.includes(day));
  const cards = await Promise.all(days.map((day) => store.read(`opened/${userId}/${day}.json`)));
  return Object.fromEntries(
    days.flatMap((day, index) => {
      const card = cards[index];
      return card ? [[day, { prizeId: card.prizeId, title: card.title, rarity: card.rarity, percent: card.percent, license: card.license || null }]] : [];
    })
  );
}

/** Can the coupon still be used? Only switched-on coupons have a file in active/. */
async function isCouponOpen(store, userId, day) {
  const coupon = await store.read(`active/${day}/${userId}.json`);
  if (!coupon?.komerzaId) return Boolean(coupon);

  try {
    const { data } = await callStore(komerzaUrl(`/${coupon.komerzaId}`), komerzaKey(), "GET");
    return data?.isEnabled !== false && !(data?.uses > 0);
  } catch (error) {
    // Better to show a used code than to hide a good one.
    console.error("[packs] coupon check failed:", error.message);
    return true;
  }
}

/** Every discount of this account that can still be used and every license it won, newest first. */
export async function getGifts(userId) {
  if (!userId) return [];

  const store = getStore();
  const days = (await listOpenedDays(store, userId)).filter((day) => Date.parse(getGiftEnd(day)) > Date.now()).reverse();
  const gifts = await Promise.all(
    days.map(async (day) => {
      const card = await store.read(`opened/${userId}/${day}.json`);
      if (!card) return null;
      const isOpen = isTestMode() || card.license || (await isCouponOpen(store, userId, day));
      return isOpen ? toPublicPack(card, day) : null;
    })
  );
  return gifts.filter(Boolean);
}

/** The Discord account behind a site account, from the login itself and not from the profile the user can edit. */
function getDiscordAccount(user) {
  const identity = (user.identities || []).find(({ provider }) => provider === "discord");
  return { id: identity?.id || "", name: identity?.identity_data?.full_name || identity?.identity_data?.name || "" };
}

/** Opens today's pack. Opening again on the same day returns the same card, whatever is sent then. */
export async function openPack(user, choice = {}) {
  const userId = user.id;
  const today = getPackPeriod().id;
  const store = getStore();
  await store.prepare();

  const openedPath = `opened/${userId}/${today}.json`;
  const drawnPath = `drawn/${today}/${userId}.json`;
  const activePath = `active/${today}/${userId}.json`;

  const openedDays = await listOpenedDays(store, userId);
  if (openedDays.includes(today)) return toPublicPack(await store.read(openedPath), today);

  // If the store was down the first time, the next click finishes the same pack.
  let card = await store.read(drawnPath);
  if (!card) {
    const draw = await drawCard({
      serverSeed: await getServerSeed(store, userId, today),
      clientSeed: cleanClientSeed(choice.clientSeed) || createSeed(8),
      pack: Number.isInteger(choice.pack) && choice.pack >= 1 && choice.pack <= PACK_COUNT ? choice.pack : 1,
      day: today,
      openedDays,
    });
    card = (await store.writeOnce(drawnPath, draw)) ? draw : await store.read(drawnPath);
    if (!card) throw new Error("The pack could not be saved.");
  }

  if (card.claimId) {
    const { product, variant } = card.license;
    await store.writeOnce(`licenses/${card.claimId}.json`, {
      claimId: card.claimId,
      product,
      variant,
      discord: getDiscordAccount(user),
      userId,
      wonOn: today,
      claimUntil: card.expiresAt,
    });
  }

  if (card.code) {
    let coupon = await store.read(activePath);
    if (!coupon) {
      coupon = await createCoupon(card);
      await store.writeOnce(activePath, coupon);
    }
    card = { ...card, crypto: coupon.crypto };
  }

  await store.writeOnce(openedPath, card);
  return toPublicPack(card, today);
}

let lastCleanup = 0;

/** Komerza coupons have no end date in the API, so the ones that ran out are switched off here. */
export async function closeExpiredPacks() {
  if (getPackMode() !== "live" || Date.now() - lastCleanup < CLEANUP_EVERY_MS) return;
  lastCleanup = Date.now();

  const store = getStore();
  let left = CLEANUP_BATCH;

  for (const day of await store.list("active")) {
    if (left <= 0 || Date.parse(getGiftEnd(day)) > Date.now()) continue;
    for (const file of await store.list(`active/${day}`, left)) {
      left -= 1;
      const path = `active/${day}/${file}`;
      try {
        const coupon = await store.read(path);
        if (coupon?.komerzaId) {
          await callStore(komerzaUrl(`/${coupon.komerzaId}`), komerzaKey(), "PUT", {
            code: coupon.code,
            percentageDecrease: coupon.percent,
            maximumUses: 1,
            isEnabled: false,
          });
        }
        await store.remove(path);
      } catch (error) {
        // Deleted in the admin panel, so there is nothing left to switch off.
        if (/^api\.komerza\.com 404\b/.test(error.message)) {
          await store.remove(path).catch(() => {});
          continue;
        }
        console.error("[packs] could not switch off an expired coupon:", error.message);
      }
    }
  }
}
