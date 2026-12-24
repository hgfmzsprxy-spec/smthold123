"use client";

import { ArrowRight, ArrowUpRight, Globe, Mail, Star } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { showHolidayCalendar, showPackDrop } from "../../lib/pack-events";
import { usePackState } from "../../lib/pack-state";
import { getCalendarSeason } from "../../lib/packs-config";
import { SHOP_PRODUCTS } from "../../lib/shop-products";
import { useAuthUser } from "../../lib/use-auth-user";
import styles from "./SiteFooter.module.css";

const CONTACT_EMAIL = "admin@phantom-cheats.com";
const REVIEW_MS = 5500;
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

// `look`: how the coloured logo becomes a light one on the dark bar, see .payments in the styles.
const PAYMENTS = [
  { id: "visa", label: "Visa", look: "white" },
  { id: "mastercard", label: "Mastercard", look: "circles" },
  { id: "paypal", label: "PayPal", look: "mark", text: "PayPal" },
  { id: "googlepay", label: "Google Pay", look: "black" },
  { id: "applepay", label: "Apple Pay", look: "white" },
  { id: "usdc", label: "Crypto", look: "coin", text: "Crypto" },
];

let summaryRequest = null;

/** The newest reviews and the overall score, loaded once per visit. */
function useReviewSummary() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let isMounted = true;
    summaryRequest ??= fetch("/api/reviews/latest").then((response) => {
      if (!response.ok) throw new Error(`Reviews failed with status ${response.status}`);
      return response.json();
    });
    summaryRequest
      .then((data) => {
        if (isMounted) setSummary(data);
      })
      .catch(() => {
        summaryRequest = null; // Try again on the next page; the footer works without reviews.
      });
    return () => {
      isMounted = false;
    };
  }, []);

  return summary;
}

function Stars({ rating }) {
  return (
    <span className={styles.stars} role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={13} data-on={star <= rating || undefined} aria-hidden="true" />
      ))}
    </span>
  );
}

function Reviews({ summary }) {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const reviews = summary?.latest || [];
  const count = reviews.length;

  useEffect(() => {
    if (isPaused || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setTimeout(() => setCurrent((current + 1) % count), REVIEW_MS);
    return () => clearTimeout(timer);
  }, [count, current, isPaused]);

  return (
    <section
      className={styles.reviews}
      aria-label="Latest reviews"
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <header>
        <h3>Latest from our customers</h3>
        {summary?.averageRating ? (
          <p>
            <Star size={13} data-on aria-hidden="true" />
            <strong>{summary.averageRating}</strong> {summary.reviewCount} reviews
          </p>
        ) : null}
      </header>

      <div className={styles.slides}>
        {reviews.map((review, index) => (
          <figure key={review.id} data-current={index === current || undefined} aria-hidden={index !== current}>
            <Stars rating={review.rating} />
            <blockquote>{review.text}</blockquote>
            <figcaption>
              <img src={review.avatarUrl} alt="" width={36} height={36} loading="lazy" />
              <span>
                <strong>{review.username}</strong>
                <small>{DATE_FORMAT.format(new Date(`${review.date}T00:00:00Z`))}</small>
              </span>
              <em>From MyVouches</em>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className={styles.reviewsFoot}>
        <span className={styles.dots}>
          {reviews.map((review, index) => (
            <button
              key={review.id}
              type="button"
              aria-label={`Show review ${index + 1}`}
              aria-current={index === current || undefined}
              onClick={() => setCurrent(index)}
            />
          ))}
        </span>
        <Link className={styles.more} href="/reviews">
          Read all reviews
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/** The name in huge letters; the lower part lies behind the blurred bar. */
function Wordmark() {
  return (
    <svg className={styles.word} viewBox="0 0 1280 90" aria-hidden="true">
      <defs>
        <linearGradient id="footer-word" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.115" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.045" />
        </linearGradient>
      </defs>
      <text x="0" y="118" textLength="1280" lengthAdjust="spacingAndGlyphs" fill="url(#footer-word)">
        phantom-cheats
      </text>
    </svg>
  );
}

function Column({ title, children }) {
  return (
    <nav className={styles.column} aria-label={title}>
      <h3>{title}</h3>
      <ul>{children}</ul>
    </nav>
  );
}

export default function SiteFooter() {
  const { user } = useAuthUser();
  const packs = usePackState();
  const summary = useReviewSummary();

  return (
    <footer className={`footer ${styles.footer}`}>
      <div className={`container ${styles.top}`}>
        <div className={styles.about} data-reveal>
          <Link className={styles.logo} href="/">
            <img src="/images/phantom-cheats-header.png" alt="phantom-cheats.com" width={1440} height={198} />
          </Link>
          <p>
            Private cheats and spoofers, built by our own developer team, delivered instantly and backed by support around
            the clock.
          </p>
          <dl>
            <div>
              <dt>Products available</dt>
              <dd>{SHOP_PRODUCTS.length}</dd>
            </div>
            <div>
              <dt>{summary ? `From ${summary.reviewCount} reviews` : "Average rating"}</dt>
              <dd>
                {summary?.averageRating || "–"}
                <Star size={17} data-on aria-hidden="true" />
              </dd>
            </div>
            <div>
              <dt>Support, every day</dt>
              <dd>24/7</dd>
            </div>
          </dl>
        </div>

        <div data-reveal>
          <Reviews summary={summary} />
        </div>
      </div>

      <div className={`container ${styles.links}`} data-reveal>
        <nav className={`${styles.column} ${styles.products}`} aria-label="Our products">
          <h3>Our products</h3>
          <ul>
            {SHOP_PRODUCTS.map(({ slug, name, icon }) => (
              <li key={slug}>
                <Link href={`/product/${slug}`}>
                  <img src={`/images/guide-icons/${icon}.png`} alt="" width={20} height={20} loading="lazy" />
                  {name}
                </Link>
              </li>
            ))}
          </ul>
          <a className={styles.more} href="/#home-products">
            Browse the store
            <ArrowRight size={14} aria-hidden="true" />
          </a>
        </nav>

        <Column title="Explore">
          <li>
            <a href="/#home-products">Shop</a>
          </li>
          <li>
            <Link href="/loader">Loader</Link>
          </li>
          <li>
            <Link href="/reviews">Customer reviews</Link>
          </li>
          {packs?.enabled ? (
            <li>
              <button type="button" onClick={() => (getCalendarSeason() ? showHolidayCalendar() : showPackDrop())}>
                Daily gifts
              </button>
            </li>
          ) : null}
        </Column>

        <Column title="Quick links">
          <li>{user ? <Link href="/account">Dashboard</Link> : <Link href="/login">Sign in</Link>}</li>
          <li>
            <Link href="/guide">Setup guide</Link>
          </li>
          <li>
            <Link href="/windows">Windows versions</Link>
          </li>
          <li>
            <Link href="/resell-program">Reseller program</Link>
          </li>
          <li>
            <a href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">
              Discord
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          </li>
        </Column>

        {/* Plain links: on /terms itself only these tell the page that the tab in the address changed. */}
        <Column title="Information">
          <li>
            <a href="/terms#rules">Terms & Conditions</a>
          </li>
          <li>
            <a href="/terms#privacy-policy">Refunds & Privacy Policy</a>
          </li>
          <li>
            <a href="/terms#dmca">DMCA Policy</a>
          </li>
        </Column>
      </div>

      <div className="container">
        <Wordmark />
      </div>

      <div className={styles.bar}>
        <div className="container">
          <p>
            <span suppressHydrationWarning>© {new Date().getFullYear()} phantom-cheats.com</span>
            <span>
              <Globe size={13} aria-hidden="true" />
              USD
            </span>
            <a href={`mailto:${CONTACT_EMAIL}`}>
              <Mail size={13} aria-hidden="true" />
              {CONTACT_EMAIL}
            </a>
          </p>
          <ul className={styles.payments} aria-label="Payment methods">
            {PAYMENTS.map(({ id, label, look, text }) => (
              <li key={id} data-look={look} title={label}>
                <img src={`/images/payment-methods/${id}.svg`} alt={text ? "" : label} />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
