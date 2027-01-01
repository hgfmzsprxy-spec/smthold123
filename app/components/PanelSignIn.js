"use client";

import { Check, ChevronDown, ChevronLeft, LogOut, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { LOGIN_GUEST_FAQ_ITEMS } from "../../lib/login-faq";
import { CloudflareTurnstileWidget } from "./CloudflareTurnstileWidget";
import { SkeletonBlock } from "./Skeleton";
import styles from "./PanelTheme.module.css";

const PANELS = {
  admin: { name: "Admin Panel", text: "Management panel for applications, licenses, and delivery packages." },
  resell: { name: "Reseller Panel", text: "Manage applications, licenses, and balance with your Discord reseller account." },
};

function DiscordMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057.1 18.08.12 18.1.143 18.115a19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

function Checkbox({ checked, disabled, onChange, children }) {
  return (
    <label className={`checkout-terms${checked ? " is-checked" : ""} ${styles.signInCheck}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span className="checkout-terms-box" aria-hidden="true">
        {checked ? <Check size={14} strokeWidth={3} /> : null}
      </span>
      <span className="checkout-terms-text">{children}</span>
    </label>
  );
}

function Questions() {
  const [openIndex, setOpenIndex] = useState(-1);
  return (
    <div className={styles.signInFaq}>
      {LOGIN_GUEST_FAQ_ITEMS.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div key={item.q} data-open={isOpen || undefined}>
            <button type="button" aria-expanded={isOpen} onClick={() => setOpenIndex(isOpen ? -1 : index)}>
              {item.q}
              <ChevronDown size={16} aria-hidden="true" />
            </button>
            <div>
              <p>{item.a}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The login screen of both panels: what to do on the left, the brand on the right, the theme in the corner. */
export function PanelSignIn({ panel, theme, onThemeToggle, children, className = "" }) {
  const isLight = theme === "light";
  return (
    <div className={`${styles.signIn} ${className}`}>
      <div className={styles.signInSide}>
        <a className={styles.signInBack} href="/">
          <ChevronLeft size={18} aria-hidden="true" />
          Back to website
        </a>
        <div className={styles.signInBody}>{children}</div>
      </div>
      <div className={styles.signInBrand}>
        <i className={styles.signInGrid} aria-hidden="true" />
        <i className={styles.signInGrid} aria-hidden="true" />
        <div>
          <img src="/images/phantom-cheats-header.png" alt="phantom-cheats.com" />
          <strong>{PANELS[panel].name}</strong>
          <p>{PANELS[panel].text}</p>
        </div>
      </div>
      {onThemeToggle ? (
        <button
          type="button"
          className={styles.signInTheme}
          aria-label={isLight ? "Switch to dark theme" : "Switch to light theme"}
          title={isLight ? "Dark" : "Light"}
          onClick={() => onThemeToggle(!isLight)}
        >
          {isLight ? <Moon size={22} /> : <Sun size={22} />}
        </button>
      ) : null}
    </div>
  );
}

/** Discord is the only way in, so the form is the check, the consent and one button. */
export function SignInForm({
  description,
  busyLabel = "",
  verifyStatus,
  onVerify,
  isTermsAccepted,
  onTermsChange,
  isRemembered,
  onRememberChange,
  onLogin,
  error,
  children,
}) {
  const isBusy = Boolean(busyLabel);
  const missing = !isTermsAccepted ? "Accept Terms of Service to continue" : verifyStatus !== "success" ? "Complete Cloudflare verification to continue" : "";
  return (
    <>
      <h1>Sign In</h1>
      <p className={styles.signInLead}>{description}</p>
      <CloudflareTurnstileWidget status={verifyStatus} onStart={onVerify} disabled={isBusy} className="checkout-turnstile" />
      <button type="button" className={styles.signInButton} disabled={isBusy || Boolean(missing)} title={missing || undefined} onClick={onLogin}>
        {isBusy ? (
          busyLabel
        ) : (
          <>
            <DiscordMark />
            Sign in with Discord
          </>
        )}
      </button>
      <div className={styles.signInChecks}>
        <Checkbox checked={isTermsAccepted} disabled={isBusy} onChange={onTermsChange}>
          I agree to the{" "}
          <Link href="/terms" target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
            Terms of Service
          </Link>
        </Checkbox>
        <Checkbox checked={isRemembered} disabled={isBusy} onChange={onRememberChange}>
          Keep me logged in
        </Checkbox>
      </div>
      {error ? (
        <p className={styles.signInError} role="alert">
          {error}
        </p>
      ) : null}
      {children}
      <p className={styles.signInHelp}>
        Trouble signing in?{" "}
        <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer">
          Contact support
        </a>
      </p>
      <Questions />
    </>
  );
}

/** Signed in with Discord, but not allowed in here. */
export function SignInDenied({ message, onLogout }) {
  return (
    <>
      <h1>Access denied</h1>
      <p className={styles.signInLead}>{message}</p>
      <button type="button" className={styles.signInButton} onClick={onLogout}>
        <LogOut size={16} aria-hidden="true" />
        Use another account
      </button>
      <p className={styles.signInHelp}>
        Should you have access?{" "}
        <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer">
          Contact support
        </a>
      </p>
    </>
  );
}

/** The same screen while it is not yet clear whether someone is signed in. */
export function SignInSkeleton({ panel, className }) {
  return (
    <PanelSignIn panel={panel} className={className}>
      <div role="status" aria-label="Loading">
        <SkeletonBlock style={{ width: 96, height: 24, margin: "4px 0" }} />
        <SkeletonBlock style={{ width: "72%", height: 14, margin: "10px 0 32px" }} />
        <SkeletonBlock style={{ height: 44 }} />
        <SkeletonBlock style={{ height: 44, marginTop: 12 }} />
        <SkeletonBlock style={{ width: "50%", height: 18, margin: "22px 0 13px" }} />
        <SkeletonBlock style={{ width: "36%", height: 18 }} />
        <SkeletonBlock style={{ width: "52%", height: 14, margin: "24px 0 31px" }} />
        <div className={styles.signInFaq} style={{ marginTop: 0 }}>
          {["34%", "58%", "32%"].map((width) => (
            <div key={width}>
              <section>
                <SkeletonBlock style={{ width, height: 13, margin: "15px 0" }} />
              </section>
            </div>
          ))}
        </div>
      </div>
    </PanelSignIn>
  );
}
