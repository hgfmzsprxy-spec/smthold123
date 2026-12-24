"use client";

import { ArrowDown, ArrowRight, Check, ShieldCheck, TriangleAlert, X } from "lucide-react";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { hwidSpooferFeatures, temporarySpooferFeatures } from "../../lib/product-features";
import { useCursorDepth } from "../../lib/use-cursor-depth";
import styles from "./SpooferOverview.module.css";

// The parts of a computer: place and width in percent of the picture, the size of the file, and how far a part
// follows the cursor and stands out, in pixels.
const PARTS = [
  { name: "board", left: 26.15, top: 0, width: 50.14, size: "370 / 344", depth: 6 },
  { name: "ssd", left: 5.28, top: 18.22, width: 21.54, size: "159 / 147", depth: 20 },
  { name: "ram-1", left: 73.04, top: 7.72, width: 22.9, size: "169 / 111", depth: 13 },
  { name: "ram-2", left: 77.1, top: 22.38, width: 22.9, size: "169 / 110", depth: 19 },
  { name: "nic", left: 66.94, top: 66.73, width: 26.02, size: "192 / 127", depth: 23 },
  { name: "gpu", left: 0, top: 57.03, width: 54.07, size: "399 / 217", depth: 16 },
];
const SLICES = [5, 4, 3, 2, 1]; // Dark copies behind every part make its side.

/** Floating parts that turn towards the cursor, each at its own depth. */
function Parts() {
  return (
    <div className={styles.stage} aria-hidden="true">
      <div className={styles.parts}>
        {PARTS.map(({ name, left, top, width, size, depth }) => {
          const src = `/images/spoofer-parts/${name}.webp`;
          return (
            <div
              key={name}
              className={styles.part}
              style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, aspectRatio: size, "--depth": depth }}
            >
              <img className={styles.shadow} src={src} alt="" draggable={false} />
              {SLICES.map((slice) => (
                <img key={slice} className={styles.side} style={{ "--slice": slice }} src={src} alt="" draggable={false} />
              ))}
              <img src={src} alt="" draggable={false} />
              <i style={{ maskImage: `url("${src}")` }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Changes({ name, intro, items }) {
  const ref = useCursorDepth();
  return (
    <section className={styles.changes} ref={ref} data-reveal>
      <Parts />
      <div className={styles.changesText}>
        <h3>
          <ShieldCheck strokeWidth={1.6} aria-hidden="true" />
          What {name} changes
        </h3>
        <p>{intro}</p>
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const STATUS = {
  yes: <Check className={styles.yes} strokeWidth={2.2} aria-label="Working" />,
  some: (
    <em>
      Some boards
      <TriangleAlert className={styles.some} strokeWidth={2.2} aria-hidden="true" />
    </em>
  ),
  no: <X className={styles.no} strokeWidth={2.2} aria-label="Not supported" />,
};

/** `games` is a list of { name, status: "yes" | "some" | "no" }; the children stand below it in the same card. */
function Games({ name: spoofer, games, updated, children }) {
  const count = (status) => games.filter((game) => game.status === status).length;
  const numbers = [
    [count("yes"), "working"],
    [count("some"), "on some motherboards"],
    [count("no"), "not supported"],
  ].filter(([number]) => number);

  return (
    <section className={styles.games} data-reveal>
      <header>
        <h3>Where {spoofer} works</h3>
        <p>
          {numbers.map(([number, label]) => (
            <span key={label}>
              <strong>{number}</strong> {label}
            </span>
          ))}
        </p>
        <small>{updated}</small>
      </header>
      <ul style={{ "--rows": Math.ceil(games.length / 3), "--rows-narrow": Math.ceil(games.length / 2) }}>
        {games.map(({ name, status }) => (
          <li key={name}>
            {name}
            {STATUS[status]}
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}

const [identifiers, cleanup] = hwidSpooferFeatures[0].groups;

/** For the Permanent Spoofer. The children are the comparison of its two licenses. */
export function PermanentSpooferOverview({ games, children }) {
  const name = "Permanent Spoofer";
  return (
    <div className={styles.overview}>
      <Changes
        name={name}
        intro="The hardware IDs games ban, each given a new value."
        items={[...identifiers.items, ...cleanup.items]}
      />
      {/* Change the date together with the list of supported games. */}
      <Games name={name} games={games} updated="Updated Dec 24, 2026">
        <footer>
          Samsung motherboards are not supported for any game. Not sure about yours?{" "}
          <a href="#compatibility-check">
            Check it below
            <ArrowDown strokeWidth={2.2} aria-hidden="true" />
          </a>
        </footer>
        <div className={styles.plans}>
          <h3>Should you choose Lifetime or One-Time?</h3>
          <p>One-Time is for a single use. Lifetime has no usage limit and includes every module.</p>
          {children}
        </div>
      </Games>
    </div>
  );
}

/** For the Temporary Spoofer, where the motherboard makes no difference. */
export function TemporarySpooferOverview({ games }) {
  const name = "Temporary Spoofer";
  return (
    <div className={styles.overview}>
      <p className={styles.label} data-reveal>
        <Check strokeWidth={2.2} aria-hidden="true" />
        All motherboards are supported. The cleaner works for all games.
      </p>
      <Changes
        name={name}
        intro="The hardware IDs games ban, each given a new value while you play."
        items={temporarySpooferFeatures[0].groups[0].items}
      />
      <Games name={name} games={games} updated="Updated Dec 24, 2026">
        <footer>
          Is your game not on the list?{" "}
          <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">
            Ask on Discord
            <ArrowRight strokeWidth={2.2} aria-hidden="true" />
          </a>
        </footer>
      </Games>
    </div>
  );
}
