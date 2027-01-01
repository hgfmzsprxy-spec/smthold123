import { groupDeliveries } from "./account-purchases";
import { KOMERZA_STORE_ID } from "./komerza";

/** Store orders, customers and traffic for the admin panel, read from Komerza. Server only: it covers every customer. */
const PAGE_SIZE = 100;
const MAX_PAGES = 20;
const CACHE_MS = 60 * 1000;
const RANGE_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
// Countries are only in the order details, one request each.
const MAX_COUNTRY_LOOKUPS = 200;
const CONCURRENCY = 5;
export const STORE_ORDER_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const getApiKey = () => String(process.env.KOMERZA_API_KEY || "").trim();
const toAmount = (value) => Math.round((Number(value) || 0) * 100) / 100;
const toEmail = (value) => String(value || "").trim().toLowerCase();

let cached = null;
// An order never changes its country, so this stays valid for as long as the server runs.
const countryByOrder = new Map();

export function isStoreConnected() {
  return Boolean(getApiKey() && KOMERZA_STORE_ID);
}

/** `status` and `reason` are what Komerza answered. */
class StoreError extends Error {
  constructor(status, reason) {
    super(`Komerza answered with ${status}.`);
    this.status = status;
    this.reason = reason;
  }
}

async function callStore(path, { method = "GET", payload, canRetry = true } = {}) {
  const response = await fetch(`https://api.komerza.com/stores/${KOMERZA_STORE_ID}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
      Accept: "application/json",
      "User-Agent": "storefront-admin/1.0",
      ...(payload ? { "Content-Type": "application/json" } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (response.status === 429 && canRetry) {
    const seconds = Math.min(Number(response.headers.get("retry-after")) || 2, 5);
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    return callStore(path, { method, payload, canRetry: false });
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) throw new StoreError(response.status, String(body?.message || "").slice(0, 200));
  return body;
}

/** Null when it does not exist. */
async function readStore(path) {
  try {
    return await callStore(path);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

async function listAll(path) {
  const items = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const body = await readStore(`${path}?Page=${page}&PageSize=${PAGE_SIZE}`);
    items.push(...(body?.data || []));
    if (page >= (Number(body?.pages) || 1)) return { items, isComplete: true };
  }
  return { items, isComplete: false };
}

/** The overview still works without these, for example when the API key has no scope for them. */
async function optional(label, promise) {
  try {
    return await promise;
  } catch (error) {
    console.error(`[admin store] ${label} failed:`, error.message);
    return null;
  }
}

function toOrder(order) {
  return {
    id: order.id,
    date: order.dateCreated,
    status: String(order.status || ""),
    gateway: String(order.gateway || ""),
    email: toEmail(order.customerEmail),
    amount: toAmount(order.amount),
    currency: String(order.currencyCode || "usd").toUpperCase(),
    coupon: order.coupon ? { id: order.coupon.couponId || "", code: order.coupon.code || "", amount: toAmount(order.coupon.netDecrease) } : null,
    items: (order.items || []).map((item) => ({
      name: item.productName || "Product",
      variant: item.variantName || "",
      quantity: item.quantity || 1,
      total: toAmount(item.lineTotal),
    })),
  };
}

async function addCountries(orders) {
  const since = Date.now() - (RANGE_DAYS + 1) * DAY_MS;
  const recent = orders
    .filter((order) => order.status === "Delivered" && Date.parse(order.date) >= since)
    .slice(0, MAX_COUNTRY_LOOKUPS);
  const missing = recent.filter((order) => !countryByOrder.has(order.id));

  async function worker() {
    for (let order = missing.shift(); order; order = missing.shift()) {
      const details = await optional("order country", readStore(`/orders/${order.id}`));
      const found = details?.data?.order;
      const code = found?.customer?.countryCode || found?.ipDetails?.countryCode;
      if (code) countryByOrder.set(order.id, String(code).toUpperCase());
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  recent.forEach((order) => {
    order.country = countryByOrder.get(order.id) || "";
  });
}

/** Not in Komerza's public docs, so every field is treated as optional. */
async function readTraffic() {
  const to = new Date();
  const from = new Date(to.getTime() - RANGE_DAYS * DAY_MS);
  const data = (await readStore(`/analytics?from=${from.toISOString()}&to=${to.toISOString()}`))?.data;
  const number = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
  if (number(data?.visitors) == null) return null;
  return {
    visitors: data.visitors,
    visitorsChange: number(data.visitorsChangePct),
    conversion: number(data.conversionRatePct),
    conversionChange: number(data.conversionRateChangePct),
  };
}

async function loadOverview() {
  const [orders, customers, traffic] = await Promise.all([
    listAll("/orders"),
    optional("customers", listAll("/customers")),
    optional("analytics", readTraffic()),
  ]);
  const list = orders.items
    .filter((order) => !order.isTopUp)
    .map(toOrder)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  await addCountries(list);

  return {
    orders: list,
    isComplete: orders.isComplete,
    customers: customers ? { total: customers.items.length, created: customers.items.map((customer) => customer.dateCreated) } : null,
    traffic,
    fetchedAt: new Date().toISOString(),
  };
}

/** Kept for a minute, and shared between admins who open the tab at the same time. */
export async function getStoreOverview({ force = false } = {}) {
  if (cached && !force && Date.now() - cached.at < CACHE_MS) return cached.promise;

  const entry = { at: Date.now(), promise: loadOverview() };
  cached = entry;
  entry.promise.catch(() => {
    if (cached === entry) cached = null;
  });
  return entry.promise;
}

/** One order with the buyer, the payment and what was delivered, or null when it does not exist. */
export async function getStoreOrder(orderId) {
  if (!STORE_ORDER_ID.test(orderId)) return null;
  const order = (await readStore(`/orders/${orderId}`))?.data?.order;
  if (!order) return null;

  const base = toOrder({ ...order, customerEmail: order.customer?.emailAddress });
  const couponAmount = toAmount(order.coupon?.netDecrease);
  const itemsTotal = base.items.reduce((sum, item) => sum + item.total, 0);
  const ip = order.ipDetails || {};
  return {
    ...base,
    amountPaid: toAmount(order.amountPaid),
    appliedBalance: toAmount(order.appliedBalance),
    coupon: order.coupon ? { code: order.coupon.code || "", amount: couponAmount } : null,
    // Gateway fees and tax when above zero, other discounts when below.
    adjustment: toAmount(base.amount - (itemsTotal - couponAmount)),
    transactionId: String(order.gatewayMetadata?.transactionId || ""),
    products: groupDeliveries(order).filter((product) => product.deliveries.length),
    buyer: {
      since: order.customer?.dateCreated || "",
      countryCode: String(order.customer?.countryCode || ip.countryCode || "").toUpperCase(),
      place: [ip.city, ip.regionName].filter(Boolean).join(", "),
      ip: String(order.ipAddress || ""),
      isp: String(ip.isp || ""),
      isProxy: Boolean(ip.proxy || ip.hosting),
      userAgent: String(order.userAgent || ""),
    },
  };
}

/* ---------- Discount codes ---------- */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_USES = 100000000;

/** Something the admin can fix: the message is shown as it is. */
export class StoreInputError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function toDiscount(coupon) {
  return {
    id: coupon.id,
    code: String(coupon.code || ""),
    percent: Number(coupon.percentageDecrease) || null,
    amount: Number(coupon.amountDecrease) || null,
    uses: Number(coupon.uses) || 0,
    maximumUses: Number.isInteger(coupon.maximumUses) ? coupon.maximumUses : -1,
    isEnabled: Boolean(coupon.isEnabled),
    variantIds: coupon.variantIds || [],
    emails: coupon.allowedEmails || [],
    expiresAt: coupon.expirationDate || "",
    createdAt: coupon.dateCreated,
  };
}

/** The discount in Komerza's form, or a StoreInputError that says what is wrong with it. */
function toCoupon(input) {
  const code = String(input.code || "").trim();
  if (code.length < 3 || code.length > 32 || /\s/.test(code)) throw new StoreInputError("A code has 3 to 32 characters and no spaces.");

  const percent = input.percent == null ? null : Number(input.percent);
  const amount = input.amount == null ? null : toAmount(input.amount);
  if ((percent == null) === (amount == null)) throw new StoreInputError("Choose either a percentage or an amount.");
  if (percent != null && !(percent >= 1 && percent <= 100)) throw new StoreInputError("The percentage must be between 1 and 100.");
  if (amount != null && !(amount >= 0.01 && amount <= 100000)) throw new StoreInputError("The amount must be between $0.01 and $100,000.");

  const maximumUses = Number(input.maximumUses);
  if (!Number.isInteger(maximumUses) || maximumUses === 0 || maximumUses < -1 || maximumUses > MAX_USES) {
    throw new StoreInputError("Enter how many times the code works, or make it unlimited.");
  }

  const variantIds = [...new Set(Array.isArray(input.variantIds) ? input.variantIds.map(String) : [])];
  if (!variantIds.every((id) => STORE_ORDER_ID.test(id))) throw new StoreInputError("One of the products is not valid. Reload the page.");
  const emails = [...new Set((Array.isArray(input.emails) ? input.emails : []).map(toEmail).filter(Boolean))];
  const wrong = emails.find((email) => !EMAIL.test(email));
  if (wrong) throw new StoreInputError(`${wrong.slice(0, 60)} is not an e-mail address.`);
  if (emails.length > 500) throw new StoreInputError("A code can be limited to 500 e-mail addresses at most.");

  return {
    code,
    percentageDecrease: percent,
    amountDecrease: amount,
    maximumUses,
    isEnabled: Boolean(input.isEnabled),
    variantIds: variantIds.length ? variantIds : null,
    allowedEmails: emails.length ? emails : null,
  };
}

async function changeStore(path, { method, scope, payload, missing }) {
  try {
    return await callStore(path, { method, payload });
  } catch (error) {
    if (error.status === 404) throw new StoreInputError(missing, 404);
    if (error.status === 401 || error.status === 403) {
      throw new StoreInputError(`The Komerza API key may not do this. Add the scope ${scope} in Komerza, Developers, API Keys.`, 502);
    }
    if (error.status === 400 || error.status === 409 || error.status === 422) throw new StoreInputError(error.reason || "Komerza did not accept this.");
    throw error;
  }
}

const NO_CODE = "This code no longer exists in Komerza.";

/** Every discount code, newest first, and the products a code can be limited to. */
export async function getDiscounts() {
  const [coupons, products] = await Promise.all([listAll("/coupons"), optional("products", readStore("/products/all"))]);
  return {
    discounts: coupons.items.map(toDiscount).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    products: (products?.data || [])
      .map((product) => ({
        id: product.id || product.slug,
        name: product.name,
        variants: (product.variants || []).map((variant) => ({ id: variant.id, name: variant.name, price: toAmount(variant.cost) })),
      }))
      .filter((product) => product.variants.length),
  };
}

export async function createDiscount(input) {
  const created = await changeStore("/coupons", { method: "POST", scope: "stores.coupons.create", payload: toCoupon(input), missing: NO_CODE });
  // Read back, so the list shows what Komerza really saved.
  const saved = created.data?.id ? await optional("new coupon", readStore(`/coupons/${created.data.id}`)) : null;
  return toDiscount(saved?.data || created.data);
}

/** Komerza replaces the whole code on an update, so `changes` are laid over what it has right now. */
export async function updateDiscount(id, changes) {
  const current = (await readStore(`/coupons/${id}`))?.data;
  if (!current) throw new StoreInputError(NO_CODE, 404);
  const payload = toCoupon({ ...toDiscount(current), ...changes });
  await changeStore(`/coupons/${id}`, { method: "PUT", scope: "stores.coupons.update", payload, missing: NO_CODE });
  return toDiscount((await readStore(`/coupons/${id}`))?.data || current);
}

export async function deleteDiscount(id) {
  await changeStore(`/coupons/${id}`, { method: "DELETE", scope: "stores.coupons.delete", missing: NO_CODE });
}

/* ---------- Tickets ---------- */

// By Komerza's numbers. "customer" and "store" say who wrote last.
const TICKET_STATUS = ["opened", "resolved", "closed", "store", "customer"];
const TICKET_MESSAGE_MAX = 2048;
const NO_TICKET = "This ticket no longer exists in Komerza.";

const toTicketStatus = (status) => TICKET_STATUS[status] || "";

/** Every ticket, without its messages. */
export async function getTickets() {
  const { items } = await listAll("/tickets");
  return items.map((ticket) => ({
    id: ticket.id,
    subject: String(ticket.subject || "No subject"),
    email: toEmail(ticket.emailAddress),
    status: toTicketStatus(ticket.status),
    messages: Number(ticket.messageCount) || 0,
    lastMessage: String(ticket.lastMessage || "").slice(0, 300),
    date: ticket.dateCreated,
  }));
}

/** One ticket with its messages, oldest first, or null when it does not exist. */
export async function getTicket(id) {
  const ticket = (await readStore(`/tickets/${id}`))?.data;
  if (!ticket) return null;
  const email = toEmail(ticket.emailAddress);
  return {
    id: ticket.id,
    subject: String(ticket.subject || "No subject"),
    email,
    status: toTicketStatus(ticket.status),
    date: ticket.dateCreated,
    entries: (ticket.entries || [])
      .map((entry) => ({
        id: entry.id,
        message: String(entry.message || ""),
        date: entry.dateCreated,
        // Customers write under their e-mail address, replies carry the name of the store.
        isCustomer: toEmail(entry.name) === email,
        isAi: Boolean(entry.isAi),
        files: (entry.attachments || []).map((file) => String(file?.url || file || "")).filter((url) => url.startsWith("https://")),
      }))
      .sort((a, b) => Date.parse(a.date) - Date.parse(b.date)),
  };
}

async function readOpenTicket(id) {
  const ticket = await getTicket(id);
  if (!ticket) throw new StoreInputError(NO_TICKET, 404);
  if (ticket.status === "closed" || ticket.status === "resolved") throw new StoreInputError("This ticket is already closed.", 409);
  return ticket;
}

/** Sends the customer an answer under the name of the store. */
export async function replyToTicket(id, input) {
  const message = String(input || "").trim();
  if (!message) throw new StoreInputError("Write an answer first.");
  if (message.length > TICKET_MESSAGE_MAX) throw new StoreInputError(`An answer can have ${TICKET_MESSAGE_MAX} characters at most.`);
  const before = await readOpenTicket(id);
  await changeStore(`/tickets/${id}`, { method: "PUT", scope: "stores.tickets.update", payload: { message }, missing: NO_TICKET });
  return (await optional("answered ticket", getTicket(id))) || before;
}

export async function closeTicket(id) {
  const before = await readOpenTicket(id);
  await changeStore(`/tickets/${id}`, { method: "DELETE", scope: "stores.tickets.delete", missing: NO_TICKET });
  return (await optional("closed ticket", getTicket(id))) || { ...before, status: "closed" };
}
