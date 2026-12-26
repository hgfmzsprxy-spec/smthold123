"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import styles from "./BestSellersShowcase.module.css";

// `focus` is the horizontal point of the artwork (in %) that stays centred while a card is collapsed.
// Keep it between 40 and 60, otherwise the artwork no longer covers the whole open card.
// `logo` is the width (px) of the product logo in an open card; products without one show their title as text.
export const artwork = {
  "fortnite-private": { title: ["Fortnite", "Private"], focus: 53, logo: 205, logoScale: 0.76 },
  "rob-run": { title: ["Rob Run", "External"], focus: 50, logo: 215, logoScale: 0.95 },
  "call-of-duty": { title: ["Call of Duty", "External"], focus: 49, logo: 225 },
  "apex-legends": { title: ["Apex", "Legends"], focus: 51, logo: 140, logoScale: 0.72 },
  "arc-raiders": { title: ["Arc", "Raiders"], focus: 50, logo: 160, logoScale: 0.86, badge: "NEW" },
  "permanent-spoofer": { title: ["Spoofer", "Permanent"], focus: 40, logo: 205, logoScale: 0.68, badge: "BEST SELLER" },
  "temporary-spoofer": { title: ["Spoofer", "Temporary"], focus: 40, logo: 205, logoScale: 0.68 },
};

function statusTone(status) {
  const value = status.toLowerCase();
  if (value === "updated" || value === "undetected" || value === "active") return styles.statusOk;
  if (value === "detected") return styles.statusBad;
  return styles.statusWarn;
}

function ShowcaseCard({ product, index, active, status, onActivate }) {
  const press = useRef(null);
  const art = artwork[product.slug] || { title: [product.name], focus: 50 };
  const [first, second] = art.title;
  const name = art.logo ? (
    <img className={styles.logo} src={`/images/best-sellers/logos/${product.slug}.webp`} alt="" draggable={false} />
  ) : (
    <>
      {first}
      {second ? <em>{second}</em> : null}
    </>
  );

  return (
    <li className={`${styles.card} ${active ? styles.active : ""}`} style={{ "--focus": art.focus, "--logo": `${art.logo || 0}px` }}>
      {/* The scroll-reveal hook adds classes to this node, so its className must stay constant. */}
      <Link
        className={styles.link}
        href={`/product/${product.slug}`}
        aria-label={`${product.name}, from ${product.price}`}
        data-reveal
        draggable={false}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") onActivate();
        }}
        onPointerDown={(event) => {
          press.current = { touch: event.pointerType !== "mouse", wasActive: active };
        }}
        onFocus={onActivate}
        onClick={(event) => {
          // On touch the first tap opens the card and the second one follows the link.
          const { touch, wasActive } = press.current || {};
          press.current = null;
          if (touch && !wasActive) {
            event.preventDefault();
            onActivate();
          }
        }}
      >
        <img className={styles.art} src={`/images/best-sellers/${product.slug}.webp`} alt="" draggable={false} />
        <span className={styles.shade} />
        <span className={styles.index}>{String(index + 1).padStart(2, "0")}</span>
        {art.badge ? <span className={styles.badge}>{art.badge}</span> : null}

        <span className={styles.collapsedTitle}>
          {name}
        </span>

        <span className={styles.details}>
          {status ? (
            <span className={`${styles.status} ${statusTone(status)}`}>
              <i />
              {status}
            </span>
          ) : null}
          <span className={styles.title}>
            {name}
          </span>
          <span className={styles.footer}>
            <span className={styles.price}>
              <small>From</small>
              <strong>{product.price}</strong>
            </span>
            <span className={styles.go}>
              <ArrowRight size={20} strokeWidth={2.2} />
            </span>
          </span>
        </span>
      </Link>
    </li>
  );
}

export default function BestSellersShowcase({ products }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [statuses, setStatuses] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/loader-current-status", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : { rows: [] }))
      .then(({ rows }) => {
        setStatuses(Object.fromEntries((rows || []).map((row) => [row.productSlug, row.status])));
      })
      .catch(() => {}); // Without a live status the pill is simply not shown.
    return () => controller.abort();
  }, []);

  return (
    <section className={`section ${styles.section}`} id="best-sellers" data-reveal-group data-reveal-base="60">
      <div className="container">
        <div className={styles.head} data-reveal>
          <h2>
            Best Sellers
            <span>Right Now.</span>
          </h2>
          <p>The products our customers pick most, with their current status shown live.</p>
        </div>

        <div className={styles.viewport}>
          <ul className={styles.row}>
            {products.map((product, index) => (
              <ShowcaseCard
                key={product.slug}
                product={product}
                index={index}
                active={index === activeIndex}
                status={statuses[product.slug]}
                onActivate={() => setActiveIndex(index)}
              />
            ))}
          </ul>
        </div>

        <div className={styles.bottom} data-reveal>
          <button
            className={styles.browse}
            type="button"
            onClick={() => document.getElementById("home-products")?.scrollIntoView({ behavior: "smooth" })}
          >
            Browse All Products
            <span>{products.length}</span>
            <ArrowRight size={16} strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </section>
  );
}
