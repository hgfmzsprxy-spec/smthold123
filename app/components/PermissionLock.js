"use client";

import { Lock } from "lucide-react";
import styles from "./PanelTheme.module.css";

/**
 * Blurs `children` and puts a padlock over them. They must be stand-ins or something harmless: the server does not send
 * what this admin may not read, so there is nothing real behind the blur.
 */
export function PermissionLock({ title, permission, isSmall = false, children }) {
  return (
    <div className={`${styles.permLock}${isSmall ? ` ${styles.permLockSmall}` : ""}`}>
      <div className={styles.permLockContent} aria-hidden="true" inert>
        {children}
      </div>
      <div className={styles.permLockNote}>
        <span aria-hidden="true">
          <Lock size={isSmall ? 15 : 20} />
        </span>
        <strong>{title}</strong>
        <p>
          An administrator can give you the permission “{permission}” in Team.
        </p>
      </div>
    </div>
  );
}
