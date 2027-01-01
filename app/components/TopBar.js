"use client";

import { Menu, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { useAuthUser, useIsClient } from "../../lib/use-auth-user";
import HolidayCalendar from "./HolidayCalendar";
import { NavGlide } from "./motion";
import styles from "./TopBar.module.css";
import UserMenu, { UserMenuPreview } from "./UserMenu";

// `key` is what each page passes as `active`.
const LINKS = [
  { key: "home", href: "/", label: "Home" },
  { key: "loader", href: "/loader", label: "Loader" },
  { key: "reviews", href: "/reviews", label: "Reviews" },
  { key: "support", href: DISCORD_INVITE_URL, label: "Support", newTab: true },
  { key: "account", href: "/account", label: "Dashboard", needsUser: true },
];

/** The bar at the top of every store page: pages, gift, cart and account. */
export default function TopBar({ active, cartCount }) {
  const pathname = usePathname();
  const isClient = useIsClient();
  const { user } = useAuthUser();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => setIsMenuOpen(false), [pathname]);

  return (
    <header className={styles.wrap} data-topbar>
      <div className={`container ${styles.container}`}>
        <nav className={styles.bar} data-edge={pathname.startsWith("/product/") || undefined} aria-label="Main">
          <Link className={styles.logo} href="/" aria-label="phantom-cheats.com home">
            <img src="/images/phantom-cheats-header.png" alt="" />
          </Link>

          <ul id="main-links" className={styles.links} data-open={isMenuOpen || undefined}>
            {LINKS.filter(({ needsUser }) => !needsUser || user || !isClient).map(({ key, href, label, newTab, needsUser }) => (
              <li key={key} className={needsUser && !isClient ? styles.firstUser : undefined}>
                <Link
                  href={href}
                  aria-current={active === key ? "page" : undefined}
                  {...(newTab ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {label}
                </Link>
              </li>
            ))}
            <NavGlide
              as="li"
              items={`.${styles.links} a`}
              active={`.${styles.links} a[aria-current]`}
              current={active}
              memory="topbar"
              activeClass={styles.marker}
              hoverClass={styles.hover}
            />
          </ul>

          <ul className={styles.actions}>
            <HolidayCalendar />
            <li>
              <Link className={styles.cart} href="/cart" aria-label={`Cart with ${cartCount} products`}>
                <ShoppingCart size={18} strokeWidth={2} aria-hidden="true" />
                <span key={cartCount} className={styles.count}>
                  {cartCount}
                </span>
              </Link>
            </li>
            {!isClient ? (
              <>
                <li className={styles.firstUser}>
                  <UserMenuPreview />
                </li>
                <li className={styles.firstGuest}>
                  <Link className={styles.signIn} href="/login">
                    Sign in
                  </Link>
                </li>
              </>
            ) : user ? (
              <UserMenu user={user} />
            ) : (
              <li>
                <Link className={styles.signIn} href="/login">
                  Sign in
                </Link>
              </li>
            )}
            <li className={styles.burger}>
              <button
                type="button"
                className={styles.round}
                aria-expanded={isMenuOpen}
                aria-controls="main-links"
                aria-label={isMenuOpen ? "Close menu" : "Open menu"}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
