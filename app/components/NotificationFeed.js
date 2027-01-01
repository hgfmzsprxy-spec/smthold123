"use client";

import { CircleCheck, Megaphone, Package, RefreshCw, Tag, TriangleAlert, Wrench } from "lucide-react";
import { NOTIFICATION_BADGE_COLORS } from "../../lib/panel-notification-badges";
import styles from "./PanelTheme.module.css";

const colorOf = (id) => NOTIFICATION_BADGE_COLORS.find((color) => color.id === id).value;

// The type of a notification is the word on its first badge. The hints only fill empty fields in the composer.
export const NOTIFICATION_TYPES = [
  { id: "update", name: "Update", label: "UPDATE", color: colorOf("blue"), icon: RefreshCw, title: "A new version is out", text: "What changed, and what resellers need to do." },
  { id: "new", name: "New product", label: "NEW", color: colorOf("green"), icon: Package, title: "New application in the panel", text: "What it is, who can sell it and what it costs." },
  { id: "maintenance", name: "Maintenance", label: "MAINTENANCE", color: colorOf("amber"), icon: Wrench, title: "Maintenance tonight", text: "When it starts, how long it takes and what will not work." },
  { id: "important", name: "Important", label: "IMPORTANT", color: colorOf("orange"), icon: TriangleAlert, title: "Please read before selling today", text: "What happened, and what resellers should do now." },
  { id: "sale", name: "Sale", label: "SALE", color: colorOf("pink"), icon: Tag, title: "Weekend sale on deposits", text: "What is cheaper, by how much and until when." },
  { id: "fixed", name: "Fixed", label: "FIXED", color: colorOf("teal"), icon: CircleCheck, title: "Login works again", text: "What was broken, and whether customers need to restart." },
];

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });
const TIME = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export const badgeWord = (badge) => String(badge?.label || "").trim();

/** Icon and colour that stand for a notification with these badges. */
export function notificationLook(badges) {
  const word = badgeWord(badges[0]);
  const type = NOTIFICATION_TYPES.find((entry) => entry.label === word.toUpperCase()) || null;
  return { type, Icon: type?.icon || Megaphone, accent: (word && badges[0].color) || "#7c6fb2" };
}

function badgesOf(entry) {
  if (Array.isArray(entry.badges)) return entry.badges.filter(badgeWord);
  return entry.badge_label ? [{ label: entry.badge_label, color: entry.badge_color }] : [];
}

function timeAgo(date) {
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (!(minutes >= 1)) return "Just now";
  const [amount, unit] =
    minutes < 60
      ? [minutes, "minute"]
      : minutes < 1440
        ? [Math.floor(minutes / 60), "hour"]
        : minutes < 43200
          ? [Math.floor(minutes / 1440), "day"]
          : minutes < 525600
            ? [Math.floor(minutes / 43200), "month"]
            : [Math.floor(minutes / 525600), "year"];
  return `${amount} ${unit}${amount === 1 ? "" : "s"} ago`;
}

const dayOf = (entry) => new Date(entry.created_at).toDateString();

/**
 * Published notifications, newest first: the admin list, the reseller page and the composer preview all use it.
 * The date stands on the left, once for each day. `isNew(entry)` marks unread ones, `action(entry)` adds a button.
 */
export default function NotificationFeed({ entries, title = "", isNew, action, freshId = "", className = "", titleClass = "", textClass = "" }) {
  return (
    <section className={`${styles.news} ${className}`} aria-label={title || "Notifications"}>
      {title ? (
        <header className={styles.newsHead}>
          <h2>{title}</h2>
          <span>
            {entries.length} {entries.length === 1 ? "notification" : "notifications"}
          </span>
        </header>
      ) : null}
      {entries.map((entry, index) => {
        const badges = badgesOf(entry);
        const { type, Icon, accent } = notificationLook(badges);
        const date = new Date(entry.created_at);
        const isSameDay = index > 0 && dayOf(entries[index - 1]) === dayOf(entry);
        return (
          <article
            key={entry.id || index}
            className={`${styles.newsRow} ${entry.id && entry.id === freshId ? styles.notificationCardFresh : ""}`}
            style={{ "--accent": accent }}
            data-same-day={isSameDay || undefined}
          >
            <div className={styles.newsDate}>
              {isSameDay || Number.isNaN(date.getTime()) ? null : (
                <>
                  <strong>{date.getDate()}</strong>
                  <span>{MONTH.format(date)}</span>
                </>
              )}
              <i aria-hidden="true">
                <Icon size={17} />
              </i>
            </div>
            <div className={styles.newsBody}>
              <div className={styles.newsTags}>
                <b>{type?.name || "Announcement"}</b>
                {(type ? badges.slice(1) : badges).map((badge, place) => (
                  <span key={place} style={{ "--tag": badge.color || NOTIFICATION_BADGE_COLORS[0].value }}>
                    {badgeWord(badge)}
                  </span>
                ))}
                {isNew?.(entry) ? <em>Unread</em> : null}
              </div>
              <h3 className={titleClass}>{entry.title}</h3>
              <p className={textClass}>{entry.description}</p>
              <div className={styles.newsMeta}>
                {entry.created_by ? (
                  <span>
                    {entry.created_by_avatar_url ? (
                      <img src={entry.created_by_avatar_url} alt="" referrerPolicy="no-referrer" />
                    ) : (
                      <i aria-hidden="true">{entry.created_by.slice(0, 1).toUpperCase()}</i>
                    )}
                    {entry.created_by}
                  </span>
                ) : null}
                {Number.isNaN(date.getTime()) ? null : (
                  <time dateTime={entry.created_at}>
                    {TIME.format(date)}, {timeAgo(date).toLowerCase()}
                  </time>
                )}
              </div>
            </div>
            {action?.(entry)}
          </article>
        );
      })}
    </section>
  );
}
