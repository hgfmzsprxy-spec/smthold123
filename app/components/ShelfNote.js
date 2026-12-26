"use client";

import Link from "next/link";
import { Ban, ShieldCheck } from "lucide-react";
import { useCursorDepth } from "../../lib/use-cursor-depth";
import styles from "./ShelfNote.module.css";
import SnowCap from "./SnowCap";

// The spinning coins next to the bag: middle and size in percent of the picture, tilt, seconds per half turn,
// and how far the coin follows the cursor in pixels.
const COINS = [
  { x: 82.4, y: 34, size: 11.6, tilt: 16, time: 2.4, depth: 30 },
  { x: 20, y: 50, size: 13.2, tilt: -14, time: 2.9, depth: 18 },
  { x: 12, y: 27, size: 10.2, tilt: 24, time: 2.1, depth: 25 },
];

/**
 * "Everything is our own work": the card with the bag of money at the end of the product shelf.
 * The bag, the coins and the background move at different depths under the cursor.
 */
export default function ShelfNote({ narrowCap = null }) {
  const isNarrow = narrowCap !== null;
  const tileRef = useCursorDepth();
  return (
    <div className={`${styles.frame} ${isNarrow ? styles.narrow : ""}`} data-reveal>
      <div className={styles.tile} ref={tileRef}>
        <div className={styles.deal} aria-hidden="true">
          <img src="/images/deal/deal.webp" alt="" draggable={false} />
          <i className={styles.light} />
        </div>
        <div className={`${styles.deal} ${styles.coins}`} aria-hidden="true">
          {COINS.map(({ x, y, size, tilt, time, depth }) => (
            <span
              key={x}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                width: `${size}%`,
                rotate: `${tilt}deg`,
                "--time": `${time}s`,
                "--depth": `${depth}px`,
              }}
            >
              <img src="/images/deal/coin.webp" alt="" draggable={false} />
            </span>
          ))}
        </div>
        <p className={`${styles.note} ${styles.text}`}>
          <strong>
            <Ban strokeWidth={2.4} aria-hidden="true" />
            No resold bullsh*t
          </strong>
          <span>
            Every product is <em>private</em> and <em>built right here</em>{" "}
            <br />
            by our developer team!
          </span>
        </p>
      </div>
      <SnowCap className={styles.snow} variant={isNarrow ? narrowCap : "wide"} />
    </div>
  );
}

/** The copyright line under the products; leads to the DMCA policy. */
export function DmcaNote() {
  return (
    <p className={`${styles.note} ${styles.dmca}`} data-reveal data-reveal-late>
      <ShieldCheck strokeWidth={1.9} aria-hidden="true" />
      <span>
        <strong>Copying is not allowed</strong> – our software and content are protected by{" "}
        <Link href="/terms#dmca">DMCA</Link> copyrights.
      </span>
    </p>
  );
}
