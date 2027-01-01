"use client";

import { Bell, Plus, Send, Trash2 } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { formatDisplayDateTime } from "../../lib/loader-redeem";
import { NOTIFICATION_BADGE_COLORS, NOTIFICATION_BADGE_MAX, emptyNotificationBadgeDraft } from "../../lib/panel-notification-badges";
import NotificationFeed, { NOTIFICATION_TYPES, badgeWord, notificationLook } from "./NotificationFeed";
import styles from "./PanelTheme.module.css";

/** The two places a reseller meets the notification, built from the same classes as the reseller panel. */
function ResellerPreview({ title, text, badges, author, avatarUrl, previous, typeId }) {
  const [now] = useState(() => new Date().toISOString());
  const shownTitle = title || "Your title";
  const shownText = text || "Your message";
  const faded = (value) => (value ? "" : styles.composeEmpty);
  return (
    <aside className={styles.composePreview} aria-label="Preview for resellers">
      <div>
        <p className={styles.composePreviewLabel}>In the reseller&apos;s bell</p>
        <div className={styles.composeBellBar}>
          <span className={styles.composeBell}>
            <span key={typeId} className={styles.topbarBellIconRinging}>
              <Bell size={16} />
            </span>
            <i />
          </span>
        </div>
        <div className={styles.composeBellPanel}>
          <div className={`${styles.topbarNotifItem} ${styles.topbarNotifItemUnread}`}>
            <span className={styles.topbarNotifItemIcon} aria-hidden="true">
              <Bell size={14} />
            </span>
            <span className={styles.topbarNotifItemBody}>
              <span className={styles.topbarNotifItemTop}>
                <strong className={faded(title)}>{shownTitle}</strong>
                <span className={styles.feedItemNewBadge}>NEW</span>
              </span>
              <span className={`${styles.topbarNotifItemDesc} ${faded(text)}`}>{shownText}</span>
              <span className={styles.topbarNotifItemMeta}>
                <span>Update</span>
                <span>{formatDisplayDateTime(now)}</span>
              </span>
            </span>
          </div>
          {previous ? (
            <div className={`${styles.topbarNotifItem} ${styles.composeOlder}`}>
              <span className={styles.topbarNotifItemIcon} aria-hidden="true">
                <Bell size={14} />
              </span>
              <span className={styles.topbarNotifItemBody}>
                <span className={styles.topbarNotifItemTop}>
                  <strong>{previous.title}</strong>
                </span>
                <span className={styles.topbarNotifItemMeta}>
                  <span>Update</span>
                  <span>{formatDisplayDateTime(previous.created_at)}</span>
                </span>
              </span>
            </div>
          ) : null}
        </div>
      </div>

      <div>
        <p className={styles.composePreviewLabel}>On their Notifications page</p>
        <NotificationFeed
          isNew={() => true}
          className={styles.composePageCard}
          titleClass={faded(title)}
          textClass={faded(text)}
          entries={[
            {
              title: shownTitle,
              description: shownText,
              badges,
              created_by: author,
              created_by_avatar_url: avatarUrl,
              created_at: now,
            },
          ]}
        />
      </div>
    </aside>
  );
}

/**
 * Card for writing a notification to all resellers. You write on the notification itself and see next to it what
 * resellers will get. `form` is { title, description, badges: [{ label, color }] }.
 */
export default function NotificationComposer({ form, onChange, onSubmit, busy, author, avatarUrl, previous }) {
  const [openBadge, setOpenBadge] = useState(-1);
  const textRef = useRef(null);
  const { title, description, badges } = form;
  const { type, Icon, accent } = notificationLook(badges);
  const editing = badges[openBadge];
  const started = Boolean(title || description || badges.length);
  const ready = Boolean(title.trim() && description.trim());

  // The text field grows with the text, up to the limit set in CSS.
  useLayoutEffect(() => {
    const field = textRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [description]);

  const setBadges = (next) => onChange({ ...form, badges: next });
  const editBadge = (patch) => setBadges(badges.map((badge, index) => (index === openBadge ? { ...badge, ...patch } : badge)));

  function pickType(next) {
    setOpenBadge(-1);
    if (type?.id === next.id) return setBadges(badges.slice(1));
    // Replace the badge of the previous type, but keep words typed by hand while there is room for them.
    const rest = type || badges.length >= NOTIFICATION_BADGE_MAX ? badges.slice(1) : badges;
    return setBadges([{ label: next.label, color: next.color }, ...rest]);
  }

  function addBadge() {
    setBadges([...badges, emptyNotificationBadgeDraft()]);
    setOpenBadge(badges.length);
  }

  function removeBadge() {
    setBadges(badges.filter((_, index) => index !== openBadge));
    setOpenBadge(-1);
  }

  function clear() {
    setOpenBadge(-1);
    onChange({ title: "", description: "", badges: [] });
  }

  return (
    <article className={styles.compose} style={{ "--accent": accent }}>
      <form
        className={styles.composeMain}
        onSubmit={(event) => {
          setOpenBadge(-1);
          onSubmit(event);
        }}
      >
        <header className={styles.composeHead}>
          <h2>What do resellers need to know?</h2>
          <p>Pick a type and write. The preview shows exactly what they get.</p>
        </header>

        <div className={styles.composeTypes} role="group" aria-label="Notification type">
          {NOTIFICATION_TYPES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={styles.composeType}
              style={{ "--tone": entry.color }}
              aria-pressed={type?.id === entry.id}
              disabled={busy}
              onClick={() => pickType(entry)}
            >
              <span>
                <entry.icon size={16} aria-hidden="true" />
              </span>
              {entry.name}
            </button>
          ))}
        </div>

        <div className={styles.composeSheet}>
          <div className={styles.composeTitleRow}>
            <span key={type?.id || "none"} className={styles.composeIcon} aria-hidden="true">
              <Icon size={22} />
            </span>
            <input
              id="admin-notification-title"
              type="text"
              className={styles.composeTitle}
              aria-label="Title"
              value={title}
              disabled={busy}
              onChange={(event) => onChange({ ...form, title: event.target.value })}
              placeholder={type?.title || "Give it a title"}
              autoComplete="off"
              required
            />
          </div>
          <textarea
            id="admin-notification-description"
            ref={textRef}
            className={styles.composeText}
            aria-label="Message"
            value={description}
            disabled={busy}
            onChange={(event) => onChange({ ...form, description: event.target.value })}
            placeholder={type?.text || "Write your message. Line breaks are kept."}
            rows={5}
            required
          />

          <div className={styles.composeBadges}>
            {badges.map((badge, index) => (
              <button
                key={index}
                type="button"
                className={`${styles.notificationBadge} ${styles.composeBadge}`}
                style={{ background: badge.color }}
                aria-expanded={openBadge === index}
                aria-label={`Edit badge ${badgeWord(badge) || index + 1}`}
                disabled={busy}
                onClick={() => setOpenBadge(openBadge === index ? -1 : index)}
              >
                {badgeWord(badge) || "Badge"}
              </button>
            ))}
            {badges.length < NOTIFICATION_BADGE_MAX ? (
              <button type="button" className={styles.composeAdd} disabled={busy} onClick={addBadge}>
                <Plus size={13} aria-hidden="true" />
                Add badge
              </button>
            ) : null}
          </div>

          {editing ? (
            <div className={styles.composeBadgeEditor}>
              <input
                key={openBadge}
                type="text"
                aria-label="Badge word"
                maxLength={24}
                value={editing.label}
                disabled={busy}
                autoFocus
                onChange={(event) => editBadge({ label: event.target.value })}
                onKeyDown={(event) => {
                  // Enter closes the badge instead of publishing to everyone.
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  setOpenBadge(-1);
                }}
                placeholder="Badge word"
              />
              <div className={styles.composeColors} role="group" aria-label="Badge color">
                {NOTIFICATION_BADGE_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    style={{ "--tone": color.value }}
                    title={color.label}
                    aria-label={color.label}
                    aria-pressed={editing.color === color.value}
                    disabled={busy}
                    onClick={() => editBadge({ color: color.value })}
                  />
                ))}
              </div>
              <button type="button" className={styles.rowActionButton} title="Remove badge" aria-label="Remove badge" disabled={busy} onClick={removeBadge}>
                <Trash2 size={15} />
              </button>
            </div>
          ) : null}
        </div>

        <footer className={styles.composeFoot}>
          <p>Every reseller sees it as soon as you publish.</p>
          {started ? (
            <button type="button" className={styles.secondaryButton} disabled={busy} onClick={clear}>
              Clear
            </button>
          ) : null}
          <button type="submit" className={styles.primaryButton} disabled={busy || !ready}>
            <Send size={14} aria-hidden="true" />
            {busy ? "Publishing…" : "Publish"}
          </button>
        </footer>
      </form>

      <ResellerPreview
        title={title.trim()}
        text={description.trim()}
        badges={badges}
        author={author}
        avatarUrl={avatarUrl}
        previous={previous}
        typeId={type?.id || "none"}
      />
    </article>
  );
}
