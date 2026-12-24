import { readCheckoutCoupon } from "./komerza";
import { PACK_CODE_PREFIX } from "./packs-config";

/**
 * Discounts from packs are never applied by themselves: their codes wait in My gifts on the dashboard.
 * They are only remembered here so the checkout can show what a code is worth once the customer enters it.
 * Saved as { userId, gifts: [{ code, percent, crypto, expiresAt }] }.
 */
const GIFTS_KEY = "pack-gifts";

function readSaved() {
  if (typeof window === "undefined") return null;

  try {
    return JSON.parse(window.localStorage.getItem(GIFTS_KEY) || "null");
  } catch {
    return null;
  }
}

const isUsable = ({ expiresAt }) => new Date(expiresAt).getTime() > Date.now();

/** Adds `packs` to the known gifts of this account. Another account on the same device starts with none. */
export function rememberGifts(userId, packs) {
  if (typeof window === "undefined") return;

  const saved = readSaved();
  const known = new Map(((saved?.userId === userId && saved.gifts) || []).filter(isUsable).map((gift) => [gift.code, gift]));
  for (const { code, percent, crypto, expiresAt } of packs) {
    if (code) known.set(code, { code, percent, crypto, expiresAt });
  }

  try {
    window.localStorage.setItem(GIFTS_KEY, JSON.stringify({ userId, gifts: [...known.values()] }));
  } catch {
    // Without storage the code still works, the checkout only cannot show its value.
  }
}

/** The gift with this code, or undefined for any other code. */
export function findGift(code) {
  return readSaved()?.gifts?.filter(isUsable).find((gift) => gift.code === code.trim().toUpperCase());
}

/** What to put in the coupon field: the last code the customer used, but never one from a pack. */
export function readDefaultCoupon() {
  const saved = readCheckoutCoupon();
  return saved.toUpperCase().startsWith(PACK_CODE_PREFIX) ? "" : saved;
}
