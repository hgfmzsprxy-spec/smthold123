"use client";

import {
  Check, ChevronDown, Crosshair, Eraser, Eye, Fingerprint, Gamepad2, Globe, Keyboard, List, LocateFixed, Map as MapIcon, Palette,
  Radar, ShieldCheck, SlidersHorizontal, Sparkles, Swords, TriangleAlert, Users,
} from "lucide-react";
import { useId, useState } from "react";
import styles from "./ProductFeatures.module.css";

// The first word that fits the title of a section decides; the order matters ("WebRadar" before "Radar").
const ICONS = [
  [/anti-cheat/i, ShieldCheck],
  [/spoof/i, Fingerprint],
  [/cleaner/i, Eraser],
  [/benefits/i, Sparkles],
  [/controller/i, Gamepad2],
  [/keybinds/i, Keyboard],
  [/webradar/i, Globe],
  [/radar/i, Radar],
  [/aim/i, Crosshair],
  [/crosshair/i, LocateFixed],
  [/weapon/i, Swords],
  [/world/i, MapIcon],
  [/visuals|esp/i, Eye],
  [/lobby/i, Users],
  [/warnings/i, TriangleAlert],
  [/skin/i, Palette],
  [/misc|settings/i, SlidersHorizontal],
];
// Some titles are written in capitals; next to the others that would look like shouting.
const calm = (title) => (title === title.toUpperCase() ? title[0] + title.slice(1).toLowerCase() : title);
const NOUNS = { "Supported Anti-Cheats": "anti-cheats", "Cleaner Support": "games" };

const COLUMNS = 4;

/** One column per group, from the left. Groups that do not fit go below the shortest column. */
function toColumns(groups) {
  const columns = groups.slice(0, COLUMNS).map((group) => [group]);
  const height = (column) => column.reduce((sum, { items }) => sum + items.length + 2, 0);
  for (const group of groups.slice(COLUMNS)) {
    columns.reduce((shortest, column) => (height(column) < height(shortest) ? column : shortest)).push(group);
  }
  return columns;
}

function Items({ items }) {
  return (
    <ul>
      {items.map((item, index) => (
        <li key={`${index}-${item}`}>
          <Check size={16} strokeWidth={2.2} aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Section({ section, isOpen, onToggle }) {
  const id = useId();
  const groups = section.groups?.length ? section.groups : [{ items: section.items }];
  const isSingle = groups.length === 1;
  const count = groups.reduce((sum, { items }) => sum + items.length, 0);
  const Icon = ICONS.find(([word]) => word.test(section.title))?.[1] || List;
  const preview = isSingle ? groups[0].items.slice(0, 5).join(", ") : groups.map(({ title }) => calm(title)).join(", ");

  return (
    // The scroll-reveal hook adds classes to this node, so its className must stay constant.
    <article className={styles.section} data-reveal data-open={isOpen || undefined}>
      <h3>
        <button type="button" id={`${id}-title`} aria-expanded={isOpen} aria-controls={`${id}-panel`} onClick={onToggle}>
          <Icon className={styles.icon} strokeWidth={1.9} aria-hidden="true" />
          <span className={styles.title}>{section.title}</span>
          <span className={styles.preview} aria-hidden="true">
            {preview}
          </span>
          <span className={styles.count}>
            {count} {NOUNS[section.title] || "features"}
          </span>
          <ChevronDown className={styles.chevron} aria-hidden="true" />
        </button>
      </h3>
      <div className={styles.panel} id={`${id}-panel`} role="region" aria-labelledby={`${id}-title`} inert={!isOpen}>
        <div>
          <div className={styles.columns}>
            {toColumns(groups).map((column, index) => (
              <div key={index}>
                {column.map(({ title, items }) => (
                  <div key={title || "all"} className={styles.group}>
                    {title && !(isSingle && title === section.title) ? <h4>{title}</h4> : null}
                    <Items items={items} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

const HEADING = (
  <>
    <span>Features</span>
    <h2>Transparent modules, simple configuration.</h2>
  </>
);

export function ProductFeaturesHeading() {
  return (
    <div className="product-section-title" data-reveal>
      {HEADING}
    </div>
  );
}

/** What a product can do: one folding card per part of its menu, over the full width, with the features in columns. */
export default function ProductFeatures({ sections }) {
  const [open, setOpen] = useState([0]);
  const isAllOpen = open.length === sections.length;

  return (
    <>
      <div className={styles.head} data-reveal>
        <div className="product-section-title">{HEADING}</div>
        <button type="button" onClick={() => setOpen(isAllOpen ? [] : sections.map((_, index) => index))}>
          {isAllOpen ? "Collapse all" : "Expand all"}
        </button>
      </div>
      <div className={styles.list}>
        {sections.map((section, index) => (
          <Section
            key={section.title}
            section={section}
            isOpen={open.includes(index)}
            onToggle={() => setOpen(open.includes(index) ? open.filter((item) => item !== index) : [...open, index])}
          />
        ))}
      </div>
    </>
  );
}
