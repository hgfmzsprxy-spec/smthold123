import { useSyncExternalStore } from "react";
import { PACKS_OFF_KEY } from "./pack-state-key";
import { getDayStart, getPackPeriod } from "./packs-config";
import { requestJson } from "./request-json";

// The last answer from /api/packs plus the account it belongs to. Kept between pages, so the navbar does not flicker.
let packState = null;
const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function publishPackState(next) {
  packState = next;
  listeners.forEach((listener) => listener());
}

/** Adds the card that was just opened, without asking the server again. */
export function publishOpenedPack(pack) {
  if (!packState) return;
  publishPackState({
    ...packState,
    pack,
    period: getPackPeriod(getDayStart(pack.day)),
    openedDays: [...new Set([...(packState.openedDays || []), pack.day])],
  });
}

/** `{ userId, enabled, test, period, pack, openedDays }`, or null before the first answer. */
export function usePackState() {
  return useSyncExternalStore(subscribe, () => packState, () => null);
}

/** What the server said last time, for the moment before it answers again. */
export function werePacksOff() {
  try {
    return Boolean(window.localStorage.getItem(PACKS_OFF_KEY));
  } catch {
    return false;
  }
}

function rememberPacksOff(isOff) {
  try {
    if (isOff) window.localStorage.setItem(PACKS_OFF_KEY, "1");
    else window.localStorage.removeItem(PACKS_OFF_KEY);
  } catch {
    // Without storage the gift button may show up for a moment.
  }
}

export async function requestPacks(method = "GET", path = "", body = undefined) {
  const answer = await requestJson(`/api/packs${path}`, { method, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (method === "GET" && !path) rememberPacksOff(!answer.enabled);
  return answer;
}
