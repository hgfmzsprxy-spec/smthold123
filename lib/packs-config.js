/** Discount packs: what can drop, how often, and when new packs arrive. Safe to import in the browser. */

import { KOMERZA_PRODUCTS } from "./komerza";

export const PACK_COUNT = 3;

// From the most common to the best. `weight` is the chance out of the total (100 here), `percent` the discount.
// A prize with `isLicense` gives a random license from LICENSE_POOL instead of a discount.
export const PACK_PRIZES = [
  { id: "bauble", title: "Bauble", rarity: "common", percent: 10, weight: 50 },
  { id: "gift", title: "Gift Box", rarity: "rare", percent: 25, weight: 30 },
  { id: "candy-cane", title: "Candy Cane", rarity: "epic", percent: 40, weight: 15 },
  { id: "phantom", title: "Golden Phantom", rarity: "legendary", isLicense: true, weight: 5 },
];

/** What the random license can be: any product but the spoofers, with any of its variants. */
export const LICENSE_POOL = [
  ["fortnite-private", "Fortnite Private"],
  ["rob-run", "Rob Run External"],
  ["call-of-duty", "Call of Duty"],
  ["apex-legends", "Apex Legends"],
  ["arc-raiders", "Arc Raiders"],
  ["kbm-aim-assist", "KBM Aim Assist"],
].map(([slug, product]) => ({ slug, product, variants: Object.keys(KOMERZA_PRODUCTS[slug].variants) }));

/** "40% off" or "Random license", for a prize as well as for an opened card. */
export function getPrizeLabel({ percent }) {
  return percent ? `${percent}% off` : "Random license";
}

export const PACK_CODE_PREFIX = "PHANTOM-";

/** The Christmas calendar runs every winter for `dayCount` days from this date (month 11 is December). */
export const CALENDAR_START = { month: 11, day: 20 };
export const CALENDAR_DAY_COUNT = 13;
export const CALENDAR_STREAK = 7;

/** The 7th day in a row gives at least the epic card. The chance of a license stays the same. */
export const CALENDAR_TOP_PRIZES = [
  { ...PACK_PRIZES[2], weight: 95 },
  { ...PACK_PRIZES[3], weight: 5 },
];

const DAY_MS = 24 * 60 * 60 * 1000;
/** New days start at midnight UTC+1, all year round and at the same moment for everyone. */
export const DAY_OFFSET_MS = 60 * 60 * 1000;

const toDayId = (time) => new Date(time).toISOString().slice(0, 10);

/** One pack per account per day. */
export function getPackPeriod(now = Date.now()) {
  const id = toDayId(now + DAY_OFFSET_MS);
  const endsAt = Date.parse(id) + DAY_MS - DAY_OFFSET_MS;
  return { id, endsAt: new Date(endsAt).toISOString() };
}

/** When a day of the calendar begins. */
export function getDayStart(day) {
  return Date.parse(day) - DAY_OFFSET_MS;
}

/** Every day of the running calendar as "2026-12-20", or null outside the season. */
export function getCalendarSeason(now = Date.now()) {
  const today = getPackPeriod(now).id;
  const year = Number(today.slice(0, 4));

  // In January the season still belongs to the previous year.
  for (const startYear of [year, year - 1]) {
    const days = Array.from({ length: CALENDAR_DAY_COUNT }, (_, index) =>
      toDayId(Date.UTC(startYear, CALENDAR_START.month, CALENDAR_START.day + index))
    );
    if (days.includes(today)) return { days, today, dayNumber: days.indexOf(today) + 1 };
  }
  return null;
}

/** Until when the discount from `day` can be used: the end of the calendar, or of the day itself outside of it. */
export function getGiftEnd(day) {
  const season = getCalendarSeason(getDayStart(day));
  return getPackPeriod(getDayStart(season ? season.days.at(-1) : day)).endsAt;
}

/** "January 2, 2027", the day on which a discount ends. The same date for everyone. */
export function formatGiftEnd(expiresAt) {
  const day = getPackPeriod(new Date(expiresAt).getTime()).id;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(day));
}

/** Days opened in a row. A day that is not over yet does not break the row. */
export function getCalendarStreak(season, openedDays) {
  let run = 0;
  let longest = 0;
  for (const day of season.days) {
    if (day > season.today) break;
    if (openedDays.includes(day)) run += 1;
    else if (day < season.today) run = 0;
    longest = Math.max(longest, run);
  }
  const isDone = longest >= CALENDAR_STREAK;
  return { count: isDone ? CALENDAR_STREAK : run, isDone };
}

/** The cards that can drop today, given the days this account opened before. */
export function getPrizesForToday(season, openedDays) {
  if (!season) return PACK_PRIZES;

  const streak = getCalendarStreak(season, openedDays);
  const completesStreak = !streak.isDone && streak.count + 1 === CALENDAR_STREAK;
  return completesStreak ? CALENDAR_TOP_PRIZES : PACK_PRIZES;
}

export function getTotalWeight(prizes) {
  return prizes.reduce((sum, prize) => sum + prize.weight, 0);
}

/** The prizes of a draw with their chance and the slice of 0–100 each of them wins. */
export function getPrizeTable(prizes) {
  const total = getTotalWeight(prizes);
  let from = 0;
  return prizes.map((prize) => {
    const chance = (prize.weight / total) * 100;
    const row = { ...prize, chance, from, to: from + chance };
    from = row.to;
    return row;
  });
}

/** `roll` is a number from 0 up to (not including) the total weight of `prizes`. */
export function pickPrize(roll, prizes = PACK_PRIZES) {
  let left = roll;
  for (const prize of prizes) {
    left -= prize.weight;
    if (left < 0) return prize;
  }
  return prizes[0];
}
