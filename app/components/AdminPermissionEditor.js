"use client";

import { BookOpenCheck, Check, Eye, EyeOff, Headset, Lock, ShieldCheck, ShieldOff } from "lucide-react";
import { ADMIN_SECTIONS } from "../../lib/panel-permissions";
import styles from "./PanelTheme.module.css";

const GROUPS = [...new Set(ADMIN_SECTIONS.map((section) => section.group))];
const actionKeys = (section) => (section.actions || []).map(({ key }) => key);
const keysOf = (section) => [section.view, ...(section.read ? [section.read.key] : []), ...actionKeys(section)];

// "Support" answers customers and helps with keys, without money, resellers or settings of the applications.
const SUPPORT = new Set([
  "view.welcome",
  "view.orders",
  "orders.read",
  "orders.details",
  "view.tickets",
  "tickets.read",
  "tickets.reply",
  "tickets.close",
  "view.applications",
  "apps.view",
  "view.licenses",
  "licenses.view",
  "licenses.reset_hwid",
  "view.changelogs",
  "changelogs.view",
  "view.notifications",
  "notifications.view",
  "view.settings",
]);

const PRESETS = [
  { id: "none", label: "Nothing", icon: ShieldOff, has: () => false },
  { id: "read", label: "Read only", icon: BookOpenCheck, has: (key, section) => key === section.view || key === section.read?.key },
  { id: "support", label: "Support", icon: Headset, has: (key) => SUPPORT.has(key) },
  { id: "all", label: "Everything", icon: ShieldCheck, has: () => true },
];

/** What an admin with these permissions meets when opening the tab. */
function describe(section, value) {
  if (!value[section.view]) return { text: "Locked in the menu", Icon: Lock, tone: "locked" };
  if (section.read && !value[section.read.key]) {
    // Team has two lists, each with its own permission.
    if (section.id === "team" && value["resellers.team_view"]) return { text: "Only reseller teams are visible", Icon: Eye, tone: "open" };
    return { text: "Opens, but the content is blurred", Icon: EyeOff, tone: "blurred" };
  }
  const actions = actionKeys(section);
  const granted = actions.filter((key) => value[key]).length;
  if (!actions.length) return { text: "Full access", Icon: Eye, tone: "open" };
  return { text: granted === actions.length ? "Full access" : granted ? `Can read, ${granted} of ${actions.length} actions` : "Can only read", Icon: Eye, tone: "open" };
}

/** Permissions of an admin staff member, tab by tab: open it, read it, do things in it. */
export default function AdminPermissionEditor({ value, onChange }) {
  function set(section, key, isOn) {
    const next = { ...value, [key]: isOn };
    const own = keysOf(section);
    // In Team the reseller teams do not need the list of admin staff.
    const needsRead = section.read && section.id !== "team";
    if (isOn) {
      next[section.view] = true;
      if (needsRead && key !== section.view) next[section.read.key] = true;
      if (key === "resellers.team_edit" || key === "resellers.team_limits") next["resellers.team_view"] = true;
    } else if (key === section.view) {
      own.forEach((other) => (next[other] = false));
    } else if (needsRead && key === section.read.key) {
      actionKeys(section).forEach((other) => (next[other] = false));
    } else if (key === "resellers.team_view") {
      next["resellers.team_edit"] = false;
      next["resellers.team_limits"] = false;
    }
    onChange(next);
  }

  function apply(preset) {
    const next = { ...value };
    ADMIN_SECTIONS.forEach((section) => keysOf(section).forEach((key) => (next[key] = preset.has(key, section))));
    onChange(next);
  }

  const active = PRESETS.find((preset) => ADMIN_SECTIONS.every((section) => keysOf(section).every((key) => Boolean(value[key]) === preset.has(key, section))));
  const opened = ADMIN_SECTIONS.filter((section) => value[section.view]).length;

  return (
    <div className={styles.access}>
      <div className={styles.accessPresets} role="group" aria-label="Start from">
        {PRESETS.map((preset) => (
          <button key={preset.id} type="button" aria-pressed={active?.id === preset.id} onClick={() => apply(preset)}>
            <preset.icon size={16} aria-hidden="true" />
            {preset.label}
          </button>
        ))}
      </div>
      <p className={styles.accessHint}>
        {opened} of {ADMIN_SECTIONS.length} tabs can be opened. FAQ is always available.
      </p>

      {GROUPS.map((group) => (
        <section key={group} className={styles.accessGroup} aria-label={group}>
          <h3>{group}</h3>
          {ADMIN_SECTIONS.filter((section) => section.group === group).map((section) => {
            const isOpen = Boolean(value[section.view]);
            const { text, Icon, tone } = describe(section, value);
            const options = [...(section.read ? [section.read] : []), ...(section.actions || [])];
            return (
              <div key={section.id} className={styles.accessTab} data-open={isOpen || undefined}>
                <div className={styles.accessHead}>
                  <div>
                    <strong>{section.label}</strong>
                    <span data-tone={tone}>
                      <Icon size={13} aria-hidden="true" />
                      {text}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    className={styles.switch}
                    aria-checked={isOpen}
                    aria-label={`${section.label}: open the tab`}
                    onClick={() => set(section, section.view, !isOpen)}
                  />
                </div>
                {isOpen && options.length ? (
                  <div className={styles.accessOptions}>
                    {options.map(({ key, label }) => (
                      <button key={key} type="button" role="checkbox" aria-checked={Boolean(value[key])} onClick={() => set(section, key, !value[key])}>
                        <i aria-hidden="true">{value[key] ? <Check size={11} strokeWidth={3} /> : null}</i>
                        {label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
