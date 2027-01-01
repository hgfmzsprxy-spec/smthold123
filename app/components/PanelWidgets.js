"use client";

import {
  ArrowDown,
  ArrowUp,
  Ban,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  DollarSign,
  Sparkles,
  KeyRound,
  Layers3,
  LogOut,
  Menu,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { formatDisplayDateTime } from "../../lib/loader-redeem";
import { NavGlide } from "./motion";
import styles from "./PanelTheme.module.css";

const SERIES = ["#919dda", "#8bb4dd"];
const PURCHASE_TYPES = new Set(["license_purchase", "store_purchase"]);
// Every chart and every change figure covers this many days, today included.
const DAYS_SHOWN = 30;
// The bootstrap endpoints return at most this many transactions.
const TRANSACTIONS_LIMIT = 500;
const TONES = { brand: "#a5b8e8", violet: "#7f56f9", blue: "#36bffa", green: "#00c950", orange: "#ff8904", red: "#fb2c36" };

function money(value) {
  return `$${(Number(value) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Whole dollars from $1,000 up, so the value and its change pill fit on one line. */
function shortMoney(value) {
  return Math.abs(Number(value) || 0) >= 1000 ? `$${Math.round(value).toLocaleString("en-US")}` : money(value);
}

export function compact(value) {
  const amount = Number(value) || 0;
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: amount >= 1000 ? 1 : 0 }).format(amount);
}

export function count(value) {
  return (Number(value) || 0).toLocaleString("en-US");
}

/** Local midnight `offset` days before today. */
export function dayStart(offset) {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function lastDays() {
  return Array.from({ length: DAYS_SHOWN }, (_, index) => {
    const date = dayStart(DAYS_SHOWN - 1 - index);
    return {
      key: dayKey(date),
      label: date.toLocaleString("en-US", { month: "short", day: "numeric" }),
      title: date.toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      // One axis label a week, counted back from today.
      tick: (DAYS_SHOWN - 1 - index) % 7 === 0,
      end: dayStart(DAYS_SHOWN - 2 - index).getTime(),
    };
  });
}

export function sumByDay(entries, days, getDate, getValue = () => 1) {
  const totals = new Map(days.map((day) => [day.key, 0]));
  (entries || []).forEach((entry) => {
    const raw = getDate(entry);
    if (!raw) return;
    const key = dayKey(new Date(raw));
    if (totals.has(key)) totals.set(key, totals.get(key) + (Number(getValue(entry)) || 0));
  });
  return days.map((day) => Math.round(totals.get(day.key) * 100) / 100);
}

function purchaseValue(entry) {
  return PURCHASE_TYPES.has(entry?.type) ? Math.abs(Number(entry.amount) || 0) : 0;
}

function depositValue(entry) {
  return entry?.type === "balance_add" ? Math.abs(Number(entry.amount) || 0) : 0;
}

/**
 * Sum of the last 30 days and its change against the 30 days before.
 * `percent` is null when there is nothing to compare with: no earlier activity, or `since` (the oldest loaded
 * record of a capped list) is too recent to cover the earlier window.
 */
export function last30Days(entries, getDate, getValue = () => 1, since = 0) {
  const now = Date.now();
  const currentStart = dayStart(DAYS_SHOWN - 1).getTime();
  const previousStart = dayStart(2 * DAYS_SHOWN - 1).getTime();
  let current = 0;
  let previous = 0;
  (entries || []).forEach((entry) => {
    const raw = getDate(entry);
    const time = raw ? new Date(raw).getTime() : NaN;
    if (!(time <= now)) return;
    if (time >= currentStart) current += Number(getValue(entry)) || 0;
    else if (time >= previousStart) previous += Number(getValue(entry)) || 0;
  });
  const comparable = previous > 0 && since <= previousStart;
  return { current, percent: comparable ? ((current - previous) / previous) * 100 : null };
}

const createdAt = (entry) => entry?.created_at;
const activatedAt = (entry) => entry?.activated_at;
const expiresAt = (entry) => entry?.expires_at;

/** Date of the oldest transaction when the list was cut at the limit, otherwise 0. */
function transactionsSince(transactions) {
  if (transactions.length < TRANSACTIONS_LIMIT) return 0;
  return Math.min(...transactions.map((entry) => new Date(entry.created_at).getTime()).filter(Number.isFinite));
}

function niceMax(value) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value / 4));
  const nice = [1, 2, 2.5, 5, 10].find((factor) => factor * step * 4 >= value) || 10;
  return nice * step * 4;
}

/* ---------- Shell ---------- */

export function useSidebarCollapsed(storageKey) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(storageKey) === "1");
    } catch {
      // ignore
    }
  }, [storageKey]);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem(storageKey, next ? "1" : "0");
    } catch {
      // ignore
    }
  }

  return [collapsed, toggle];
}

export function SidebarToggle({ collapsed, onToggle }) {
  return (
    <button
      type="button"
      className={`${styles.topbarSquare} ${styles.sidebarToggle}`}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      aria-pressed={collapsed}
      onClick={onToggle}
    >
      <Menu size={20} />
    </button>
  );
}

/** First, last and the pages around the current one; null stands for the pages left out. */
function pagesShown(page, pages) {
  const near = page <= 2 ? [1, 2, 3] : page >= pages - 1 ? [pages - 2, pages - 1, pages] : [page - 1, page, page + 1];
  const list = [...new Set([1, ...near, pages])].filter((number) => number >= 1 && number <= pages).sort((a, b) => a - b);
  return list.flatMap((number, index) => {
    const gap = index ? number - list[index - 1] : 1;
    // A single page left out takes as much room as the dots, so it is shown.
    return gap === 1 ? [number] : gap === 2 ? [number - 1, number] : [null, number];
  });
}

/** Cuts `list` into pages of `size`. Back to the first page whenever `resetKey` changes, such as a new search. */
export function usePages(list, size, resetKey = "") {
  const [chosen, setChosen] = useState({ page: 1, resetKey });
  const pages = Math.max(1, Math.ceil(list.length / size));
  const page = chosen.resetKey === resetKey ? Math.min(chosen.page, pages) : 1;
  return {
    shown: list.slice((page - 1) * size, page * size),
    pager: { page, total: list.length, size, onChange: (next) => setChosen({ page: next, resetKey }) },
  };
}

/** Pages of a list. `total` and `size` say how many entries there are and fit on a page, `name` what they are. */
export function Pager({ page, total, size, name, onChange }) {
  const pages = Math.ceil(total / size);
  if (pages < 2) return null;
  const first = (page - 1) * size + 1;
  const last = Math.min(total, page * size);
  return (
    <div className={styles.pager}>
      <nav aria-label={`Pages of ${name}`}>
        <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={18} aria-hidden="true" />
          Previous
        </button>
        {pagesShown(page, pages).map((number, index) =>
          number ? (
            <button
              key={number}
              type="button"
              data-page
              aria-label={`Page ${number}`}
              aria-current={number === page ? "page" : undefined}
              onClick={() => onChange(number)}
            >
              {number}
            </button>
          ) : (
            <span key={`gap-${index}`} aria-hidden="true">
              •••
            </span>
          )
        )}
        <button type="button" disabled={page === pages} onClick={() => onChange(page + 1)}>
          Next
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <NavGlide
          items="[data-page]"
          active='[aria-current="page"]'
          current={`${page} of ${pages}`}
          memory={`pager ${name}`}
          activeClass={styles.pagerMarker}
          hoverClass={styles.pagerHover}
        />
      </nav>
      <p>
        {first === last ? count(first) : `${count(first)}–${count(last)}`} of {count(total)} {name}
      </p>
    </div>
  );
}

/** The gliding markers of the side menu. */
export function PanelGlide({ view }) {
  return (
    <NavGlide
      items={`.${styles.adminNavItem}:not(.${styles.adminNavItemDenied})`}
      active={`.${styles.adminNavItemActive}`}
      current={view}
      memory="panel"
      activeClass={styles.navMarker}
      hoverClass={styles.navHover}
    />
  );
}

export function SidebarBrand() {
  return (
    <a href="/" className={styles.sidebarBrand}>
      <img className={styles.sidebarBrandFull} src="/images/phantom-cheats-header.png" alt="phantom-cheats.com" />
      <img className={styles.sidebarBrandMark} src="/images/phantom.png" alt="phantom-cheats.com" />
    </a>
  );
}

/** The signed-in person with a menu: in the top bar, and with `inSidebar` at the bottom of the side menu, opening upwards. */
export function PanelUserMenu({ name, detail, note, avatarUrl, items = [], onSignOut, inSidebar = false }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className={`${styles.userMenu}${inSidebar ? ` ${styles.userMenuSidebar}` : ""}`} ref={wrapRef}>
      <button
        type="button"
        className={styles.userMenuTrigger}
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {avatarUrl ? (
          <img className={styles.userMenuAvatar} src={avatarUrl} alt="" />
        ) : (
          <span className={styles.userMenuAvatar} aria-hidden="true">
            {String(name || "?").trim().charAt(0).toUpperCase()}
          </span>
        )}
        <span className={styles.userMenuCopy}>
          <strong>{name}</strong>
          {detail ? <small>{detail}</small> : null}
        </span>
        <ChevronDown size={18} className={styles.userMenuChevron} aria-hidden="true" />
      </button>
      {open ? (
        <div className={styles.userMenuPanel}>
          <div className={styles.userMenuHead}>
            <strong>{name}</strong>
            {detail ? <span>{detail}</span> : null}
            {note ? <span>{note}</span> : null}
          </div>
          <div className={styles.userMenuList}>
            {items.map(({ label, icon: Icon, href, onClick }) =>
              href ? (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={styles.userMenuItem}>
                  <Icon size={20} />
                  {label}
                </a>
              ) : (
                <button
                  key={label}
                  type="button"
                  className={styles.userMenuItem}
                  onClick={() => {
                    setOpen(false);
                    onClick();
                  }}
                >
                  <Icon size={20} />
                  {label}
                </button>
              )
            )}
          </div>
          <button type="button" className={styles.userMenuItem} onClick={onSignOut}>
            <LogOut size={20} />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Name of the opened tab with the way to it: panel, group of the menu, tab. */
export function PanelHeading({ root, group, title, onHome }) {
  if (!title) return null;
  return (
    <div className={styles.pageHeading}>
      <h1>{title}</h1>
      <nav className={styles.pageCrumbs} aria-label="Breadcrumb">
        {onHome ? (
          <button type="button" onClick={onHome}>
            {root}
          </button>
        ) : (
          <span>{root}</span>
        )}
        <ChevronRight size={14} aria-hidden="true" />
        <span>{group}</span>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">{title}</span>
      </nav>
    </div>
  );
}

/* ---------- Widgets ---------- */

/** `rising` says what growth means for this figure: "good" (green) or "bad" (red). */
function trendTone(percent, rising = "good") {
  if (!percent) return "";
  return percent > 0 === (rising === "good") ? styles.trendGood : styles.trendBad;
}

function percentLabel(percent) {
  return `${percent > 0 ? "+" : ""}${percent.toFixed(1)}%`;
}

function Trend({ percent, rising }) {
  if (percent == null) return null;
  const Icon = percent < 0 ? ArrowDown : ArrowUp;
  return (
    <span className={`${styles.trend} ${trendTone(percent, rising)}`} title="Last 30 days compared with the 30 days before">
      {percent ? <Icon size={15} aria-hidden="true" /> : null}
      {percentLabel(percent)}
    </span>
  );
}

/** Label with a coloured icon, a large value and a footer line. */
export function StatCard({ label, icon: Icon, tone = "brand", value, loading = false, note, percent = null, rising }) {
  // Without a trend the figure is just the running total.
  const footer = note ?? (percent == null ? "All time" : "Last 30 Days");
  return (
    <div className={styles.statCard}>
      <div className={styles.statHead}>
        <span className={styles.statLabel}>{label}</span>
        {Icon ? <Icon size={24} strokeWidth={1.6} style={{ color: TONES[tone] }} aria-hidden="true" /> : null}
      </div>
      <strong className={styles.statValue}>{loading ? <span className={`skeleton-block ${styles.statSkeleton}`} /> : value}</strong>
      <div className={styles.statFoot}>
        {loading ? (
          <span className={`skeleton-block ${styles.statSkeleton}`} style={{ width: 64 }} />
        ) : (
          <>
            <span>{footer}</span>
            <Trend percent={percent} rising={rising} />
          </>
        )}
      </div>
    </div>
  );
}

/** `isCompact` is the lower card of the Transactions tab. */
export function StatCardsSkeleton({ labels = [], isCompact = false }) {
  return (
    <div className={styles.metrics} aria-busy="true" aria-label="Loading">
      {[0, 1, 2, 3].map((item) => isCompact ? (
        <BadgeCard key={item} label={labels[item]} value={<span className={`skeleton-block ${styles.statSkeleton}`} />} percent={null} />
      ) : (
        <StatCard key={item} label={labels[item] || <span className={`skeleton-block ${styles.statSkeleton}`} />} loading />
      ))}
    </div>
  );
}

/** Label, value and a change pill. */
function BadgeCard({ label, value, percent, rising }) {
  return (
    <div className={`${styles.statCard} ${styles.badgeCard}`}>
      <span className={styles.statLabel}>{label}</span>
      <div className={styles.badgeRow}>
        <strong className={styles.statValue}>{value}</strong>
        {percent == null ? null : (
          <span className={styles.badgeNote} title="Last 30 days compared with the 30 days before">
            <b className={`${styles.badgePill} ${trendTone(percent, rising)}`}>{percentLabel(percent)}</b>
            last month
          </span>
        )}
      </div>
    </div>
  );
}

function Sparkline({ values, days, format, color }) {
  const gradientId = useId();
  const width = 160;
  const height = 44;
  const max = Math.max(...values, 0) || 1;
  const line = smoothPath(values.map((value, index) => [(index / (values.length - 1)) * width, height - 3 - (value / max) * (height - 6)]));
  const summary = days.map((day, index) => `${day.label}: ${format(values[index])}`).join("\n");
  return (
    <svg className={styles.sparkline} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={summary}>
      <title>{summary}</title>
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.45" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${width},${height} L0,${height} Z`} style={{ fill: `url(#${gradientId})`, stroke: "none" }} />
      <path d={line} style={{ fill: "none", stroke: color }} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Grouped cards with a daily sparkline of the last 30 days. */
export function SparkCards({ cards, days }) {
  return (
    <div className={styles.sparkGroup}>
      {cards.map(({ label, icon: Icon, tone, value, percent, rising, values, format }) => (
        <div className={styles.sparkCard} key={label}>
          <div className={styles.statHead}>
            <div>
              <span className={styles.sparkLabel}>{label}</span>
              <span className={styles.sparkTrend}>
                {percent == null ? (
                  "Last 30 days"
                ) : (
                  <>
                    <Trend percent={percent} rising={rising} /> vs last month
                  </>
                )}
              </span>
            </div>
            <Icon size={24} strokeWidth={1.6} style={{ color: TONES[tone] }} aria-hidden="true" />
          </div>
          <div className={styles.sparkRow}>
            <strong className={styles.statValue}>{value}</strong>
            <Sparkline values={values} days={days} format={format} color={TONES[tone]} />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Smooth line through the points (monotone cubic, Fritsch-Carlson). It keeps its slope through a point where the
 * values keep rising or falling, and never goes above or below them, so no revenue is drawn where there was none.
 */
function smoothPath(points) {
  const last = points.length - 1;
  if (last < 1) return "";
  const slope = points.slice(1).map(([x, y], index) => (y - points[index][1]) / (x - points[index][0]));
  const tangent = points.map((_, index) => {
    if (index === 0 || index === last) return 0;
    const before = slope[index - 1];
    const after = slope[index];
    if (before * after <= 0) return 0;
    return Math.sign(before) * Math.min(2 * Math.abs(before), 2 * Math.abs(after), Math.abs(before + after) / 2);
  });
  if (last > 1) {
    tangent[0] = (3 * slope[0] - tangent[1]) / 2;
    tangent[last] = (3 * slope[last - 1] - tangent[last - 1]) / 2;
  }
  const at = (value) => value.toFixed(1);
  return points
    .map(([x, y], index) => {
      if (!index) return `M${at(x)},${at(y)}`;
      const [px, py] = points[index - 1];
      const third = (x - px) / 3;
      return `C${at(px + third)},${at(py + third * tangent[index - 1])} ${at(x - third)},${at(y - third * tangent[index])} ${at(x)},${at(y)}`;
    })
    .join(" ");
}

/**
 * `days` are the points of the time axis: { key, label, title, tick }.
 * With `labelWidth` every point gets a label as long as they fit, otherwise only those marked with `tick`.
 * `fill` takes the height left in a `taFill` card instead of the default one.
 */
export function AreaChart({ days, series, format, formatShort, smooth = false, labelWidth = 0, fill = false }) {
  const wrapRef = useRef(null);
  const gradientId = useId();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setSize({ width: Math.round(contentRect.width), height: Math.round(contentRect.height) })
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const pad = { l: 48, r: 20, t: 12, b: 32 };
  const max = niceMax(Math.max(...series.flatMap((entry) => entry.values), 0));
  const innerW = Math.max(width - pad.l - pad.r, 1);
  const innerH = height - pad.t - pad.b;
  const x = (index) => pad.l + (index / (days.length - 1)) * innerW;
  const y = (value) => pad.t + innerH - (value / max) * innerH;
  const line = (values) =>
    smooth
      ? smoothPath(values.map((v, i) => [x(i), y(v)]))
      : values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const labelStep = Math.max(1, Math.ceil(labelWidth / (innerW / (days.length - 1))));
  const hasLabel = (index) => (labelWidth ? (days.length - 1 - index) % labelStep === 0 : days[index].tick);

  function handleMove(event) {
    const left = event.currentTarget.getBoundingClientRect().left;
    const index = Math.round(((event.clientX - left - pad.l) / innerW) * (days.length - 1));
    setHover(Math.min(days.length - 1, Math.max(0, index)));
  }

  return (
    <div className={`${styles.taArea}${fill ? ` ${styles.taAreaFill}` : ""}`} ref={wrapRef} onMouseMove={handleMove} onMouseLeave={() => setHover(null)}>
      {width ? (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={series
            .map((entry) => `${entry.name}: ${days.map((day, i) => `${day.label} ${format(entry.values[i])}`).join(", ")}`)
            .join(". ")}
        >
          <defs>
            {series.map((entry, index) => (
              <linearGradient key={entry.name} id={`${gradientId}${index}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={SERIES[index]} stopOpacity="0.45" />
                <stop offset="1" stopColor={SERIES[index]} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((part) => (
            <g key={part}>
              <line x1={pad.l} x2={width - pad.r} y1={y(part * max)} y2={y(part * max)} style={{ stroke: "var(--ta-row)" }} />
              <text x={pad.l - 12} y={y(part * max) + 4} textAnchor="end">
                {formatShort(part * max)}
              </text>
            </g>
          ))}
          {days.map((day, index) =>
            hasLabel(index) ? (
              <text key={day.key} x={x(index)} y={height - 8} textAnchor="middle">
                {day.label}
              </text>
            ) : null
          )}
          {series.map((entry, index) => (
            <g key={entry.name}>
              <path
                d={`${line(entry.values)} L${x(days.length - 1)},${y(0)} L${x(0)},${y(0)} Z`}
                style={{ fill: `url(#${gradientId}${index})`, stroke: "none" }}
              />
              <path
                className={styles.taLine}
                d={line(entry.values)}
                style={{ fill: "none", stroke: SERIES[index] }}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>
          ))}
          {hover != null ? (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={y(0)} style={{ stroke: "var(--ta-border-strong)" }} strokeDasharray="4 4" />
              {series.map((entry, index) => (
                <circle
                  key={entry.name}
                  cx={x(hover)}
                  cy={y(entry.values[hover])}
                  r="5"
                  style={{ fill: SERIES[index], stroke: "var(--ta-solid)" }}
                  strokeWidth="2"
                />
              ))}
            </g>
          ) : null}
        </svg>
      ) : null}
      {hover != null ? (
        <div
          className={styles.taTooltip}
          style={{
            top: 16,
            left: x(hover),
            transform: hover > days.length / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
          }}
        >
          <strong>{days[hover].title}</strong>
          {series.map((entry, index) => (
            <span key={entry.name}>
              <i className={styles.taDot} style={{ background: SERIES[index] }} />
              {entry.name}: {format(entry.values[hover])}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function AppThumb({ src }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={styles.taListImg} aria-hidden="true">
        <Layers3 size={18} />
      </span>
    );
  }
  return <img className={styles.taListImg} src={src} alt="" onError={() => setFailed(true)} />;
}

function TopApplications({ applications, licenses, getAppImage, wide }) {
  const recent = useMemo(() => {
    const start = dayStart(DAYS_SHOWN - 1).getTime();
    return licenses.filter((license) => new Date(license.created_at || NaN).getTime() >= start);
  }, [licenses]);
  const rows = useMemo(() => {
    const byApp = new Map(applications.map((app) => [app.id, { app, total: 0 }]));
    recent.forEach((license) => {
      const row =
        byApp.get(license.application_id) ||
        [...byApp.values()].find((entry) => entry.app.app_id && entry.app.app_id === license.app_id);
      if (row) row.total += 1;
    });
    return [...byApp.values()]
      .filter((row) => row.total)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [applications, recent]);

  return (
    <section className={`${styles.taCard} ${wide ? styles.taSpan12 : styles.taSpan5}`}>
      <div className={styles.taCardHead}>
        <div>
          <h3>Top Applications</h3>
          <p>Licenses created in the last 30 days</p>
        </div>
      </div>
      {rows.length ? (
        <div className={styles.taList}>
          {rows.map(({ app, total }) => {
            const share = Math.round((total / recent.length) * 100);
            return (
              <div className={styles.taListRow} key={app.id}>
                <div className={styles.taListMain}>
                  <AppThumb src={getAppImage?.(app)} />
                  <div className={styles.taListCopy}>
                    <strong>{app.name}</strong>
                    <span>
                      {count(total)} {total === 1 ? "license" : "licenses"}
                    </span>
                  </div>
                </div>
                <div className={styles.taProgress}>
                  <i style={{ "--value": `${share}%` }} />
                  <b>{share}%</b>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.taEmpty}>No new licenses in the last 30 days.</div>
      )}
    </section>
  );
}

function RecentTransactions({ transactions, onSeeAll }) {
  return (
    <section className={`${styles.taCard} ${styles.taSpan7}`}>
      <div className={styles.taCardHead}>
        <h3>Recent Transactions</h3>
        <button type="button" className={styles.secondaryButton} onClick={onSeeAll}>
          See all
        </button>
      </div>
      {transactions.length ? (
        <div className={styles.taTableWrap}>
          <table className={styles.taTable}>
            <thead>
              <tr>
                <th>Description</th>
                <th>Type</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0, 5).map((entry) => {
                const amount = Number(entry.amount) || 0;
                return (
                  <tr key={entry.id}>
                    <td>
                      <div className={styles.taListCopy}>
                        <strong>{entry.description || entry.type_label || entry.type}</strong>
                        <span>{formatDisplayDateTime(entry.created_at)}</span>
                      </div>
                    </td>
                    <td>
                      <span className={styles.transactionTypeBadge}>{entry.type_label || entry.type}</span>
                    </td>
                    <td className={amount < 0 ? styles.transactionAmountNegative : styles.transactionAmountPositive}>
                      {amount < 0 ? "-" : "+"}
                      {money(Math.abs(amount))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles.taEmpty}>No transactions yet.</div>
      )}
    </section>
  );
}

/** Shown under the application list in both panels. */
export function ApplicationActivity({
  licenses = [],
  applications = [],
  transactions = [],
  showTransactions = true,
  getAppImage,
  onSeeTransactions,
}) {
  return (
    <div className={styles.taGrid}>
      <TopApplications applications={applications} licenses={licenses} getAppImage={getAppImage} wide={!showTransactions} />
      {showTransactions ? <RecentTransactions transactions={transactions} onSeeAll={onSeeTransactions} /> : null}
    </div>
  );
}

export function TransactionMetrics({ transactions = [] }) {
  const cards = useMemo(() => {
    const since = transactionsSince(transactions);
    const isOrder = (entry) => (PURCHASE_TYPES.has(entry?.type) ? 1 : 0);
    const total = (getValue) => transactions.reduce((sum, entry) => sum + getValue(entry), 0);
    const percent = (getValue) => last30Days(transactions, createdAt, getValue, since).percent;
    return [
      { label: "Transactions", value: count(transactions.length), percent: percent(() => 1) },
      { label: "Purchases", value: count(total(isOrder)), percent: percent(isOrder) },
      { label: "Purchase Value", value: shortMoney(total(purchaseValue)), percent: percent(purchaseValue) },
      { label: "Balance Top-ups", value: shortMoney(total(depositValue)), percent: percent(depositValue) },
    ];
  }, [transactions]);
  return (
    <div className={styles.metrics}>
      {cards.map((card) => (
        <BadgeCard key={card.label} {...card} />
      ))}
    </div>
  );
}

export function LicenseMetrics({ licenses = [], metrics }) {
  const trends = useMemo(
    () => ({
      generated: last30Days(licenses, createdAt).percent,
      activated: last30Days(licenses, activatedAt).percent,
      expired: last30Days(licenses, expiresAt).percent,
    }),
    [licenses]
  );
  const loading = metrics?.total == null;
  const bannedShare = metrics?.total ? ((Number(metrics.banned) || 0) / metrics.total) * 100 : 0;
  return (
    <div className={styles.metrics}>
      <StatCard label="Total Licenses" icon={KeyRound} tone="brand" value={count(metrics?.total)} loading={loading} percent={trends.generated} />
      <StatCard label="Active" icon={CircleCheck} tone="green" value={count(metrics?.active)} loading={loading} percent={trends.activated} />
      <StatCard label="Expired" icon={Clock3} tone="orange" value={count(metrics?.expired)} loading={loading} percent={trends.expired} rising="bad" />
      <StatCard label="Banned" icon={Ban} tone="red" value={count(metrics?.banned)} loading={loading} note={`${bannedShare.toFixed(1)}% of all licenses`} />
    </div>
  );
}

export function ResellerMetrics({ resellers = [], transactions = [], metrics, loading = false }) {
  const trends = useMemo(
    () => ({
      joined: last30Days(resellers, createdAt).percent,
      spent: last30Days(transactions, createdAt, purchaseValue, transactionsSince(transactions)).percent,
    }),
    [resellers, transactions]
  );
  return (
    <div className={styles.metrics}>
      <StatCard label="Total Resellers" icon={Users} tone="brand" value={count(metrics?.total)} loading={loading} percent={trends.joined} />
      <StatCard
        label="Active Resellers"
        icon={CircleCheck}
        tone="blue"
        value={count(metrics?.active)}
        loading={loading}
        note={`of ${count(metrics?.total)} accounts`}
      />
      <StatCard label="Total Balance" icon={Wallet} tone="orange" value={money(metrics?.totalBalance)} loading={loading} note="Across all resellers" />
      <StatCard label="Total Spent" icon={DollarSign} tone="green" value={money(metrics?.totalSpent)} loading={loading} percent={trends.spent} />
    </div>
  );
}

export function DepositPlanMetrics({ plans = [], loading = false }) {
  const amounts = plans.map((plan) => Number(plan.payAmount) || 0);
  const bonus = Math.max(0, ...plans.map((plan) => Number(plan.bonusPercent) || 0));
  return (
    <div className={styles.metrics}>
      <StatCard label="Deposit Plans" icon={Wallet} tone="brand" value={count(plans.length)} loading={loading} note="Balance top-up options" />
      <StatCard label="Smallest Plan" icon={DollarSign} tone="green" value={money(amounts.length ? Math.min(...amounts) : 0)} loading={loading} note="Lowest amount to pay" />
      <StatCard label="Largest Plan" icon={DollarSign} tone="orange" value={money(Math.max(0, ...amounts))} loading={loading} note="Highest amount to pay" />
      <StatCard label="Highest Bonus" icon={Sparkles} tone="violet" value={`${bonus}%`} loading={loading} note="Extra credit on a plan" />
    </div>
  );
}
