import { KOMERZA_PRODUCTS, KOMERZA_STORE_ID } from "./komerza";
import { createBucketStore } from "./packs-store";
import { getSupabaseAdmin } from "./supabase-admin";

/** Store orders of the signed-in user, read from Komerza. Server only: the API key can see every customer. */
const PAGE_SIZE = 50;
const UNPAID_LIFETIME_MS = 24 * 60 * 60 * 1000;
const EXPIRED = "Expired";
const ORDER_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const SLUGS = new Map(Object.entries(KOMERZA_PRODUCTS).map(([slug, { productId }]) => [productId, slug]));

const getApiKey = () => String(process.env.KOMERZA_API_KEY || "").trim();
const toEmail = (value) => String(value || "").trim().toLowerCase();
const toAmount = (value) => Math.round((Number(value) || 0) * 100) / 100;

/** Orders are matched by e-mail, so only an address the user has confirmed counts. */
const getConfirmedEmail = (user) => (user.email_confirmed_at ? toEmail(user.email) : "");

export function arePurchasesConnected() {
  return Boolean(getApiKey() && KOMERZA_STORE_ID);
}

async function readKomerza(path) {
  const response = await fetch(`https://api.komerza.com/stores/${KOMERZA_STORE_ID}/orders${path}`, {
    headers: { Authorization: `Bearer ${getApiKey()}`, Accept: "application/json", "User-Agent": "storefront-account/1.0" },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) return null;
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.data) throw new Error(`Komerza orders ${response.status}`);
  return body.data;
}

/** Unpaid orders expire after a day. Komerza cancels them around that time too, which means the same to the customer. */
function toStatus(order) {
  const isUnpaid = order.status === "Incomplete" && Date.now() - Date.parse(order.dateCreated) >= UNPAID_LIFETIME_MS;
  return isUnpaid || order.status === "Cancelled" ? EXPIRED : String(order.status || "");
}

/**
 * Expired orders the user removed from the list, one empty file each: <user id>/<order id>.json.
 * The order itself stays in Komerza, and shows up again here if it is paid after all.
 */
const getRemovedStore = () => createBucketStore(getSupabaseAdmin(), "removed-purchases");

async function listRemoved(userId) {
  try {
    const names = await getRemovedStore().list(userId, 1000);
    return new Set(names.map((name) => name.replace(/\.json$/, "")));
  } catch (error) {
    // Better an order too many than no orders at all.
    console.error("[account] removed purchases failed:", error.message);
    return new Set();
  }
}

/** Takes an expired order off the user's list. Returns false for any other order. */
export async function removeAccountPurchase(user, orderId) {
  const purchase = await getAccountPurchase(user, orderId);
  if (purchase?.status !== EXPIRED) return false;

  const store = getRemovedStore();
  await store.prepare();
  await store.writeOnce(`${user.id}/${purchase.id}.json`, {});
  return true;
}

function toPurchase(order) {
  return {
    id: order.id,
    date: order.dateCreated,
    items: (order.items || []).map((item) => ({
      name: item.productName,
      variant: item.variantName || "",
      slug: SLUGS.get(item.productId) || "",
      quantity: item.quantity || 1,
      total: toAmount(item.lineTotal),
    })),
    status: toStatus(order),
    gateway: String(order.gateway || ""),
    amount: toAmount(order.amount),
    currency: order.currencyCode || "USD",
  };
}

/** Newest first, without the expired orders the user removed. */
export async function listAccountPurchases(user) {
  const email = getConfirmedEmail(user);
  if (!email) return [];

  const query = new URLSearchParams({ email, Page: "1", PageSize: String(PAGE_SIZE) });
  const orders = await readKomerza(`?${query}`);
  const purchases = (orders || [])
    .filter((order) => toEmail(order.customerEmail) === email && !order.isTopUp)
    .map(toPurchase)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  if (!purchases.some(({ status }) => status === EXPIRED)) return purchases;

  const removed = await listRemoved(user.id);
  return purchases.filter(({ id, status }) => status !== EXPIRED || !removed.has(id));
}

/** One order with what was delivered, or null when it does not exist or belongs to someone else. */
export async function getAccountPurchase(user, orderId) {
  const email = getConfirmedEmail(user);
  if (!email || !ORDER_ID.test(orderId)) return null;

  const order = (await readKomerza(`/${orderId}`))?.order;
  if (!order || order.id !== orderId || toEmail(order.customer?.emailAddress) !== email) return null;

  const purchase = toPurchase(order);
  const couponAmount = toAmount(order.coupon?.netDecrease);
  const itemsTotal = purchase.items.reduce((sum, item) => sum + item.total, 0);
  return {
    ...purchase,
    email,
    coupon: order.coupon ? { code: order.coupon.code || "", amount: couponAmount } : null,
    // Whatever else is in the total: gateway fees and tax (above zero) or other discounts (below).
    adjustment: toAmount(purchase.amount - (itemsTotal - couponAmount)),
    // Refunded and disputed orders keep their keys on Komerza's side only.
    products: purchase.status === "Delivered" ? groupDeliveries(order) : [],
  };
}

/** What was delivered, under the product it belongs to. */
export function groupDeliveries(order) {
  const groups = new Map();
  for (const item of order.items || []) {
    if (groups.has(item.variantId)) continue;
    groups.set(item.variantId, {
      name: item.productName,
      variant: item.variantName || "",
      slug: SLUGS.get(item.productId) || "",
      deliveries: [],
    });
  }
  for (const item of order.deliveredItems || []) {
    if (!groups.has(item.variantId)) groups.set(item.variantId, { name: "Also included", variant: "", slug: "", deliveries: [] });
    groups.get(item.variantId).deliveries.push(toDelivery(item));
  }
  return [...groups.values()];
}

function toDelivery(item) {
  const isFile = Boolean(item.fileId || item.file);
  return {
    id: item.id,
    isFile,
    isKey: /license/i.test(String(item.type || "")),
    content: isFile ? item.file?.friendlyName || "File" : String(item.textContent || "").trim(),
  };
}
