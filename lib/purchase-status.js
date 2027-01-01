/**
 * Komerza order statuses in the customer's words.
 * `isLive` ones can change any minute, `canPay` ones still have an open payment page, `canRemove` ones can be taken off the list.
 * "Expired" is our own: see `toStatus` in account-purchases.js.
 * @see https://docs.komerza.com/api-reference/payment-status
 */
const STATUSES = {
  delivered: { label: "Completed", tone: "good", text: "Paid and delivered." },
  delivering: { label: "Delivering", tone: "wait", isLive: true, text: "Your payment is in. The product is being delivered right now." },
  pending: { label: "Pending", tone: "wait", isLive: true, text: "Your payment is being confirmed. The product shows up here right after that." },
  verifying: { label: "Pending", tone: "wait", isLive: true, text: "Your payment arrived and is being verified. The product shows up here right after that." },
  incomplete: { label: "Not paid", tone: "off", isLive: true, canPay: true, text: "This order is waiting for your payment. Unpaid orders expire after 24 hours." },
  partiallypaid: { label: "Partly paid", tone: "wait", text: "The payment was lower than the price. Contact support to finish this order." },
  undeliverable: { label: "On hold", tone: "wait", text: "Your payment is in, but the product could not be delivered automatically. Contact support to get it." },
  expired: { label: "Expired", tone: "off", canRemove: true, text: "This order was closed without a payment. You can remove it from your purchases." },
  refunded: { label: "Refunded", tone: "bad", text: "The payment for this order was returned." },
  disputed: { label: "Disputed", tone: "bad", text: "The payment for this order is being disputed." },
};

export function getPurchaseStatus(status) {
  const known = STATUSES[String(status).toLowerCase()];
  // A status added by Komerza later is shown by its own name.
  return known || { label: String(status).replace(/([a-z])([A-Z])/g, "$1 $2") || "Unknown", tone: "off", text: "" };
}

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

/** Komerza's own page of an order: payment while it is open, files and receipt afterwards. */
export function getOrderPageUrl(orderId) {
  return `https://checkout.komerza.com/checkout/${orderId}`;
}
