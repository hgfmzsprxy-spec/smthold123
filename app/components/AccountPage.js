"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, Copy, Eye, EyeOff, KeyRound, Package, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useState, useRef } from "react";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { showHolidayCalendar, showPackDrop } from "../../lib/pack-events";
import { readMuted, saveMuted } from "../../lib/pack-sounds";
import { rememberGifts } from "../../lib/pack-discount";
import { requestPacks, usePackState } from "../../lib/pack-state";
import { formatGiftEnd, getCalendarSeason, getPackPeriod } from "../../lib/packs-config";
import { getPurchaseStatus } from "../../lib/purchase-status";
import { requestJson } from "../../lib/request-json";
import { useAuthUser, useIsClient, useSignOut } from "../../lib/use-auth-user";
import { readProfile } from "../../lib/user-profile";
import { NavGlide, useViewMotion } from "./motion";
import styles from "./AccountPage.module.css";
import { formatTimeLeft } from "./PackDrop";
import PurchaseDetails, { formatGateway, formatItem, formatMoney, ItemName } from "./PurchaseDetails";
import { PageChrome } from "./Site";
import UserAvatar from "./UserAvatar";

const DAY_MS = 24 * 60 * 60 * 1000;
const PACK_BAR_PARTS = 12;
const PURCHASE_REFRESH_MS = 30 * 1000;
const CATALOG_HREF = "/#home-products";

// `out` marks links that leave the account pages.
const MENU = [
  { items: [{ href: "/account", label: "Dashboard" }] },
  {
    title: "My products",
    items: [
      { href: "/account/keys", label: "My keys" },
      { href: "/loader", label: "Loader", out: true },
      { href: "/guide", label: "Instructions", out: true },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/account/purchases", label: "Purchases" },
      { href: "/cart", label: "Cart", out: true },
    ],
  },
  { title: "Marketplace", items: [{ href: "/resell-program", label: "Become a reseller", out: true }] },
  {
    items: [
      { href: DISCORD_INVITE_URL, label: "Support", out: true },
      { href: "/account/settings", label: "Settings" },
    ],
  },
];

// Products with a box picture in /images/boxes-thumb; the rest show an icon.
const PRODUCTS_WITH_BOX = new Set([
  "fortnite-private",
  "rob-run",
  "call-of-duty",
  "apex-legends",
  "arc-raiders",
  "permanent-spoofer",
  "temporary-spoofer",
  "kbm-aim-assist",
]);

const KEY_MODES = {
  active: { label: "Active", tone: "good" },
  frozen: { label: "Frozen", tone: "wait" },
  pending: { label: "Not activated", tone: "wait" },
  banned: { label: "Banned", tone: "bad" },
};

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const AccountContext = createContext(null);

/** Did the key run out since it was loaded? Keys that expired before are not sent at all. */
function hasRunOut({ mode, remainingMs }, now, loadedAt) {
  return mode === "active" && remainingMs !== null && remainingMs <= now - loadedAt;
}

function formatRemaining(license, now, loadedAt) {
  if (license.mode === "pending") return "Time starts at the first launch";
  if (license.mode === "banned") return "Not available";
  if (license.remainingMs === null) return "Lifetime";

  const isRunning = license.mode === "active";
  const minutes = Math.max(0, Math.floor((license.remainingMs - (isRunning ? now - loadedAt : 0)) / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  return days > 0 ? `${days}d ${hours}h left` : `${hours}h ${minutes % 60}m left`;
}

/** Everything is `undefined` while loading and `null` when that failed. `packs` comes from the pack screen, `null` when off. */
function useAccountData(userId) {
  const [keys, setKeys] = useState();
  const [purchases, setPurchases] = useState();
  const packState = usePackState();
  const [now, setNow] = useState(() => Date.now());

  const loadKeys = useCallback(
    () =>
      requestJson("/api/account")
        .then((body) => setKeys({ items: body.keys, loadedAt: Date.now() }))
        .catch(() => setKeys(null)),
    []
  );
  const loadPurchases = useCallback(
    () =>
      requestJson("/api/account/purchases")
        .then(setPurchases)
        // A failed refresh keeps the orders that are already on the page.
        .catch(() => setPurchases((current) => current || null)),
    []
  );

  const removePurchase = useCallback(async (orderId) => {
    await requestJson(`/api/account/purchases/${orderId}`, { method: "DELETE" });
    setPurchases((current) => current && { ...current, purchases: current.purchases.filter(({ id }) => id !== orderId) });
  }, []);

  useEffect(() => {
    loadKeys();
    loadPurchases();
  }, [userId, loadKeys, loadPurchases]);

  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(clock);
  }, []);

  // A payment can be confirmed at any moment, so open orders are checked again while the page is visible.
  const hasOpenOrder = Boolean(purchases?.purchases.some((order) => getPurchaseStatus(order.status).isLive));
  useEffect(() => {
    if (!hasOpenOrder) return undefined;
    const refresh = () => document.visibilityState === "visible" && loadPurchases();
    const timer = setInterval(refresh, PURCHASE_REFRESH_MS);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [hasOpenOrder, loadPurchases]);

  const packs = packState?.userId === userId ? (packState.enabled ? packState : null) : undefined;
  const [gifts, setGifts] = useState();
  const hasPacks = Boolean(packs);
  const todaysCode = packs?.pack?.code;

  // Asked again when today's pack is opened. If that fails, today's card is all there is to show.
  useEffect(() => {
    if (!hasPacks) return undefined;
    let isCurrent = true;
    requestPacks("GET", "/gifts")
      .then((body) => {
        if (!isCurrent) return;
        rememberGifts(userId, body.gifts);
        setGifts(body.gifts);
      })
      .catch(() => isCurrent && setGifts(null));
    return () => {
      isCurrent = false;
    };
  }, [userId, hasPacks, todaysCode]);

  const validKeys = keys && { ...keys, items: keys.items.filter((license) => !hasRunOut(license, now, keys.loadedAt)) };
  return { keys: validKeys, purchases, packs, gifts, now, loadKeys, loadPurchases, removePurchase };
}

/** A grey shape in the place of something that is still loading. */
function Bone({ width, className = "" }) {
  return <span className={`skeleton-block ${styles.bone} ${className}`} style={width ? { width } : undefined} aria-hidden="true" />;
}

function Sidebar({ profile, keyCount }) {
  const pathname = usePathname();
  const signOut = useSignOut();

  return (
    <aside className={styles.sidebar}>
      <Link className={styles.person} href="/account/settings">
        {profile ? <UserAvatar profile={profile} className={styles.avatar} /> : <span className={`${styles.avatar} ${styles.firstAvatar}`} />}
        <span>
          <strong>{profile ? profile.name : <Bone width="70%" />}</strong>
          <small>{profile ? `@${profile.handle}` : <Bone width="50%" />}</small>
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </Link>

      <Link className={styles.balance} href="/account/keys">
        <span>
          <KeyRound size={15} aria-hidden="true" />
          <strong>{keyCount ?? <Bone width="0.9em" />}</strong>
          <span className={styles.hidden}>keys</span>
        </span>
        Redeem key
      </Link>

      <nav aria-label="Account">
        {MENU.map((group, index) => (
          <div key={index} className={styles.group}>
            {group.title ? <h2>{group.title}</h2> : null}
            {group.items.map((item) => {
              const isExternal = item.href.startsWith("http");
              return (
                <Link
                  key={item.href}
                  className={styles.item}
                  href={item.href}
                  aria-current={isCurrentPage(item.href, pathname) ? "page" : undefined}
                  {...(isExternal ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {item.label}
                  {item.out ? <ChevronRight size={15} aria-hidden="true" /> : null}
                </Link>
              );
            })}
          </div>
        ))}
        <button type="button" className={`${styles.item} ${styles.signOut}`} onClick={signOut}>
          Sign out
        </button>
        <NavGlide
          items={`.${styles.item}`}
          active={`.${styles.item}[aria-current]`}
          current={pathname}
          memory="account"
          activeClass={styles.marker}
          hoverClass={styles.hover}
        />
      </nav>
    </aside>
  );
}

const PAGE_ORDER = MENU.flatMap((group) => group.items.map((item) => item.href));

function SignedInShell({ user, children }) {
  const data = useAccountData(user.id);
  const profile = useMemo(() => readProfile(user), [user]);
  const value = { ...data, profile };
  const pathname = usePathname();
  const contentRef = useRef(null);
  useViewMotion(contentRef, pathname, { order: PAGE_ORDER, ready: data.purchases !== undefined && data.keys !== undefined });

  return (
    <AccountContext.Provider value={value}>
      <div className={styles.layout}>
        <Sidebar profile={profile} keyCount={data.keys === null ? "–" : data.keys?.items.length} />
        <div className={styles.content} ref={contentRef}>
          {children}
        </div>
      </div>
    </AccountContext.Provider>
  );
}

/** The same page before anything about the account is known: menu and titles are there, the rest is still loading. */
const LOADING_ACCOUNT = { isLoading: true, profile: null };

function LoadingShell({ children }) {
  return (
    <AccountContext.Provider value={LOADING_ACCOUNT}>
      <div className={styles.layout} aria-busy="true">
        <Sidebar profile={null} />
        <div className={styles.content}>{children}</div>
      </div>
    </AccountContext.Provider>
  );
}

function GuestCard() {
  return (
    <div className={styles.guest}>
      <h1>Log in to see your account</h1>
      <p>Your keys, purchases and discounts are linked to your Discord account.</p>
      <Link className="button button-secondary" href="/login">
        Log in
        <ArrowRight size={16} strokeWidth={2.4} />
      </Link>
    </div>
  );
}

/** Navbar, side menu and data shared by every account page. */
export function AccountShell({ children }) {
  const { user } = useAuthUser();
  const isClient = useIsClient();

  return (
    <PageChrome active="account">
      <main className={styles.page}>
        <div className="container">
          {!isClient ? (
            // The server does not know who is looking; FirstPaintScript decides which of the two is visible.
            <>
              <div className={styles.firstUser}>
                <LoadingShell>{children}</LoadingShell>
              </div>
              <div className={styles.firstGuest}>
                <GuestCard />
              </div>
            </>
          ) : user ? (
            <SignedInShell user={user}>{children}</SignedInShell>
          ) : (
            <GuestCard />
          )}
        </div>
      </main>
    </PageChrome>
  );
}

/** An order page still belongs to Purchases in the menu. */
function isCurrentPage(href, pathname) {
  return pathname === href || (href !== "/account" && pathname.startsWith(`${href}/`));
}

function Panel({ title, action, children }) {
  return (
    <section className={styles.panel}>
      <header>
        <h2>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

/** As many rows as the short lists have, in the shape of the real ones. */
function LoadingRows() {
  return (
    <ul className={styles.rows} role="status" aria-label="Loading">
      {[58, 46, 52].map((width) => (
        <li key={width} className={styles.row}>
          <Bone className={styles.thumb} />
          <span className={styles.rowText}>
            <strong>
              <Bone width={`${width}%`} />
            </strong>
            <small>
              <Bone width={`${width - 22}%`} />
            </small>
          </span>
          <Bone className={styles.bonePill} />
        </li>
      ))}
    </ul>
  );
}

function LoadFailed({ what, onRetry }) {
  return (
    <div className={styles.empty}>
      <p>Your {what} could not be loaded.</p>
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

/** During the Christmas calendar the tile shows opened and missed days and leads there, otherwise it shows today's pack. */
function PackTile() {
  const { packs, now } = useContext(AccountContext);
  if (packs === null) return null;
  if (!packs) {
    return (
      <div className={styles.packTile} data-loading>
        <img src="/images/packs/gift.webp" alt="" />
        <span>
          <strong>Daily pack</strong>
          <small>
            <Bone width="62%" />
          </small>
          <Bone className={styles.boneBar} />
        </span>
      </div>
    );
  }

  const season = getCalendarSeason(now);
  const { id: today, endsAt } = getPackPeriod(now);
  const isOpened = packs.openedDays.includes(today);
  const nextIn = formatTimeLeft(endsAt, now);

  // Outside the calendar the bar fills up until the next pack.
  const filled = isOpened ? Math.floor((1 - (new Date(endsAt).getTime() - now) / DAY_MS) * PACK_BAR_PARTS) : PACK_BAR_PARTS;
  let bar = Array.from({ length: PACK_BAR_PARTS }, (_, index) => (index < filled ? "opened" : "locked"));
  let text = isOpened ? `Opened · New packs in ${nextIn}` : "Ready to open";

  if (season) {
    bar = season.days.map((day) => {
      if (packs.openedDays.includes(day)) return "opened";
      if (day === today) return "today";
      return day < today ? "missed" : "locked";
    });
    text = `${bar.filter((status) => status === "opened").length} of ${bar.length} opened`;
    if (!isOpened) text += " · Ready to open";
    else if (today !== season.days[season.days.length - 1]) text += ` · Next in ${nextIn}`;
  }

  return (
    <button
      type="button"
      className={styles.packTile}
      aria-haspopup="dialog"
      onClick={() => (season ? showHolidayCalendar() : showPackDrop(packs.pack))}
    >
      <img src="/images/packs/gift.webp" alt="" />
      <span>
        <strong>Daily pack</strong>
        <small>{text}</small>
        <span className={styles.bar} aria-hidden="true">
          {bar.map((status, index) => (
            <i key={index} data-status={status} />
          ))}
        </span>
      </span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>
  );
}

/** The code of a won discount. It is only used when the customer enters it at checkout. */
function GiftCode({ code }) {
  const [isCopied, setIsCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1600);
    } catch {
      // The code stays visible, so it can still be copied by hand.
    }
  }

  return (
    <button type="button" className={styles.giftCode} onClick={copy} aria-label={isCopied ? "Copied" : `Copy code ${code}`}>
      <code>{code}</code>
      <i data-copied={isCopied || undefined} aria-hidden="true">
        {isCopied ? <Check size={16} strokeWidth={2.6} /> : <Copy size={16} />}
      </i>
    </button>
  );
}

/** A won license is handed out on Discord, so there is a ticket to open where a discount has its code. */
function GiftTicket() {
  return (
    <a className={styles.giftCode} href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">
      <span>Create ticket on Discord!</span>
      <i aria-hidden="true">
        <ArrowUpRight size={17} />
      </i>
    </a>
  );
}

function Gift({ gift }) {
  const { license } = gift;
  return (
    <li className={styles.gift} data-rarity={gift.rarity}>
      <button type="button" className={styles.giftOpen} onClick={() => showPackDrop(gift)}>
        <span className={styles.giftCard}>
          <img src={`/images/packs/${gift.prizeId}.webp`} alt="" />
        </span>
        <span>
          <strong>{license ? `${license.product} · ${license.variant}` : `${gift.percent}% off your next order`}</strong>
          <small>
            {gift.test ? "Test card, not a real prize" : `Expires on ${formatGiftEnd(gift.expiresAt)}`}
            {gift.claimId ? ` · ID ${gift.claimId}` : ""}
          </small>
        </span>
      </button>
      {gift.code ? <GiftCode code={gift.code} /> : null}
      {license ? <GiftTicket /> : null}
    </li>
  );
}

/** Every discount from a pack that can still be used, and every license that was won. */
function Gifts() {
  const { packs, gifts, now } = useContext(AccountContext);
  if (packs === null) return null;
  if (!packs || gifts === undefined) {
    return (
      <Panel title="My gifts">
        <div className={styles.gift} role="status" aria-label="Loading">
          <div className={styles.giftOpen} data-loading>
            <Bone className={styles.boneCard} />
            <span>
              <strong>
                <Bone width="38%" />
              </strong>
              <small>
                <Bone width="26%" />
              </small>
            </span>
          </div>
        </div>
      </Panel>
    );
  }

  const usable = (gifts || [packs.pack]).filter((gift) => gift && new Date(gift.expiresAt).getTime() > now);
  const discounts = usable.filter((gift) => gift.code);
  const isOpened = packs.openedDays.includes(getPackPeriod(now).id);
  return (
    <Panel title="My gifts">
      {usable.length ? (
        <ul className={styles.gifts}>
          {usable.map((gift) => (
            <Gift key={gift.day} gift={gift} />
          ))}
        </ul>
      ) : (
        <div className={styles.gift}>
          <button type="button" className={styles.giftOpen} onClick={() => showPackDrop()}>
            <span className={styles.giftCard}>
              <img src="/images/packs/ghost.svg" alt="" />
            </span>
            <span>
              <strong>No gifts yet</strong>
              <small>
                {isOpened ? `New packs in ${formatTimeLeft(getPackPeriod(now).endsAt, now)}` : "Open today's pack to get a discount"}
              </small>
            </span>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </div>
      )}
      {discounts.length ? (
        <p className={styles.hint}>
          Copy a code and enter it at checkout. Each code works once, all expire on {formatGiftEnd(discounts[0].expiresAt)}.
        </p>
      ) : null}
      {usable.some((gift) => gift.claimId) ? (
        <p className={styles.hint}>To get your license, create a ticket on Discord and give the ID of your gift.</p>
      ) : null}
    </Panel>
  );
}

/** Small square with the product box. */
function BoxThumb({ slug, icon: Icon }) {
  return (
    <span className={styles.thumb}>
      {PRODUCTS_WITH_BOX.has(slug) ? (
        <img src={`/images/boxes-thumb/${slug}.webp`} alt="" loading="lazy" />
      ) : (
        <Icon size={18} aria-hidden="true" />
      )}
    </span>
  );
}

function KeyRow({ license, isDetailed }) {
  const { keys, now } = useContext(AccountContext);
  const [isShown, setIsShown] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const mode = KEY_MODES[license.mode] || KEY_MODES.pending;

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(license.key);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1600);
    } catch {
      setIsShown(true); // The key can still be copied by hand.
    }
  }

  return (
    <li className={styles.row}>
      <BoxThumb slug={license.slug} icon={KeyRound} />
      <span className={styles.rowText}>
        <strong>{license.product}</strong>
        <small>{formatRemaining(license, now, keys.loadedAt)}</small>
      </span>
      {isDetailed ? (
        <span className={styles.keyBox}>
          <code data-hidden={!isShown || undefined} aria-hidden={!isShown}>
            {license.key}
          </code>
          <button type="button" onClick={() => setIsShown(!isShown)} aria-label={isShown ? "Hide key" : "Show key"}>
            {isShown ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
          <button type="button" onClick={copyKey} aria-label={isCopied ? "Copied" : "Copy key"}>
            {isCopied ? <Check size={15} strokeWidth={2.6} /> : <Copy size={15} />}
          </button>
        </span>
      ) : null}
      <span className={styles.status} data-tone={mode.tone}>
        {mode.label}
      </span>
    </li>
  );
}

function KeyList({ limit }) {
  const { keys, loadKeys } = useContext(AccountContext);
  if (keys === undefined) return <LoadingRows />;
  if (keys === null) return <LoadFailed what="keys" onRetry={loadKeys} />;
  if (!keys.items.length) {
    // The short list of the dashboard looks like the empty purchases next to it.
    if (limit) return <p className={styles.note}>No keys yet.</p>;
    return (
      <div className={styles.empty}>
        <p>No keys yet.</p>
        <Link href={CATALOG_HREF}>Open catalog</Link>
      </div>
    );
  }
  return (
    <ul className={styles.rows}>
      {keys.items.slice(0, limit).map((license) => (
        <KeyRow key={license.id} license={license} isDetailed={!limit} />
      ))}
    </ul>
  );
}

/** Taking one expired order off the list; `onRemoved` runs once it is gone. */
function useRemoval(orderId, onRemoved) {
  const { removePurchase } = useContext(AccountContext);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setIsBusy(true);
    setError("");
    try {
      await removePurchase(orderId);
      onRemoved?.();
    } catch (failure) {
      setError(failure.message);
      setIsBusy(false);
    }
  }

  return { remove, isBusy, error };
}

function PurchaseRow({ order, isShort }) {
  const { remove, isBusy, error } = useRemoval(order.id);
  const status = getPurchaseStatus(order.status);
  const name = order.items.map(formatItem).join(", ") || "Order";

  return (
    <li className={styles.order} data-removable={status.canRemove || undefined}>
      <Link href={`/account/purchases/${order.id}`}>
        <BoxThumb slug={order.items[0]?.slug} icon={Package} />
        <span className={styles.rowText}>
          <strong>
            {order.items.length
              ? order.items.map((item, index) => (
                  <Fragment key={index}>
                    {index ? ", " : null}
                    <ItemName item={item} />
                  </Fragment>
                ))
              : name}
          </strong>
          {error ? (
            <small role="alert">{error}</small>
          ) : (
            <small className={styles.facts}>
              <span>{DATE_FORMAT.format(new Date(order.date))}</span>
              {!isShort && order.gateway ? <span>{formatGateway(order.gateway)}</span> : null}
            </small>
          )}
        </span>
        <span className={styles.amount}>{formatMoney(order.amount, order.currency)}</span>
        <span className={styles.status} data-tone={status.tone}>
          {status.label}
        </span>
        {isShort ? null : <span className={`${styles.status} ${styles.orderId}`}>#{order.id.slice(0, 8)}</span>}
        {status.canRemove ? null : <ChevronRight size={16} aria-hidden="true" />}
      </Link>
      {status.canRemove ? (
        <button type="button" onClick={remove} disabled={isBusy} title="Remove" aria-label={`Remove expired order: ${name}`}>
          <Trash2 size={15} />
        </button>
      ) : null}
    </li>
  );
}

/** Every row leads to the page of its order. With `limit` it is the short list of the dashboard. */
function PurchaseList({ limit }) {
  const { purchases, loadPurchases } = useContext(AccountContext);
  if (purchases === undefined) return <LoadingRows />;
  if (purchases === null) return <LoadFailed what="purchases" onRetry={loadPurchases} />;
  if (!purchases.available) {
    return (
      <p className={styles.note}>
        {process.env.NODE_ENV === "development"
          ? "Komerza is not connected: add KOMERZA_API_KEY to .env.local and restart the site."
          : "Order details are in the email sent after your purchase."}
      </p>
    );
  }
  if (!purchases.purchases.length) return <p className={styles.note}>No purchases yet.</p>;

  return (
    <ul className={styles.rows}>
      {purchases.purchases.slice(0, limit).map((order) => (
        <PurchaseRow key={order.id} order={order} isShort={Boolean(limit)} />
      ))}
    </ul>
  );
}

export function AccountDashboard() {
  const { profile, keys } = useContext(AccountContext);
  const active = keys?.items.filter((license) => license.mode === "active").length;
  const unknown = keys === null ? "–" : <Bone width="0.9em" />;

  return (
    <>
      <section className={styles.hero}>
        <div>
          <h1>Welcome back, {profile ? profile.name : <Bone width="5em" />}</h1>
          <p>
            <strong>{keys?.items.length ?? unknown}</strong> keys
            <i aria-hidden="true">·</i>
            <strong>{active ?? unknown}</strong> active
          </p>
          <PackTile />
        </div>
        <img className={styles.winter} src="/images/account/winter.webp" alt="" />
      </section>

      <Gifts />

      <div className={styles.columns}>
        <Panel title="Recent keys" action={<Link href="/account/keys">View all</Link>}>
          <KeyList limit={3} />
        </Panel>
        <Panel title="Recent purchases" action={<Link href="/account/purchases">All purchases</Link>}>
          <PurchaseList limit={3} />
        </Panel>
      </div>
    </>
  );
}

function RedeemForm() {
  const { loadKeys } = useContext(AccountContext);
  const [value, setValue] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsBusy(true);
    setNotice(null);
    try {
      const result = await requestJson("/api/loader-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "redeem", licenseKey: value.trim() }),
      });
      setNotice({ tone: "good", text: result.message });
      setValue("");
      await loadKeys();
    } catch (failure) {
      setNotice({ tone: "bad", text: failure.message });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <form className={styles.redeem} onSubmit={handleSubmit}>
      <label htmlFor="account-redeem-key">License key</label>
      <div>
        <input
          id="account-redeem-key"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Paste your key"
          autoComplete="off"
          spellCheck={false}
          maxLength={128}
        />
        <button type="submit" className="button button-secondary" disabled={isBusy || !value.trim()}>
          {isBusy ? "Redeeming..." : "Redeem"}
        </button>
      </div>
      <p role="status" data-tone={notice?.tone}>
        {notice?.text || "The key will be linked to your Discord account."}
      </p>
    </form>
  );
}

export function AccountKeys() {
  return (
    <>
      <h1 className={styles.title}>My keys</h1>
      <Panel title="Redeem a key">
        <RedeemForm />
      </Panel>
      <Panel title="Your keys" action={<Link href="/loader">Open loader</Link>}>
        <KeyList />
      </Panel>
    </>
  );
}

export function AccountPurchases() {
  const { profile } = useContext(AccountContext);
  return (
    <>
      <h1 className={styles.title}>Purchases</h1>
      <Panel title="All purchases" action={<Link href={CATALOG_HREF}>Open catalog</Link>}>
        <PurchaseList />
      </Panel>
      {profile?.email ? (
        <p className={styles.hint}>
          Orders placed with {profile.email} appear here. Used another email? The order details were sent to that address.
        </p>
      ) : null}
    </>
  );
}

/** One order on its own page. The list already knows most of it, the delivered product comes with the details. */
export function AccountPurchase({ orderId }) {
  const { isLoading, purchases } = useContext(AccountContext);
  const router = useRouter();
  const removal = useRemoval(orderId, () => router.push("/account/purchases"));
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const listed = purchases?.purchases.find((order) => order.id === orderId);
  const order = listed || details;
  const status = order ? getPurchaseStatus(order.status) : null;
  const retry = () => setAttempt(attempt + 1);

  // Asked again when the status in the list changes, so a new key shows up on the open page.
  useEffect(() => {
    if (isLoading) return undefined;
    let isCurrent = true;
    setError("");
    requestJson(`/api/account/purchases/${orderId}`)
      .then((body) => isCurrent && setDetails(body.purchase))
      .catch((failure) => isCurrent && setError(failure.message));
    return () => {
      isCurrent = false;
    };
  }, [isLoading, orderId, listed?.status, attempt]);

  let content = <LoadingRows />;
  if (order) content = <PurchaseDetails order={order} details={details} error={error} onRetry={retry} removal={removal} />;
  else if (error) {
    content = (
      <div className={styles.empty}>
        <p role="alert">{error}</p>
        <button type="button" onClick={retry}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <>
      <header className={styles.orderHead}>
        <Link href="/account/purchases" aria-label="Back to purchases">
          <ArrowLeft size={16} strokeWidth={2.4} aria-hidden="true" />
          Back
        </Link>
        <h1 className={styles.title}>Order #{orderId.slice(0, 8)}</h1>
        {status ? (
          <span className={styles.status} data-tone={status.tone}>
            {status.label}
          </span>
        ) : null}
      </header>
      <section className={styles.panel}>{content}</section>
    </>
  );
}

export function AccountSettings() {
  const { isLoading, profile } = useContext(AccountContext);
  const [isSoundOn, setIsSoundOn] = useState(() => isLoading || !readMuted());

  function toggleSound() {
    saveMuted(isSoundOn);
    setIsSoundOn(!isSoundOn);
  }

  const details = [
    ["Discord name", profile?.name],
    ["Username", `@${profile?.handle}`],
    ["Discord ID", profile?.discordId],
    ["Email", profile?.email],
    ["Member since", profile?.since ? DATE_FORMAT.format(new Date(profile.since)) : ""],
  ].filter(([, value]) => isLoading || value);

  return (
    <>
      <h1 className={styles.title}>Settings</h1>
      <Panel title="Profile">
        <dl className={styles.details}>
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{isLoading ? <Bone width="9em" /> : value}</dd>
            </div>
          ))}
        </dl>
        <p className={styles.hint}>Your name, picture and email come from Discord. Change them there and log in again.</p>
      </Panel>
      <Panel title="Preferences">
        <label className={styles.switch}>
          <span>
            <strong>Pack sounds</strong>
            <small>Play a sound when you open a daily pack</small>
          </span>
          <input type="checkbox" role="switch" checked={isSoundOn} onChange={toggleSound} />
        </label>
      </Panel>
    </>
  );
}
