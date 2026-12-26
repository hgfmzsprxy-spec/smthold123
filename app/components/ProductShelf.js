"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { artwork } from "./BestSellersShowcase";
import ShelfNote from "./ShelfNote";
import SnowCap from "./SnowCap";
import styles from "./ProductShelf.module.css";

function statusTone(status) {
  const value = status.toLowerCase();
  if (value === "updated" || value === "undetected" || value === "active") return "";
  return value === "detected" ? styles.statusBad : styles.statusWarn;
}

function ShelfCard({ product, statuses, snowCap }) {
  const art = artwork[product.slug] || {};
  // A card can group several products; by default it stands for the single product it links to.
  const slugs = product.productSlugs || [product.slug];
  const status = statuses[product.slug];

  return (
    // The scroll-reveal hook adds classes to this node, so its className must stay constant.
    <article className="best-product-card">
      <div className={styles.frame}>
        <Link className={styles.card} href={`/product/${product.slug}`} aria-label={`${product.name}, from ${product.price}`}>
          <img className={styles.art} src={`/images/best-sellers/${product.slug}.webp`} alt="" loading="lazy" draggable={false} />
          <span className={styles.shade} />
          {art.badge ? <span className={styles.badge}>{art.badge}</span> : null}

          <span className={styles.info}>
            {art.logo ? (
              <img
                className={styles.logo}
                style={{ "--logo": `${art.logo}px`, "--logo-scale": art.logoScale || 1 }}
                src={`/images/best-sellers/logos/${product.slug}.webp`}
                alt=""
                loading="lazy"
                draggable={false}
              />
            ) : (
              <strong className={styles.name}>{product.name}</strong>
            )}
            <span className={styles.price}>
              <small>From</small>
              <strong>{product.price}</strong>
              {product.crossedPrice ? <s>{product.crossedPrice}</s> : null}
            </span>
          </span>

          <span className={styles.more}>
            <span className={styles.stats}>
              {status ? (
                <span className={`${styles.status} ${statusTone(status)}`}>
                  <i />
                  {status}
                </span>
              ) : null}
              <span className={styles.count}>
                {slugs.length} {slugs.length === 1 ? "product" : "products"}
              </span>
            </span>
            <span className={styles.button}>
              View Cheats
              <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
            </span>
          </span>
        </Link>
        <SnowCap className={styles.snow} variant={snowCap} />
      </div>
    </article>
  );
}

export default function ProductShelf({ products }) {
  const [statuses, setStatuses] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/loader-current-status", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : { rows: [] }))
      .then(({ rows }) => {
        setStatuses(Object.fromEntries((rows || []).map((row) => [row.productSlug, row.status])));
      })
      .catch(() => {}); // Without a live status the status pill is simply not shown.
    return () => controller.abort();
  }, []);

  return (
    <div className={styles.grid} data-reveal-group data-reveal-base="130">
      {products.map((product, index) => (
        <ShelfCard key={product.slug} product={product} statuses={statuses} snowCap={index} />
      ))}
      {/* Wide or as narrow as a product, whichever fills the last row. */}
      <ShelfNote narrowCap={products.length % 2 ? products.length : null} />
    </div>
  );
}