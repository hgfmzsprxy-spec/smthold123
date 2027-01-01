"use client";

import { useEffect, useState } from "react";
import styles from "./PanelTheme.module.css";

export function formatScreenshotResolution(shot) {
  const width = Number(shot?.width);
  const height = Number(shot?.height);
  if (Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0) {
    return `${Math.round(width)}×${Math.round(height)}`;
  }
  return "";
}

export function ProtectionLogScreenshotThumb({ shot, label, size, onOpen }) {
  const [loaded, setLoaded] = useState(false);
  const hasUrl = Boolean(shot?.url);

  useEffect(() => {
    setLoaded(false);
  }, [shot?.url, shot?.path]);

  return (
    <button
      type="button"
      className={styles.protectionLogScreenshot}
      onClick={onOpen}
      title={[label, size].filter(Boolean).join(" · ")}
    >
      <span className={styles.protectionLogScreenshotMedia}>
        {hasUrl ? (
          <img
            src={shot.url}
            alt={label}
            loading="lazy"
            className={loaded ? styles.protectionLogScreenshotImgReady : styles.protectionLogScreenshotImgPending}
            onLoad={() => setLoaded(true)}
            onError={() => setLoaded(true)}
          />
        ) : null}
        {!hasUrl || !loaded ? (
          <span className={styles.protectionLogScreenshotPlaceholder} aria-hidden={hasUrl ? true : undefined}>
            <span className={styles.protectionLogScreenshotSpinner} aria-label="Loading screenshot" />
          </span>
        ) : null}
      </span>
      <span className={styles.protectionLogScreenshotMeta}>
        <span>{label}</span>
        {size ? <span className={styles.protectionLogScreenshotRes}>{size}</span> : null}
      </span>
    </button>
  );
}
