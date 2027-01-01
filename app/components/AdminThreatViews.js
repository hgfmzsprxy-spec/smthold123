"use client";

import {
  Ban,
  Bug,
  Check,
  Copy,
  FileWarning,
  Info,
  Monitor,
  RefreshCw,
  ScanSearch,
  ShieldAlert,
  Trash2,
  Webhook,
} from "lucide-react";
import { Fragment } from "react";
import { ProtectionLogScreenshotThumb, formatScreenshotResolution } from "./ProtectionLogScreenshotThumb";
import { SkeletonNotes, SkeletonTable } from "./PanelSkeleton";
import styles from "./PanelTheme.module.css";

const THREAT_TYPES = {
  debugger: { label: "Debugger", Icon: Bug },
  "analysis-tool": { label: "Analysis tool", Icon: ScanSearch },
  "ntdll-hook": { label: "ntdll hook", Icon: Webhook },
  integrity: { label: "Code tamper", Icon: FileWarning },
  "virtual-machine": { label: "VM / sandbox", Icon: Monitor },
};

function formatWhen(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function viewableShots(entry) {
  return Array.isArray(entry.screenshots) ? entry.screenshots.filter((shot) => shot?.url) : [];
}

function ViewMessage({ message }) {
  if (!message.text) return null;
  return (
    <div className={`${styles.message} ${message.type ? styles[`message${message.type}`] : ""}`} role="status">
      {message.text}
    </div>
  );
}

function ReloadButton({ busy, onClick }) {
  return (
    <button
      type="button"
      className={`${styles.secondaryButton} ${styles.protectionLogReloadBtn}`}
      disabled={busy}
      onClick={onClick}
      title={busy ? "Loading…" : "Reload"}
      aria-label={busy ? "Loading" : "Reload"}
    >
      <RefreshCw size={14} className={busy ? styles.protectionLogReloadSpin : undefined} />
    </button>
  );
}

function CopyButton({ value, copiedId, onCopy }) {
  const copyId = `hwid:${value}`;
  const copied = copiedId === copyId;
  return (
    <button
      type="button"
      className={styles.protectionLogIconButton}
      title={copied ? "Copied" : "Copy HWID"}
      aria-label={copied ? "HWID copied" : "Copy HWID"}
      onClick={() => onCopy(copyId, value)}
    >
      {copied ? <Check size={13} strokeWidth={2.5} /> : <Copy size={13} strokeWidth={2.25} />}
    </button>
  );
}

/** Same label/value grid as the Protections-Logs cards; empty fields are left out. */
function FieldGrid({ fields, copiedId, onCopy }) {
  const visible = fields.filter((field) => String(field.value || "").trim());
  if (!visible.length) return null;
  return (
    <div className={`${styles.protectionLogGrid} ${styles.threatFieldGrid}`}>
      {visible.map((field) => (
        <div
          key={field.label}
          className={`${styles.protectionLogCell}${field.wide ? ` ${styles.threatFieldWide}` : ""}`}
        >
          <span className={styles.protectionLogFieldLabel}>{field.label}</span>
          <span
            className={`${styles.protectionLogFieldValue}${field.mono ? ` ${styles.protectionLogMono}` : ""}${
              field.copy ? ` ${styles.protectionLogFieldValueActions}` : ""
            }`}
          >
            <span className={styles.threatFieldText}>{field.value}</span>
            {field.suffix ? (
              <span className={`${styles.protectionLogFieldSuffix} ${styles.protectionLogMono}`}>
                ({field.suffix})
              </span>
            ) : null}
            {field.copy ? (
              <span className={styles.protectionLogFieldButtons}>
                <CopyButton value={field.value} copiedId={copiedId} onCopy={onCopy} />
              </span>
            ) : null}
          </span>
        </div>
      ))}
    </div>
  );
}

function Screenshots({ shots, title, onOpen }) {
  return (
    <div className={styles.protectionLogScreenshots}>
      <div className={styles.protectionLogScreenshotsHead}>
        <span className={styles.protectionLogFieldLabel}>Screenshots</span>
        <span className={styles.protectionLogScreenshotCount}>{shots.length}</span>
      </div>
      <div className={`${styles.protectionLogScreenshotGrid} ${styles.threatScreenshotGrid}`}>
        {shots.map((shot, index) => (
          <ProtectionLogScreenshotThumb
            key={shot.path || index}
            shot={shot}
            label={`Monitor ${Number.isFinite(shot.monitor) ? shot.monitor + 1 : index + 1}`}
            size={formatScreenshotResolution(shot)}
            onOpen={() => onOpen(shots, index, title)}
          />
        ))}
      </div>
    </div>
  );
}

function discordField(entry) {
  return {
    label: "Discord",
    value: entry.discord_username || entry.discord_user_id,
    suffix: entry.discord_username ? entry.discord_user_id : "",
  };
}

export function ThreatLogsView({
  entries,
  busy,
  message,
  deletingId,
  banBusyHwid,
  copiedId,
  onReload,
  onClearAll,
  onDelete,
  onSetBan,
  onCopy,
  onOpenScreenshots,
}) {
  return (
    <section className={styles.settingsPanel}>
      <div className={styles.tableModule}>
        <div className={`${styles.tableHeader} ${styles.threatHeader}`}>
          <div>
            <h2 className={styles.noSpaceBottom}>Threat-Logs</h2>
            <p className={styles.tableHeaderHint}>
              Threats the loader&apos;s self-protection detected (debugger, analysis tool, ntdll
              hook, code tamper, VM/sandbox) right before it shut down.
            </p>
          </div>
          <div className={styles.threatHeaderActions}>
            <ReloadButton busy={busy} onClick={onReload} />
            <button
              type="button"
              className={styles.dangerButton}
              disabled={busy || !entries.length}
              onClick={onClearAll}
            >
              <Trash2 size={14} />
              Delete all
            </button>
          </div>
        </div>
      </div>

      <ViewMessage message={message} />

      {!entries.length ? (
        busy ? (
          <SkeletonNotes of="logs" rows={5} />
        ) : (
          <div className={styles.protectionLogsEmpty}>No threats detected yet.</div>
        )
      ) : (
        <div className={styles.protectionLogsList}>
          {entries.map((entry) => {
            const typeKey = String(entry.type || "").trim();
            const type = THREAT_TYPES[typeKey] || { label: typeKey || "Unknown", Icon: ShieldAlert };
            const hwid = String(entry.hwid || "").trim();
            const banned = Boolean(entry.hwid_banned);
            const banBusy = hwid !== "" && banBusyHwid === hwid;
            const shots = viewableShots(entry);

            return (
              <article key={entry.id} className={styles.protectionLogCard}>
                <header className={styles.protectionLogHeader}>
                  <div className={styles.protectionLogIdentity}>
                    <span
                      className={`${styles.protectionLogAvatarFallback} ${styles.threatTypeIcon}`}
                      data-type={typeKey}
                      aria-hidden="true"
                    >
                      <type.Icon size={18} />
                    </span>
                    <div className={styles.protectionLogIdentityText}>
                      <strong className={styles.protectionLogTitle}>{type.label}</strong>
                      <time className={styles.protectionLogSubtitle} dateTime={entry.created_at || undefined}>
                        {formatWhen(entry.created_at) || "—"}
                      </time>
                    </div>
                  </div>
                  <div className={styles.threatCardActions}>
                    {banned ? (
                      <span className={`${styles.protectionLogBadge} ${styles.protectionLogBadgeFail}`}>
                        <Ban size={12} strokeWidth={2.5} />
                        HWID banned
                      </span>
                    ) : null}
                    {hwid ? (
                      <button
                        type="button"
                        className={`${banned ? styles.secondaryButton : styles.dangerButton} ${styles.threatCompactButton}`}
                        disabled={banBusy}
                        onClick={() => onSetBan(entry, !banned)}
                      >
                        {banned ? null : <Ban size={13} />}
                        {banned
                          ? banBusy
                            ? "Unbanning…"
                            : "Unban HWID"
                          : banBusy
                            ? "Banning…"
                            : "Ban HWID"}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className={`${styles.protectionLogIconButton} ${styles.protectionLogDeleteBtn} ${styles.threatDeleteButton}`}
                      title="Delete this log"
                      aria-label="Delete this log"
                      disabled={deletingId === entry.id}
                      onClick={() => onDelete(entry)}
                    >
                      <Trash2 size={13} strokeWidth={2.25} />
                    </button>
                  </div>
                </header>

                <FieldGrid
                  copiedId={copiedId}
                  onCopy={onCopy}
                  fields={[
                    { label: "Detail", value: entry.detail, wide: true },
                    discordField(entry),
                    { label: "License", value: entry.license, mono: true },
                    { label: "Session", value: entry.session_id, mono: true },
                    { label: "OS", value: entry.os },
                    { label: "Loader", value: entry.loader_version },
                    { label: "HWID", value: hwid, mono: true, copy: true, wide: true },
                  ]}
                />

                {shots.length ? (
                  <Screenshots
                    shots={shots}
                    title={entry.discord_username || type.label}
                    onOpen={onOpenScreenshots}
                  />
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function BannedUsersView({
  entries,
  busy,
  message,
  banHwid,
  banReason,
  banBusy,
  actionHwid,
  expandedHwid,
  copiedId,
  onReload,
  onBanHwidChange,
  onBanReasonChange,
  onBan,
  onUnban,
  onToggleInfo,
  onCopy,
  onOpenScreenshots,
}) {
  return (
    <section className={styles.settingsPanel}>
      <div className={styles.settingsCard}>
        <div className={styles.settingsCardHeader}>
          <h2>Ban a machine</h2>
          <p>Lock a machine out of the loader by its HWID.</p>
        </div>
        <form
          className={styles.bannedBanForm}
          onSubmit={(event) => {
            event.preventDefault();
            onBan();
          }}
        >
          <input
            type="text"
            className={`${styles.protectionLogIgnoreInput} ${styles.bannedHwidInput}`}
            placeholder="HWID / fingerprint to ban"
            value={banHwid}
            onChange={(event) => onBanHwidChange(event.target.value)}
            aria-label="HWID to ban"
            autoComplete="off"
            spellCheck={false}
          />
          <input
            type="text"
            className={styles.protectionLogIgnoreInput}
            placeholder="Reason (optional)"
            value={banReason}
            onChange={(event) => onBanReasonChange(event.target.value)}
            aria-label="Ban reason"
          />
          <button type="submit" className={styles.dangerButton} disabled={banBusy || !banHwid.trim()}>
            <Ban size={14} />
            {banBusy ? "Banning…" : "Ban HWID"}
          </button>
        </form>
      </div>

      <ViewMessage message={message} />

      <div className={styles.tableModule}>
        <div className={`${styles.tableHeader} ${styles.threatHeader}`}>
          <div>
            <h2 className={styles.noSpaceBottom}>Banned users</h2>
            <p className={styles.tableHeaderHint}>
              Machines (HWID) locked out of the loader. Open information for the HWID and
              screenshots, or unban.
            </p>
          </div>
          <div className={styles.threatHeaderActions}>
            <ReloadButton busy={busy} onClick={onReload} />
          </div>
        </div>
        <div className={styles.tableContent}>
          {!entries.length ? (
            busy ? (
              <SkeletonTable of="banned" />
            ) : (
              <div className={styles.emptyState}>No banned users.</div>
            )
          ) : (
            <div className={styles.tableList}>
              <div className={`${styles.tableHeaders} ${styles.bannedColumns}`}>
                <div>User</div>
                <div>Detail</div>
                <div>Session</div>
                <div>Ban</div>
                <div>Date</div>
                <div className={styles.tableActionsCell}>Actions</div>
              </div>
              {entries.map((entry) => {
                const expanded = expandedHwid === entry.hwid;
                const manual = entry.ban_source === "manual";
                const actionBusy = actionHwid === entry.hwid;
                const shots = viewableShots(entry);
                const infoId = `banned-info-${entry.hwid}`;
                const infoLabel = expanded ? "Hide information" : "Information";

                return (
                  <Fragment key={entry.hwid}>
                    <div
                      className={`${styles.tableRow} ${styles.bannedColumns}${
                        expanded ? ` ${styles.tableRowActive}` : ""
                      }`}
                    >
                      <div className={styles.bannedUserCell}>
                        <span className={`${styles.tableTitle} ${styles.tableEllipsis}`}>
                          {entry.discord_username || entry.discord_user_id || "Unknown user"}
                        </span>
                        <span className={`${styles.bannedUserHwid} ${styles.tableEllipsis}`} title={entry.hwid}>
                          {entry.hwid}
                        </span>
                      </div>
                      <div className={styles.bannedDetailCell}>{entry.detail || entry.reason || "—"}</div>
                      <div className={styles.tableEllipsis} title={entry.session_id || undefined}>
                        {entry.session_id || "—"}
                      </div>
                      <div>
                        <span className={manual ? styles.bannedTagManual : styles.accessBadgeBlocked}>
                          {manual ? "Manual" : "Auto"}
                        </span>
                      </div>
                      <div>{formatWhen(entry.created_at) || "—"}</div>
                      <div className={styles.tableActionsCell}>
                        <div className={styles.adminInlineActions}>
                          <button
                            type="button"
                            className={styles.rowActionButton}
                            title={infoLabel}
                            aria-label={infoLabel}
                            aria-expanded={expanded}
                            aria-controls={expanded ? infoId : undefined}
                            onClick={() => onToggleInfo(expanded ? "" : entry.hwid)}
                          >
                            <Info size={15} />
                          </button>
                          <button
                            type="button"
                            className={styles.rowActionButton}
                            title={actionBusy ? "Unbanning…" : "Unban"}
                            aria-label={actionBusy ? "Unbanning" : "Unban"}
                            disabled={actionBusy}
                            onClick={() => onUnban(entry)}
                          >
                            <Ban size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                    {expanded ? (
                      <div id={infoId} className={styles.bannedInfo}>
                        <FieldGrid
                          copiedId={copiedId}
                          onCopy={onCopy}
                          fields={[
                            { label: "HWID", value: entry.hwid, mono: true, copy: true, wide: true },
                            discordField(entry),
                            { label: "Reason", value: entry.reason },
                            { label: "Session", value: entry.session_id, mono: true },
                            { label: "OS", value: entry.os },
                            { label: "Loader", value: entry.loader_version },
                            { label: "Last detected", value: formatWhen(entry.last_detected_at) },
                          ]}
                        />
                        {shots.length ? (
                          <Screenshots
                            shots={shots}
                            title={entry.discord_username || "Banned machine"}
                            onOpen={onOpenScreenshots}
                          />
                        ) : (
                          <p className={styles.bannedNoShots}>No screenshots for this machine.</p>
                        )}
                      </div>
                    ) : null}
                  </Fragment>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
