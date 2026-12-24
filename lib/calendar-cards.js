import { useSyncExternalStore } from "react";
import { requestPacks } from "./pack-state";

// The cards from the Christmas calendar, kept on this device: an opened card never changes, so the calendar can show
// it at once instead of asking the server every time. Only what the calendar shows is kept, never a discount code.
const STORAGE_KEY = "calendar-cards";
const NO_CARDS = {};

let saved = { userId: "", test: false, cards: NO_CARDS };
let pending = null;
const listeners = new Set();

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readCards(userId) {
  if (!userId) return NO_CARDS;
  if (saved.userId !== userId) {
    saved = { userId, test: false, cards: NO_CARDS };
    try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
      if (stored?.userId === userId && stored.cards) saved = stored;
    } catch {
      // Without storage the cards are asked for once per visit.
    }
  }
  return saved.cards;
}

/** Test cards and real cards are never mixed. */
function saveCards(userId, test, cards) {
  const known = readCards(userId);
  saved = { userId, test, cards: { ...(saved.test === test ? known : NO_CARDS), ...cards } };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // They stay in memory until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

/** The known cards of this account by day. */
export function useCalendarCards(userId) {
  return useSyncExternalStore(
    subscribe,
    () => readCards(userId),
    () => NO_CARDS
  );
}

/** Fetches the cards of the opened days that this device does not know yet. `packs` is the answer from /api/packs. */
export function loadMissingCards(userId, packs, days) {
  const test = Boolean(packs.test);
  const { pack, period } = packs;
  if (pack && days.includes(period.id)) {
    const { prizeId, title, rarity, percent, license } = pack;
    saveCards(userId, test, { [period.id]: { prizeId, title, rarity, percent, license: license || null } });
  }

  const known = readCards(userId);
  if (pending || (saved.test === test && days.every((day) => known[day]))) return;
  pending = requestPacks("GET", "/calendar")
    .then((body) => saveCards(userId, test, body.cards || NO_CARDS))
    // The opened days are still marked, only without a picture. Opening the calendar tries again.
    .catch(() => {})
    .finally(() => {
      pending = null;
    });
}
