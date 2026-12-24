"use client";

import { ArrowRight, Check, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  KOMERZA_COUPON_MAX_LENGTH,
  persistCheckoutCoupon,
  persistCheckoutEmail,
  readCheckoutEmail,
  startKomerzaCheckout,
} from "../../lib/komerza";
import { findGift, readDefaultCoupon } from "../../lib/pack-discount";
import { useAuthUser } from "../../lib/use-auth-user";
import { useDialog } from "../../lib/use-dialog";
import { artwork } from "./BestSellersShowcase";
import styles from "./CheckoutDialog.module.css";

const PAYPAL_PERCENT = 10;
// Every method is paid on the hosted checkout of Komerza, which asks for the method itself: it cannot be passed on.
const METHODS = [
  { id: "card", label: "Credit/Debit Card", icons: ["visa", "mastercard", "googlepay", "applepay"] },
  { id: "paypal", label: "PayPal", icons: ["paypal"], badge: `-${PAYPAL_PERCENT}%` },
  { id: "crypto", label: "Crypto", icons: ["usdc"] },
];

const BENEFITS = ["Instant delivery", "24/7 support", "Easy setup guide", "Secure payment"];

const NO_ERROR = { field: "", text: "" };

const isEmail = (value) => /^\S+@\S+\.\S+$/.test(value);
const percentOf = (amount, percent) => Math.round(amount * percent) / 100;

/** "4.99 USD" → a number and a function that writes amounts the same way. */
function readPrice(price) {
  const [amount, ...currency] = String(price || "").trim().split(/\s+/);
  const value = Number(amount.replace(",", ".")) || 0;
  return { value, format: (sum) => [sum.toFixed(2), ...currency].join(" ") };
}

/** Checkout for one product on its store page. Mount it to open it. */
export default function CheckoutDialog({ product, variant, onClose }) {
  const { user } = useAuthUser();
  const [method, setMethod] = useState("card");
  const [typedEmail, setTypedEmail] = useState(null);
  const [coupon, setCoupon] = useState(readDefaultCoupon);
  const [hasAccepted, setHasAccepted] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState(NO_ERROR);
  const dialog = useDialog(close);

  const email = typedEmail ?? (readCheckoutEmail() || user?.email || "");
  const code = coupon.trim();

  const price = readPrice(variant.price);
  const gift = findGift(code);
  const giftAmount = gift ? percentOf(price.value, gift.percent) : 0;
  const payPalAmount = method === "paypal" ? percentOf(price.value, PAYPAL_PERCENT) : 0;
  const discount = Math.max(giftAmount, payPalAmount);
  const discountName = giftAmount >= payPalAmount ? `Gift -${gift?.percent}%` : `PayPal -${PAYPAL_PERCENT}%`;


  // Coming back from the payment page can restore this one exactly as it was left.
  useEffect(() => {
    const handleReturn = (event) => event.persisted && setIsPaying(false);
    window.addEventListener("pageshow", handleReturn);
    return () => window.removeEventListener("pageshow", handleReturn);
  }, []);

  function close() {
    if (!isPaying) onClose();
  }

  function showError(field, text) {
    setError({ field, text });
    dialog.ref.current?.querySelector(`[name="${field}"]`)?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isPaying) return;
    if (!isEmail(email.trim())) return showError("email", "Enter a valid e-mail address.");
    if (!hasAccepted) return showError("terms", "Accept the Terms of Service to continue.");

    setError(NO_ERROR);
    setIsPaying(true);
    persistCheckoutEmail(email);
    persistCheckoutCoupon(code);

    try {
      await startKomerzaCheckout({
        items: [{ slug: product.slug, name: product.name, variant: variant.label, quantity: 1 }],
        email,
        couponCode: code,
      });
      // The payment page is loading now, so the button stays busy.
    } catch (failure) {
      setError({ field: "", text: failure?.message || "The payment could not be opened. Please try again." });
      setIsPaying(false);
    }
  }

  return createPortal(
    <div className={styles.overlay} onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <div {...dialog} className={styles.dialog} aria-labelledby="checkout-title">
        <aside className={styles.order}>
          {product.image ? <img className={styles.art} src={product.image} alt="" /> : null}
          <div className={styles.orderBody}>
            <h3>
              {artwork[product.slug] ? (
                <img src={`/images/best-sellers/logos/${product.slug}.webp`} alt={product.name} />
              ) : (
                product.name
              )}
            </h3>
            <p className={styles.duration}>{variant.label}</p>
            <ul className={styles.benefits}>
              {BENEFITS.map((benefit) => (
                <li key={benefit}>
                  <Check size={16} strokeWidth={2.6} aria-hidden="true" />
                  {benefit}
                </li>
              ))}
            </ul>
            <dl className={styles.sums} aria-live="polite">
              <div>
                <dt>Price</dt>
                <dd>{price.format(price.value)}</dd>
              </div>
              {discount > 0 ? (
                <div className={styles.discount}>
                  <dt>{discountName}</dt>
                  <dd>-{price.format(discount)}</dd>
                </div>
              ) : null}
              <div className={styles.total}>
                <dt>Total</dt>
                <dd>{price.format(Math.max(0, price.value - discount))}</dd>
              </div>
            </dl>
          </div>
        </aside>

        <form className={styles.form} onSubmit={handleSubmit} onChange={() => setError(NO_ERROR)} noValidate>
          <header className={styles.header}>
            <h2 id="checkout-title">Complete purchase</h2>
            <button type="button" className={styles.close} onClick={close} disabled={isPaying} aria-label="Close">
              <X size={20} />
            </button>
          </header>

          <fieldset className={styles.methods} disabled={isPaying}>
            <legend>Payment method</legend>
            <div>
              {METHODS.map(({ id, label, icons, badge }) => (
                <label key={id} className={styles.method}>
                  <input
                    type="radio"
                    name="method"
                    value={id}
                    checked={method === id}
                    onChange={() => setMethod(id)}
                  />
                  <i className={styles.radio} aria-hidden="true" />
                  <span className={styles.methodName}>
                    {label}
                    {badge ? <b>{badge}</b> : null}
                  </span>
                  <span className={styles.icons} aria-hidden="true">
                    {icons.map((icon) => (
                      <img key={icon} data-icon={icon} src={`/images/payment-methods/${icon}.svg`} alt="" />
                    ))}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className={styles.field}>
            <label htmlFor="checkout-email">E-mail</label>
            <input
              id="checkout-email"
              name="email"
              type="email"
              placeholder="your@email.com"
              autoComplete="email"
              value={email}
              disabled={isPaying}
              aria-invalid={error.field === "email"}
              aria-describedby="checkout-error"
              onChange={(event) => setTypedEmail(event.target.value)}
            />
          </div>

          <div className={styles.field}>
            {code && !gift ? <p className={styles.hint}>Your code is checked when you continue.</p> : null}
            <label htmlFor="checkout-coupon">
              Discount code <small>(optional)</small>
            </label>
            <span className={styles.coupon}>
              <input
                id="checkout-coupon"
                name="coupon"
                type="text"
                placeholder="Enter code"
                autoComplete="off"
                spellCheck={false}
                maxLength={KOMERZA_COUPON_MAX_LENGTH}
                value={coupon}
                disabled={isPaying}
                onChange={(event) => setCoupon(event.target.value)}
              />
              {gift ? <b>-{gift.percent}%</b> : null}
            </span>
          </div>

          <label className={styles.terms}>
            <input
              type="checkbox"
              name="terms"
              checked={hasAccepted}
              disabled={isPaying}
              aria-invalid={error.field === "terms"}
              onChange={(event) => setHasAccepted(event.target.checked)}
            />
            <span className={styles.box} aria-hidden="true">
              <Check size={13} strokeWidth={3.4} />
            </span>
            <span>
              I agree to the{" "}
              <a href="/terms" target="_blank" rel="noreferrer">
                Terms of Service
              </a>
            </span>
          </label>

          <button type="submit" className={styles.pay} disabled={isPaying}>
            {isPaying ? "Opening payment..." : "Continue to payment"}
            {isPaying ? <Loader2 className={styles.spinner} size={17} /> : <ArrowRight size={17} strokeWidth={2.4} />}
          </button>
          <p id="checkout-error" className={styles.error} role="alert">
            {error.text}
          </p>
        </form>
      </div>
    </div>,
    document.body
  );
}
