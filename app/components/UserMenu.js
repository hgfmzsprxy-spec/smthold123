"use client";

import { ChevronRight, KeyRound, LayoutGrid, LogOut, MessageCircle, ReceiptText, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { useSignOut } from "../../lib/use-auth-user";
import { useHoverMenu } from "../../lib/use-hover-menu";
import { readProfile } from "../../lib/user-profile";
import UserAvatar from "./UserAvatar";
import styles from "./UserMenu.module.css";

const GROUPS = [
  [
    { href: "/account", label: "Dashboard", icon: LayoutGrid },
    { href: "/account/keys", label: "My keys", icon: KeyRound },
    { href: "/account/purchases", label: "Purchases", icon: ReceiptText },
  ],
  [
    { href: DISCORD_INVITE_URL, label: "Support", icon: MessageCircle },
    { href: "/account/settings", label: "Settings", icon: Settings },
  ],
];

/** The same picture before React runs, filled in by FirstPaintScript. */
export function UserMenuPreview() {
  return (
    <Link className={styles.preview} href="/account" aria-label="Account">
      <span className={styles.picture} />
      <i className={styles.online} />
    </Link>
  );
}

/** The round picture of the signed-in user in the navbar, with the menu that drops down from it. */
export default function UserMenu({ user }) {
  const pathname = usePathname();
  const signOut = useSignOut();
  const { isOpen, close, rootProps, triggerProps } = useHoverMenu();
  const profile = readProfile(user);

  return (
    <li {...rootProps} className={styles.root}>
      <button
        {...triggerProps}
        className={styles.trigger}
        aria-controls="user-menu"
        aria-label={`Account menu of ${profile.name}, online`}
      >
        <UserAvatar profile={profile} className={styles.picture} />
        <i className={styles.online} />
      </button>

      {isOpen ? (
        <div id="user-menu" className={styles.menu}>
          <Link className={styles.person} href="/account/settings" onClick={close}>
            <UserAvatar profile={profile} className={styles.avatar} />
            <span>
              <strong>{profile.name}</strong>
              <small>View profile</small>
            </span>
            <ChevronRight size={19} strokeWidth={1.8} aria-hidden="true" />
          </Link>

          {GROUPS.map((items, index) => (
            <ul key={index}>
              {items.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    className={styles.item}
                    href={href}
                    onClick={close}
                    aria-current={href === pathname ? "page" : undefined}
                    {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                  >
                    <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}

          <button type="button" className={`${styles.item} ${styles.signOut}`} onClick={signOut}>
            <LogOut size={17} strokeWidth={1.8} aria-hidden="true" />
            Sign out
          </button>
        </div>
      ) : null}
    </li>
  );
}
