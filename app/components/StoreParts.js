"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import styles from "./PanelTheme.module.css";

/** Entries with a picture, two lines and a bar for their share in percent. */
export function ShareList({ rows, empty, scrolls = false }) {
  if (!rows.length) return <div className={styles.taEmpty}>{empty}</div>;
  return (
    <div className={`${styles.taList}${scrolls ? ` ${styles.taListScroll}` : ""}`} tabIndex={scrolls ? 0 : undefined}>
      {rows.map(({ key, image, title, note, share }) => (
        <div className={styles.taListRow} key={key}>
          <div className={styles.taListMain}>
            {image}
            <div className={styles.taListCopy}>
              <strong>{title}</strong>
              <span>{note}</span>
            </div>
          </div>
          <div className={styles.taProgress}>
            <i style={{ "--value": `${share}%` }} />
            <b>{Math.round(share)}%</b>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CopyButton({ text, label }) {
  const [isCopied, setIsCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1600);
    } catch {
      // The text stays visible, so it can still be copied by hand.
    }
  }

  return (
    <button type="button" className={styles.storeCopy} onClick={copy} aria-label={isCopied ? "Copied" : label} title={isCopied ? "Copied" : label}>
      {isCopied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}
