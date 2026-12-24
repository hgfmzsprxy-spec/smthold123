"use client";

import { ArrowRight, ArrowUpRight, Check, Copy, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { lockBodyScroll } from "../../lib/body-scroll-lock";
import { keepFocusInside } from "../../lib/keep-focus";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { rememberGifts } from "../../lib/pack-discount";
import { CALENDAR_CLOSE_EVENT, CALENDAR_OPENED_EVENT, PACK_OPEN_EVENT } from "../../lib/pack-events";
import { playReveal, playTear } from "../../lib/pack-sounds";
import { createSeed } from "../../lib/pack-proof";
import { markPackReturn, PACK_PICK_KEY, PACK_PICK_MS } from "../../lib/pack-return";
import { publishOpenedPack, publishPackState, requestPacks } from "../../lib/pack-state";
import { formatGiftEnd, getPackPeriod, PACK_COUNT } from "../../lib/packs-config";
import { readStoredAuthUser } from "../../lib/auth-session";
import { supabase } from "../../lib/supabase";
import { useAuthUser } from "../../lib/use-auth-user";
import PackCard from "./PackCard";
import styles from "./PackDrop.module.css";
import LootChance from "./LootChance";

const APPEAR_MS = 5000;
const CHARGE_MS = 1250;
const TEAR_MS = 620;
const SEEN_KEY = "pack-drop-seen";
const HASH_KEY = "pack-drop-seed-hash";
const RARITIES = ["common", "rare", "epic", "legendary"];
// Someone paying or logging in should not be interrupted, and the account page has its own pack button.
const QUIET_PATHS = /^\/(cart|login|account)(\/|$)/;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The tear line of the pack image, as a jagged edge shared by the strip and the pocket.
const TEAR_EDGE = Array.from({ length: 29 }, (_, i) => `${((i / 28) * 100).toFixed(2)}% ${(12.2 + (i % 2 ? 0.28 : -0.28)).toFixed(2)}%`);
const STRIP_CLIP = `polygon(0% 0%, 100% 0%, ${[...TEAR_EDGE].reverse().join(", ")})`;
const POCKET_CLIP = `polygon(${TEAR_EDGE.join(", ")}, 100% 100%, 0% 100%)`;

function readStorage(kind, key) {
  try {
    return window[kind].getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(kind, key, value) {
  try {
    if (value === null) window[kind].removeItem(key);
    else window[kind].setItem(key, value);
  } catch {
    // Without storage the packs simply show up again on the next visit.
  }
}

/** Keeps the hash shown before the draw on this device, so the revealed seed can be checked against it later. */
function rememberSeedHash({ pack, seedHash }, userId) {
  if (seedHash && !pack) writeStorage("localStorage", HASH_KEY, `${userId}:${getPackPeriod().id}:${seedHash}`);
}

function readSeenHash(pack, userId) {
  const start = `${userId}:${pack?.proof?.day}:`;
  const saved = readStorage("localStorage", HASH_KEY) || "";
  return saved.startsWith(start) ? saved.slice(start.length) : "";
}

/** The pack picked just before going to Discord to log in: `{ index }`, or null. */
function readSavedPick() {
  const saved = JSON.parse(readStorage("sessionStorage", PACK_PICK_KEY) || "null");
  return saved && Date.now() - saved.at < PACK_PICK_MS ? saved : null;
}

function forgetPick() {
  writeStorage("sessionStorage", PACK_PICK_KEY, null);
  markPackReturn(false);
}

export function formatTimeLeft(until, now) {
  const minutes = Math.max(0, Math.ceil((new Date(until).getTime() - now) / 60000));
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function isAnotherDialogOpen() {
  return document.body.classList.contains("menu-open") || Boolean(document.querySelector('[aria-modal="true"], dialog[open]'));
}

export default function PackDrop() {
  const { user, ready } = useAuthUser();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState("pick"); // pick → charge → tear → card
  const [selected, setSelected] = useState(null);
  const [pack, setPack] = useState(null);
  const [drop, setDrop] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isLootOpen, setIsLootOpen] = useState(false);
  const [clientSeed, setClientSeed] = useState(() => createSeed(8));
  const [now, setNow] = useState(() => Date.now());
  const overlayRef = useRef(null);
  const busyRef = useRef(false);
  const timerRef = useRef(null);

  const userId = user?.id || "";
  const seenMark = `${getPackPeriod(now).id}:${userId ? "user" : "guest"}`;

  const openPack = useCallback(async (index) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setSelected(index);
    setError("");
    setIsLootOpen(false);
    setPhase("charge");
    // The clicked pack gets disabled and would drop the focus, and Escape with it.
    overlayRef.current?.focus({ preventScroll: true });

    try {
      const [result] = await Promise.all([requestPacks("POST", "", { clientSeed, pack: index + 1 }), wait(CHARGE_MS)]);
      rememberGifts(userId, [result.pack]);
      setPack(result.pack);
      publishOpenedPack(result.pack);
      playTear();
      setPhase("tear");
      await wait(TEAR_MS);
      playReveal(RARITIES.indexOf(result.pack.rarity));
      setPhase("card");
    } catch (failure) {
      setError(failure.message);
      setPhase("pick");
    } finally {
      busyRef.current = false;
    }
  }, [clientSeed, userId]);

  // Back from Discord: the packs are there at once, while the login is still being finished.
  useEffect(() => {
    const pick = readSavedPick();
    const isBack = new URLSearchParams(window.location.search).has("code") || readStoredAuthUser();
    if (!pick || !isBack || window.location.pathname !== "/") return;
    setDrop({ period: getPackPeriod(), openedDays: [], seedHash: null });
    setPhase("pick");
    setSelected(pick.index);
    setOpen(true);
  }, []);

  // Ask the server once it is known who is visiting, then show the packs after a few seconds.
  useEffect(() => {
    if (!ready) return undefined;

    let cancelled = false;
    const isReturning = Boolean(userId && readSavedPick());
    // Nobody is logged in: the login was cancelled or did not work.
    if (!userId) forgetPick();

    // Normally the server already leads there, see middleware.js.
    if (isReturning && pathname !== "/") {
      router.replace("/");
      return undefined;
    }

    (async () => {
      const state = await requestPacks("GET").catch(() => ({ enabled: false }));
      if (cancelled) return;
      publishPackState({ ...state, userId });
      rememberSeedHash(state, userId);

      if (state.enabled) rememberGifts(userId, state.pack ? [state.pack] : []);
      if (!state.enabled) return;

      if (isReturning) {
        forgetPick();
        setDrop(state);
        // Already opened today, maybe on another device. A pack that is being opened right now stays as it is.
        if (state.pack && !busyRef.current) {
          setPack(state.pack);
          setPhase("card");
        }
        return;
      }

      const wasClosed = !state.test && readStorage("localStorage", SEEN_KEY) === seenMark;
      if (state.pack || wasClosed || QUIET_PATHS.test(pathname)) return;

      setDrop(state);
      setPack(null);
      setPhase("pick");
      setSelected(null);

      const show = () => {
        if (isAnotherDialogOpen()) {
          timerRef.current = setTimeout(show, 1500);
          return;
        }
        setNow(Date.now());
        setOpen(true);
      };
      timerRef.current = setTimeout(show, APPEAR_MS);
    })();

    return () => {
      cancelled = true;
      clearTimeout(timerRef.current);
    };
    // `seenMark` only changes with the user or at midnight, and midnight should not restart the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, userId, pathname]);

  // The account page and the calendar open the packs, or the card that was already drawn.
  useEffect(() => {
    let isCurrent = true;

    const handleOpen = async (event) => {
      if (busyRef.current) return;
      clearTimeout(timerRef.current);
      const state = await requestPacks("GET").catch(() => null);
      if (!isCurrent || !state?.enabled) return;
      publishPackState({ ...state, userId });
      rememberSeedHash(state, userId);

      const openedPack = event.detail.pack || state.pack;
      setDrop(state);
      setPack(openedPack);
      setPhase(openedPack ? "card" : "pick");
      setSelected(null);
      setError("");
      setNow(Date.now());
      setOpen(true);
    };

    window.addEventListener(PACK_OPEN_EVENT, handleOpen);
    return () => {
      isCurrent = false;
      window.removeEventListener(PACK_OPEN_EVENT, handleOpen);
    };
  }, [userId]);

  // Whoever opened the calendar knows about today's card, so the packs do not pop up on their own anymore.
  useEffect(() => {
    const handleCalendar = () => {
      clearTimeout(timerRef.current);
      writeStorage("localStorage", SEEN_KEY, seenMark);
    };
    window.addEventListener(CALENDAR_OPENED_EVENT, handleCalendar);
    return () => window.removeEventListener(CALENDAR_OPENED_EVENT, handleCalendar);
  }, [seenMark]);

  const close = useCallback(() => {
    if (busyRef.current) return;
    writeStorage("localStorage", SEEN_KEY, seenMark);
    setIsLootOpen(false);
    setOpen(false);
  }, [seenMark]);

  useEffect(() => {
    if (!open) return undefined;

    const unlock = lockBodyScroll();
    const page = document.documentElement.dataset;
    page.packOpen = "";
    // The packs of the first paint made way for these, which look the same and do not fly in again.
    if (page.packReturn === "") page.packReturn = "done";
    const returnFocus = document.activeElement;
    overlayRef.current?.focus({ preventScroll: true });
    const clock = setInterval(() => setNow(Date.now()), 20000);

    return () => {
      clearInterval(clock);
      delete page.packOpen;
      delete page.packReturn;
      unlock();
      returnFocus?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      if (isLootOpen) setIsLootOpen(false);
      else close();
    }
    keepFocusInside(event, overlayRef.current);
  }

  function handlePick(index) {
    if (phase !== "pick") return;
    // Back from logging in there is a button to open the marked pack, so another one can still be chosen.
    const isChoosing = selected !== null && selected !== index;
    if (userId && !isChoosing) openPack(index);
    else setSelected(index);
  }

  async function handleLogin() {
    writeStorage("sessionStorage", PACK_PICK_KEY, JSON.stringify({ index: selected ?? 0, at: Date.now() }));
    markPackReturn(true);
    const { error: failure } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/login` },
    });
    if (failure) {
      forgetPick();
      setError("Discord login could not be opened. Please try again.");
    }
  }

  function leave() {
    close();
    window.dispatchEvent(new Event(CALENDAR_CLOSE_EVENT));
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(pack.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // The code stays visible, so it can still be copied by hand.
    }
  }

  const hasCard = phase === "tear" || phase === "card";
  const isSigningIn = !ready && !userId;
  const newPacksIn = formatTimeLeft(drop.period.endsAt, now);

  const skip = (
    <button type="button" className={styles.skip} onClick={close}>
      <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
      Skip, I’ll open it next time...
    </button>
  );

  return createPortal(
    <div
      ref={overlayRef}
      className={styles.overlay}
      data-phase={phase}
      data-rarity={hasCard ? pack.rarity : undefined}
      role="dialog"
      aria-modal="true"
      aria-label="Discount packs"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.tint} aria-hidden="true" />

      <div className={styles.stage}>
        <div className={styles.packs} data-has-pick={selected !== null || undefined}>
          {Array.from({ length: PACK_COUNT }, (_, index) => {
            const image = `/images/packs/pack-${index + 1}.webp`;
            return (
              <button
                key={index}
                type="button"
                className={styles.pack}
                style={{ "--i": index, "--image": `url(${image})` }}
                data-selected={selected === index || undefined}
                aria-label={`Open pack ${index + 1} of ${PACK_COUNT}`}
                disabled={phase !== "pick"}
                onClick={() => handlePick(index)}
              >
                <span className={styles.foil}>
                  <img className={styles.pocket} src={image} alt="" draggable={false} style={{ clipPath: POCKET_CLIP }} />
                  <img className={styles.strip} src={image} alt="" draggable={false} style={{ clipPath: STRIP_CLIP }} />
                  <span className={styles.sheen} />
                  <span className={styles.track}>
                    <svg className={styles.spark} viewBox="0 0 40 40" aria-hidden="true">
                      <path d="M20 0C20.8 14 26 19.2 40 20C26 20.8 20.8 26 20 40C19.2 26 14 20.8 0 20C14 19.2 19.2 14 20 0Z" />
                    </svg>
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {hasCard ? <PackCard pack={pack} isOut={phase === "card"} /> : null}
      </div>

      <div className={styles.caption} aria-live="polite">
        {phase === "pick" && selected !== null ? (
          <>
            <button type="button" className={styles.action} onClick={userId ? () => openPack(selected) : handleLogin} disabled={isSigningIn}>
              {isSigningIn ? "Signing you in..." : userId ? "Open to reveal!" : "Sign up to reveal!"}
            </button>
            {skip}
          </>
        ) : phase === "pick" ? (
          <>
            <h2>Pick a pack</h2>
            <p>{userId ? `Store Gift · New packs in ${newPacksIn}` : "Sign up to reveal!"}</p>
            {userId ? skip : null}
          </>
        ) : phase === "charge" ? (
          <p>Opening your pack...</p>
        ) : phase === "card" ? (
          <>
            {pack.code ? (
              <button type="button" className={styles.code} onClick={copyCode} aria-label={`Copy code ${pack.code}`}>
                <strong>{pack.code}</strong>
                <i data-copied={copied || undefined}>{copied ? <Check size={20} strokeWidth={2.6} /> : <Copy size={20} />}</i>
              </button>
            ) : null}
            {pack.license ? (
              <a className={styles.code} href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">
                <strong>Create ticket on Discord!</strong>
                <i aria-hidden="true">
                  <ArrowUpRight size={22} />
                </i>
              </a>
            ) : null}
            <p>
              {pack.test
                ? "Test mode: this prize is not real."
                : pack.license
                  ? `Give this ID in your ticket: ${pack.claimId}`
                  : `Enter the code at checkout. It works once and expires at ${formatGiftEnd(pack.expiresAt)}.`}
            </p>
            <Link className={styles.action} href="/account" onClick={leave}>
              My Gifts
              <ArrowRight size={16} strokeWidth={2.4} />
            </Link>
          </>
        ) : null}
        {error && phase === "pick" ? <p className={styles.error} role="alert">{error}</p> : null}
      </div>

      <LootChance
        openedDays={drop.openedDays || []}
        now={now}
        isOpen={isLootOpen}
        onToggle={() => setIsLootOpen(!isLootOpen)}
        isHidden={phase === "charge" || phase === "tear"}
        pack={phase === "card" ? pack : null}
        seedHash={drop.seedHash}
        seenHash={readSeenHash(pack, userId)}
        clientSeed={clientSeed}
        onClientSeed={setClientSeed}
        isSignedIn={Boolean(userId)}
        selected={selected}
      />
      <button
        type="button"
        className={styles.close}
        onClick={close}
        disabled={phase === "charge" || phase === "tear"}
        aria-label="Close"
      >
        <X size={22} />
      </button>
    </div>,
    document.body
  );
}
