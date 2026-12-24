"use client";

import { Check, Lock, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { createPortal, preload } from "react-dom";
import { loadMissingCards, useCalendarCards } from "../../lib/calendar-cards";
import { CALENDAR_CLOSE_EVENT, CALENDAR_OPEN_EVENT, CALENDAR_OPENED_EVENT, showPackDrop } from "../../lib/pack-events";
import { usePackState, werePacksOff } from "../../lib/pack-state";
import {
  CALENDAR_TOP_PRIZES,
  getCalendarSeason,
  getDayStart,
  getPackPeriod,
  getPrizeLabel,
  getPrizesForToday,
  getPrizeTable,
  PACK_PRIZES,
} from "../../lib/packs-config";
import { useAuthUser, useIsClient } from "../../lib/use-auth-user";
import { useDialog } from "../../lib/use-dialog";
import styles from "./HolidayCalendar.module.css";
import { formatTimeLeft } from "./PackDrop";

const GIFT_IMAGE = "/images/packs/calendar-gift.webp";
const GIFT_ICON = "/images/packs/calendar-gift-small.webp";
const LOWEST_TOP_PERCENT = CALENDAR_TOP_PRIZES[0].percent;
/** The best prize that can be won, shown to everyone. */
const BEST_PRIZE = PACK_PRIZES.at(-1);

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const formatDay = (day) => dayFormat.format(new Date(day));

/** Whole days, or hours once less than a day is left. */
function formatWait(day, now) {
  const hours = Math.max(1, Math.ceil((getDayStart(day) - now) / 3600000));
  const [count, unit] = hours < 24 ? [hours, "hour"] : [Math.round(hours / 24), "day"];
  return `in ${count} ${unit}${count === 1 ? "" : "s"}`;
}

/** What a day shows under its date: missed, opened, waiting for today, or still locked. */
function DayStatus({ day, status, card, now }) {
  if (status === "missed") return <span className={styles.label}>Missed</span>;

  if (status === "today") {
    return (
      <>
        <img src={GIFT_IMAGE} alt="" />
        <span className={styles.label}>Open</span>
      </>
    );
  }

  if (status === "opened") {
    return (
      <>
        {card ? <img src={`/images/packs/${card.prizeId}.webp`} alt="" /> : <Check size={20} aria-hidden="true" />}
        <span className={styles.label}>{card ? (card.license ? "License" : getPrizeLabel(card)) : "Opened"}</span>
      </>
    );
  }

  return (
    <span className={styles.locked}>
      Available <span>{formatWait(day, now)}</span>
    </span>
  );
}

function Day({ day, today, now, card, isOpened, isFinale, onOpen }) {
  const status = isOpened ? "opened" : day < today ? "missed" : day === today ? "today" : "locked";
  const content = (
    <>
      {status === "locked" ? (
        <span className={styles.lock}>
          <Lock size={26} aria-label="Locked:" />
        </span>
      ) : null}
      <strong>{formatDay(day)}</strong>
      {isFinale ? <span className={styles.finaleName}>Finale</span> : null}
      <DayStatus day={day} status={status} card={card} now={now} />
    </>
  );
  const tile = {
    className: styles.day,
    "data-status": status,
    "data-today": day === today || undefined,
    "data-rarity": card?.rarity,
  };

  return (
    <li className={isFinale ? styles.finale : undefined}>
      {day === today ? (
        <button type="button" {...tile} onClick={onOpen} title={isOpened ? "View today's card" : "Open today's card"}>
          {content}
        </button>
      ) : (
        <div {...tile}>{content}</div>
      )}
    </li>
  );
}

/** What can drop today and how likely it is, from the same table as the draw. */
function LootPool({ season, openedDays }) {
  const earlierDays = openedDays.filter((day) => day !== season.today);
  return (
    <section className={styles.pool} aria-labelledby="loot-pool-title">
      <p className={styles.boardHead}>
        <strong id="loot-pool-title">Loot pool</strong>
        <span>Today&apos;s odds</span>
      </p>
      <ul>
        {getPrizeTable(getPrizesForToday(season, earlierDays)).map(({ chance, ...prize }) => (
          <li key={prize.id} data-rarity={prize.rarity}>
            <img src={`/images/packs/${prize.id}.webp`} alt="" />
            <span>
              <strong>{prize.title}</strong>
              <small>{getPrizeLabel(prize)}</small>
            </span>
            <b>{Number(chance.toFixed(2))}%</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A prize with its picture, or a dash when there is none yet. */
function ItemStat({ label, id, title }) {
  return (
    <p className={styles.stat}>
      <span className={styles.label}>{label}</span>
      <strong>
        {id ? <img src={`/images/packs/${id}.webp`} alt="" /> : null}
        {title || "–"}
      </strong>
    </p>
  );
}

function getTodayText({ isGuest, isOpened, card, isTopDay, isLastDay, timeLeft }) {
  if (isGuest) return "Log in with Discord to open today's card. Days you already opened show up after you log in.";
  if (isOpened) {
    const result = card ? `You opened today's card: ${card.license ? `${card.license.product} license` : getPrizeLabel(card)}.` : "You opened today's card.";
    return `${result} ${isLastDay ? "It was the last one this season." : `The next one is ready in ${timeLeft}.`}`;
  }
  return `${isTopDay ? `Today's card is at least ${LOWEST_TOP_PERCENT}% off.` : "Today's card is waiting."} You can open one card a day, and missed days do not come back.`;
}

function CalendarDialog({ state, cards, isGuest, onClose }) {
  const [now, setNow] = useState(() => Date.now());
  const dialog = useDialog(onClose);

  // The pack screen stays quiet once the calendar was seen.
  useEffect(() => {
    window.dispatchEvent(new Event(CALENDAR_OPENED_EVENT));
    document.documentElement.dataset.calendarOpen = "";
    return () => {
      delete document.documentElement.dataset.calendarOpen;
    };
  }, []);

  useEffect(() => {
    const clock = setInterval(() => {
      const time = Date.now();
      if (getCalendarSeason(time)) setNow(time);
      else onClose();
    }, 20000);
    return () => clearInterval(clock);
  }, [onClose]);

  const season = getCalendarSeason(now);
  if (!season) return null;

  const { today, days, dayNumber } = season;
  const openedDays = days.filter((day) => state.openedDays.includes(day));
  const todayPack = state.period.id === today ? state.pack : null;
  const knownCards = todayPack ? { ...cards, [today]: todayPack } : cards;
  const isOpened = openedDays.includes(today);
  // A license beats every discount.
  const getValue = (card) => (card.license ? Infinity : card.percent);
  const [bestCard] = openedDays.flatMap((day) => knownCards[day] || []).sort((a, b) => getValue(b) - getValue(a) || 0);
  const isLastDay = dayNumber === days.length;
  const timeLeft = formatTimeLeft(getPackPeriod(now).endsAt, now);
  const openToday = () => showPackDrop(todayPack);

  return createPortal(
    <div className={styles.overlay} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div {...dialog} className={styles.dialog} aria-labelledby="holiday-calendar-title">
        <header className={styles.header}>
          <h2 id="holiday-calendar-title">Holiday calendar</h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className={styles.side}>
          <div className={styles.gift}>
            <img src={GIFT_IMAGE} width={552} height={560} alt="" />
            {isGuest ? (
              <span className={styles.giftLock}>
                <Lock size={15} aria-hidden="true" />
              </span>
            ) : null}
          </div>
          <p className={styles.seasonName}>Christmas &amp; New Year</p>
          <h3>
            Day {dayNumber} of {days.length}
          </h3>
          <p className={styles.text}>
            {getTodayText({
              isGuest,
              isOpened,
              card: knownCards[today],
              isTopDay: getPrizesForToday(season, openedDays) === CALENDAR_TOP_PRIZES,
              isLastDay,
              timeLeft,
            })}
          </p>
          {isOpened ? null : (
            <button type="button" className={styles.action} onClick={openToday}>
              Open today&apos;s card
            </button>
          )}

          <div className={styles.stats}>
            {/* Today's gift is the next one until it is opened; after the last one there is none. */}
            {isLastDay && isOpened ? null : (
              <p className={styles.stat}>
                <span className={styles.label}>Next available gift</span>
                <strong>{isOpened ? timeLeft : "Now"}</strong>
              </p>
            )}
            <ItemStat label="Your best" id={bestCard?.prizeId} title={bestCard?.title} />
            <ItemStat label="Best item" id={BEST_PRIZE.id} title={BEST_PRIZE.title.replace("Golden ", "")} />
          </div>
        </div>

        <div className={styles.board}>
          <p className={styles.boardHead}>
            <span>
              {formatDay(days[0])} – {formatDay(days[days.length - 1])}
            </span>
            <span>
              {openedDays.length} of {days.length} opened
            </span>
          </p>
          <ol className={styles.days}>
            {days.map((day, index) => (
              <Day
                key={day}
                day={day}
                today={today}
                now={now}
                card={knownCards[day]}
                isOpened={openedDays.includes(day)}
                isFinale={index === days.length - 1}
                onOpen={openToday}
              />
            ))}
          </ol>
        </div>

        <LootPool season={season} openedDays={openedDays} />
      </div>
    </div>,
    document.body
  );
}

/** The gift button in the navbar and the Christmas calendar it opens. Hidden outside the season. */
export default function HolidayCalendar() {
  const isClient = useIsClient();
  const { user } = useAuthUser();
  const state = usePackState();
  const userId = user?.id || "";
  const cards = useCalendarCards(userId);
  const [isOpen, setIsOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    window.addEventListener(CALENDAR_OPEN_EVENT, open);
    window.addEventListener(CALENDAR_CLOSE_EVENT, close);
    return () => {
      window.removeEventListener(CALENDAR_OPEN_EVENT, open);
      window.removeEventListener(CALENDAR_CLOSE_EVENT, close);
    };
  }, [open, close]);

  // The dot for the next card lights up at midnight, also on a page that stays open.
  useEffect(() => {
    const untilNextDay = new Date(getPackPeriod(now).endsAt).getTime() - Date.now();
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, untilNextDay) + 500);
    return () => clearTimeout(timer);
  }, [now]);

  // Ahead of time, so the prizes are already there when the calendar opens.
  const season = getCalendarSeason(now);
  const isLoaded = state?.userId === userId;
  const isOn = Boolean(season && isLoaded && state.enabled);
  const openedDays = isOn && userId ? season.days.filter((day) => state.openedDays.includes(day)).join() : "";
  useEffect(() => {
    if (openedDays) loadMissingCards(userId, state, openedDays.split(","));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, openedDays, isOpen]);
  const hasCards = Boolean(openedDays || season?.days.some((day) => cards[day]));
  useEffect(() => {
    if (!hasCards) return;
    const prizes = PACK_PRIZES.map(({ id }) => `/images/packs/${id}.webp`);
    [GIFT_IMAGE, ...prizes].forEach((src) => preload(src, { as: "image", fetchPriority: "high" }));
  }, [hasCards]);

  const icon = <img className={styles.icon} src={GIFT_ICON} width={30} height={30} alt="" />;
  // In the page from the server; FirstPaintScript decides whether it is visible.
  if (!isClient) {
    return (
      <li className={styles.first} aria-hidden="true">
        <span className={styles.trigger}>{icon}</span>
      </li>
    );
  }

  if (!season || (isLoaded ? !state.enabled : werePacksOff())) return null;

  const isWaiting = isLoaded && !state.openedDays.includes(season.today);
  // Until the server answers, the cards known on this device are enough to show the calendar.
  const knownDays = Object.keys(cards);
  const shownState = isLoaded ? state : knownDays.length ? { openedDays: knownDays, period: getPackPeriod(now), pack: null } : null;

  return (
    // Clicked before anything is known, the calendar opens as soon as the packs are loaded.
    <li>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-label={isWaiting ? "Holiday calendar, today's card is waiting" : "Holiday calendar"}
        onPointerEnter={() => preload(GIFT_IMAGE, { as: "image" })}
        onClick={open}
      >
        {icon}
        {isWaiting ? <i className={styles.dot} /> : null}
      </button>
      {isOpen && shownState ? <CalendarDialog state={shownState} cards={cards} isGuest={!user} onClose={close} /> : null}
    </li>
  );
}
