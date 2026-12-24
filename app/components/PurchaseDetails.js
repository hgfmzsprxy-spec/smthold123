"use client";

import { ArrowRight, Check, Copy, Download, FileText, KeyRound, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { getOrderPageUrl, getPurchaseStatus } from "../../lib/purchase-status";
import { artwork } from "./BestSellersShowcase";
import styles from "./PurchaseDetails.module.css";

const TIME_FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

export function formatMoney(amount, currency) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

// Komerza names the payment provider, customers know the method.
const GATEWAYS = { shopify: "Card", stripe: "Card", creditcard: "Card" };

export function formatGateway(gateway) {
  if (/^pay_?pal/i.test(gateway)) return "PayPal";
  const words = gateway.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return GATEWAYS[gateway.toLowerCase()] || words.charAt(0).toUpperCase() + words.slice(1);
}

export function formatItem({ name, variant, quantity }) {
  return `${name}${variant ? ` / ${variant}` : ""}${quantity > 1 ? ` × ${quantity}` : ""}`;
}

/** The same as text on the page, with the variant in a darker tone. */
export function ItemName({ item: { name, variant, quantity } }) {
  return (
    <>
      {name}
      {variant ? (
        <span className={styles.variant}>
          {" "}
          <i>/</i> {variant}
        </span>
      ) : null}
      {quantity > 1 ? ` × ${quantity}` : null}
    </>
  );
}

function CopyButton({ text, label, className = styles.copy, children = null }) {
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
    <button type="button" className={className} onClick={copy} aria-label={isCopied ? "Copied" : label}>
      {isCopied ? <Check size={15} strokeWidth={2.6} /> : <Copy size={15} />}
      {children && isCopied ? "Copied" : children}
    </button>
  );
}

function Delivery({ item, orderId }) {
  const Icon = item.isKey ? KeyRound : FileText;
  return (
    <li className={styles.delivery}>
      <Icon size={17} aria-hidden="true" />
      <code>{item.content}</code>
      {item.isFile ? (
        <a className={styles.main} href={getOrderPageUrl(orderId)} target="_blank" rel="noreferrer">
          <Download size={15} aria-hidden="true" />
          Download
        </a>
      ) : (
        <CopyButton text={item.content} label={item.isKey ? "Copy key" : "Copy text"} className={styles.main}>
          Copy
        </CopyButton>
      )}
    </li>
  );
}

/** A delivered product with its artwork. `deliveries` is missing until the order details are loaded. */
function ProductCard({ product, orderId, email, error, onRetry }) {
  const { name, variant, slug, deliveries } = product;

  let content = <p className={styles.muted}>Sent to {email}.</p>;
  if (error) {
    content = (
      <p className={styles.muted} role="alert">
        {error}{" "}
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      </p>
    );
  } else if (!deliveries) {
    content = <div className={styles.loading} role="status" aria-label="Loading your product" />;
  } else if (deliveries.length) {
    content = (
      <ul>
        {deliveries.map((item) => (
          <Delivery key={item.id} item={item} orderId={orderId} />
        ))}
      </ul>
    );
  }

  return (
    <section className={styles.product}>
      {artwork[slug] ? (
        <div className={styles.cover} aria-hidden="true">
          <img src={`/images/best-sellers/${slug}.webp`} alt="" />
          <img src={`/images/best-sellers/logos/${slug}.webp`} alt="" style={{ "--logo-scale": artwork[slug].logoScale }} />
        </div>
      ) : null}
      <div className={styles.productBody}>
        <header>
          <div>
            <h3>{name}</h3>
            {variant ? <p className={styles.muted}>{variant}</p> : null}
          </div>
          <span className={styles.done}>
            <Check size={13} strokeWidth={3} aria-hidden="true" />
            Paid and delivered
          </span>
        </header>
        {content}
        {deliveries?.some((item) => item.isKey) ? (
          <Link className={styles.redeem} href="/account/keys">
            Redeem key
            <ArrowRight size={15} strokeWidth={2.4} aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </section>
  );
}

/**
 * The product, price and payment data of one order.
 * `removal` (see useRemoval in AccountPage) takes an expired order off the list.
 * `order` can be the short version from the list; `details` adds the delivered product and is null while loading.
 */
export default function PurchaseDetails({ order, details, error, onRetry, removal }) {
  const status = getPurchaseStatus(order.status);
  const money = (amount) => formatMoney(amount, order.currency);

  const sums = (details?.items || order.items).map((item) => [<ItemName key="name" item={item} />, money(item.total)]);
  if (details?.coupon) sums.push([`Discount ${details.coupon.code}`.trim(), `-${money(details.coupon.amount)}`]);
  if (details?.adjustment > 0) sums.push(["Fees and tax", money(details.adjustment)]);
  if (details?.adjustment < 0) sums.push([formatGateway(order.gateway) === "PayPal" ? "PayPal discount" : "Other discounts", `-${money(-details.adjustment)}`]);

  const facts = [
    ["Payment", formatGateway(order.gateway) || "Not chosen yet"],
    ["Date", TIME_FORMAT.format(new Date(order.date))],
    ["E-mail", details?.email || ""],
  ].filter(([, value]) => value);

  return (
    <div className={styles.details}>
      {order.status === "Delivered" ? (
        (details?.products || order.items).map((product, index) => (
          <ProductCard
            key={index}
            product={product}
            orderId={order.id}
            email={details?.email}
            error={error}
            onRetry={onRetry}
          />
        ))
      ) : (
        <div className={styles.notice}>
          <p aria-live="polite">{status.text}</p>
          {status.canPay ? (
            <a className={styles.main} href={getOrderPageUrl(order.id)}>
              Finish payment
              <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
            </a>
          ) : null}
          {status.canRemove ? (
            <button type="button" className={styles.remove} onClick={removal.remove} disabled={removal.isBusy}>
              <Trash2 size={15} aria-hidden="true" />
              {removal.isBusy ? "Removing..." : "Remove"}
            </button>
          ) : null}
          {removal.error ? <p role="alert">{removal.error}</p> : null}
        </div>
      )}

      <dl className={styles.sums}>
        {sums.map(([name, value], index) => (
          <div key={index}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div className={styles.total}>
          <dt>Total</dt>
          <dd>{money(order.amount)}</dd>
        </div>
      </dl>

      <dl className={styles.facts}>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div>
          <dt>Order ID</dt>
          <dd className={styles.orderId}>
            {order.id}
            <CopyButton text={order.id} label="Copy order ID" />
          </dd>
        </div>
      </dl>

      <p className={styles.help}>
        Something wrong? <a href={DISCORD_INVITE_URL}>Contact support</a> and give the order ID.
      </p>
    </div>
  );
}
