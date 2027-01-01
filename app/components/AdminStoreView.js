"use client";

import {
  Copy,
  DollarSign,
  Eye,
  FileText,
  KeyRound,
  Package,
  Percent,
  Receipt,
  Repeat,
  Search,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatGateway, formatMoney, getPurchaseStatus } from "../../lib/purchase-status";
import {
  AreaChart,
  Pager,
  SparkCards,
  StatCard,
  compact,
  count,
  dayStart,
  last30Days,
  lastDays,
  sumByDay,
} from "./PanelWidgets";
import { PurchaseCountryFlag } from "./PurchaseCountryFlag";
import { WorldMap } from "./WorldMap";
import AdminDiscountsView from "./AdminDiscountsView";
import AdminTicketsView from "./AdminTicketsView";
import { CopyButton, ShareList } from "./StoreParts";
import { PanelViewSkeleton } from "./PanelSkeleton";
import { PermissionLock } from "./PermissionLock";
import { SkeletonBlock } from "./Skeleton";
import styles from "./PanelTheme.module.css";

const PAGE_SIZE = 20;
const COUNTRIES_SHOWN = 5;
const CURRENCY = "USD";
const TIME_FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
const TONE_CLASS = { good: styles.storeStatusGood, wait: styles.storeStatusWait, bad: styles.storeStatusBad };

const usd = (value) => formatMoney(value, CURRENCY);
const orderDate = (order) => order.date;
const orderAmount = (order) => order.amount;

// Komerza counts revenue the same way: every delivered order, at its full price.
const isSold = (order) => order.status === "Delivered";
const isUnpaid = (order) => order.status === "Cancelled" || order.status === "Incomplete";

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "completed", label: "Completed", test: isSold },
  { id: "unpaid", label: "Unpaid", test: isUnpaid },
  { id: "other", label: "Other", test: (order) => !isSold(order) && !isUnpaid(order) },
];

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short" });
const MONTH_YEAR = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const FULL_DATE = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" });
const WEEKDAY = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const MONTH_DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

const dayPeriods = (days, toLabel) =>
  Array.from({ length: days }, (_, index) => {
    const start = dayStart(days - 1 - index);
    return { start, label: toLabel(start, index), title: FULL_DATE.format(start) };
  });

/** Time ranges of the revenue chart. `periods` lists its points, oldest first; the last one is still running. */
const RANGES = [
  {
    id: "12m",
    label: "12 months",
    labelWidth: 34,
    periods: () => {
      const now = new Date();
      return Array.from({ length: 12 }, (_, index) => {
        const start = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
        return { start, label: MONTH.format(start), title: MONTH_YEAR.format(start) };
      });
    },
  },
  {
    id: "30d",
    label: "30 days",
    labelWidth: 30,
    periods: () => dayPeriods(30, (date) => (date.getDate() === 1 ? MONTH_DAY.format(date) : String(date.getDate()))),
  },
  { id: "7d", label: "7 days", labelWidth: 48, periods: () => dayPeriods(7, (date) => `${WEEKDAY.format(date)} ${date.getDate()}`) },
  {
    id: "24h",
    label: "24 hours",
    labelWidth: 42,
    periods: () => {
      const hour = new Date();
      hour.setMinutes(0, 0, 0);
      return Array.from({ length: 24 }, (_, index) => {
        const start = new Date(hour.getTime() - (23 - index) * 60 * 60 * 1000);
        const time = `${String(start.getHours()).padStart(2, "0")}:00`;
        return { start, label: time, title: `${FULL_DATE.format(start)}, ${time}` };
      });
    },
  },
];

let regionNames = null;
function countryName(code) {
  try {
    regionNames ||= new Intl.DisplayNames(["en"], { type: "region" });
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
}

function itemsLabel(items) {
  const [first, ...rest] = items;
  if (!first) return "Order";
  const name = `${first.name}${first.quantity > 1 ? ` × ${first.quantity}` : ""}`;
  return rest.length ? `${name} + ${rest.length} more` : name;
}

function OrderStatus({ status }) {
  const { label, tone } = getPurchaseStatus(status);
  return <span className={`${styles.storeStatus} ${TONE_CLASS[tone] || ""}`}>{label}</span>;
}

/** Everything the overview shows, worked out from the order list. */
function summarize({ orders, customers, isComplete }, days) {
  const start = dayStart(29).getTime();
  const isRecent = (order) => Date.parse(order.date) >= start;
  const since = isComplete || !orders.length ? 0 : Date.parse(orders[orders.length - 1].date);
  const sold = orders.filter(isSold);
  const unpaid = orders.filter(isUnpaid);
  const recentSold = sold.filter(isRecent);

  // Oldest first: a buyer is "returning" from the second delivered order on.
  const seen = new Set();
  const repeatOrders = [];
  [...sold].reverse().forEach((order) => {
    if (seen.has(order.email)) repeatOrders.push(order);
    seen.add(order.email);
  });
  const buyers = new Set(recentSold.map((order) => order.email));
  const returning = new Set(repeatOrders.filter(isRecent).map((order) => order.email));

  const byCountry = new Map();
  const located = new Set();
  recentSold.forEach((order) => {
    if (!order.country) return;
    located.add(order.email);
    if (!byCountry.has(order.country)) byCountry.set(order.country, new Set());
    byCountry.get(order.country).add(order.email);
  });

  const byProduct = new Map();
  recentSold.forEach((order) =>
    order.items.forEach((item) => {
      const row = byProduct.get(item.name) || { name: item.name, sold: 0, revenue: 0 };
      row.sold += item.quantity;
      row.revenue += item.total;
      byProduct.set(item.name, row);
    })
  );

  const revenue = last30Days(sold, orderDate, orderAmount, since);
  const sales = last30Days(sold, orderDate, undefined, since);
  const average = sales.current ? revenue.current / sales.current : 0;
  return {
    revenue,
    sales,
    unpaid: last30Days(unpaid, orderDate, undefined, since),
    newCustomers: customers ? last30Days(customers.created, (date) => date) : null,
    average,
    buyers: buyers.size,
    returning: returning.size,
    countries: [...byCountry].map(([code, emails]) => ({ code, total: emails.size })).sort((a, b) => b.total - a.total),
    located: located.size,
    products: [...byProduct.values()].sort((a, b) => b.revenue - a.revenue),
    series: {
      revenue: sumByDay(sold, days, orderDate, orderAmount),
      sales: sumByDay(sold, days, orderDate),
      unpaid: sumByDay(unpaid, days, orderDate),
      customers: customers ? sumByDay(customers.created, days, (date) => date) : null,
    },
  };
}

function RevenueCard({ orders, isComplete }) {
  const [rangeId, setRangeId] = useState("30d");
  const range = RANGES.find((entry) => entry.id === rangeId);

  const { points, values, total, isCut } = useMemo(() => {
    const periods = range.periods();
    const starts = periods.map(({ start }) => start.getTime());
    const sums = periods.map(() => 0);
    orders.filter(isSold).forEach((order) => {
      const time = Date.parse(order.date);
      for (let index = starts.length - 1; index >= 0; index -= 1) {
        if (time >= starts[index]) {
          sums[index] += order.amount;
          break;
        }
      }
    });
    const cents = sums.map((sum) => Math.round(sum * 100) / 100);
    return {
      points: periods.map((period, index) => ({ ...period, key: starts[index] })),
      values: cents,
      total: cents.reduce((sum, value) => sum + value, 0),
      isCut: !isComplete && Date.parse(orders[orders.length - 1]?.date) > starts[0],
    };
  }, [orders, isComplete, range]);

  return (
    <section className={styles.taCard}>
      <div className={styles.taCardHead}>
        <div>
          <h3>Revenue</h3>
          <p>
            {usd(total)} in the last {range.label}
            {isCut ? ", older orders not included" : ""}
          </p>
        </div>
        <div className={styles.taSegment} role="group" aria-label="Revenue period">
          {RANGES.map((entry) => (
            <button key={entry.id} type="button" aria-pressed={entry.id === rangeId} onClick={() => setRangeId(entry.id)}>
              {entry.label}
            </button>
          ))}
        </div>
      </div>
      <AreaChart
        key={rangeId}
        days={points}
        series={[{ name: "Revenue", values }]}
        format={usd}
        formatShort={(value) => `$${compact(value)}`}
        labelWidth={range.labelWidth}
        smooth
        fill
      />
    </section>
  );
}

function CountriesCard({ summary }) {
  const [showAll, setShowAll] = useState(false);
  const rows = useMemo(
    () =>
      summary.countries.map(({ code, total }) => ({
        code,
        name: countryName(code),
        note: `${count(total)} ${total === 1 ? "customer" : "customers"}`,
        share: (total / summary.located) * 100,
      })),
    [summary]
  );

  return (
    <section className={`${styles.taCard} ${styles.taSpan5}`}>
      <div className={styles.taCardHead}>
        <div>
          <h3>Customers by Country</h3>
          <p>Where buyers of the last 30 days come from</p>
        </div>
      </div>
      <WorldMap rows={rows} label="Customers by country" />
      <ShareList
        scrolls={showAll}
        empty="No sales in the last 30 days."
        rows={(showAll ? rows : rows.slice(0, COUNTRIES_SHOWN)).map(({ code, name, note, share }) => ({
          key: code,
          image: (
            <span className={styles.storeFlag} data-code={code}>
              <PurchaseCountryFlag code={code.toLowerCase()} />
            </span>
          ),
          title: name,
          note,
          share,
        }))}
      />
      {rows.length > COUNTRIES_SHOWN ? (
        <button type="button" className={styles.storeMore} aria-expanded={showAll} onClick={() => setShowAll((value) => !value)}>
          {showAll ? "Show less" : `Show all ${rows.length} countries`}
        </button>
      ) : null}
    </section>
  );
}

function ProductsCard({ summary }) {
  const total = summary.products.reduce((sum, product) => sum + product.revenue, 0);
  return (
    <section className={`${styles.taCard} ${styles.taSpan5}`}>
      <div className={styles.taCardHead}>
        <div>
          <h3>Top Products</h3>
          <p>Last 30 days, before coupons and fees</p>
        </div>
      </div>
      <ShareList
        empty="No sales in the last 30 days."
        rows={summary.products.slice(0, 6).map((product) => ({
          key: product.name,
          image: (
            <span className={styles.taListImg} aria-hidden="true">
              <Package size={18} />
            </span>
          ),
          title: product.name,
          note: `${count(product.sold)} sold · ${usd(product.revenue)}`,
          share: total ? (product.revenue / total) * 100 : 0,
        }))}
      />
    </section>
  );
}

// Shown blurred to admins who may not read the orders.
const ORDERS_BEHIND_LOCK = Array.from({ length: 6 }, (_, index) => ({
  id: `hidden-${index}`,
  date: "2026-01-01T12:00:00Z",
  status: "Delivered",
  email: "customer@example.com",
  amount: 20,
  currency: CURRENCY,
  items: [{ name: "Product name", variant: "License", quantity: 1, total: 20 }],
}));

function RecentOrders({ orders, canOpen, onOpen, onSeeAll }) {
  return (
    <section className={`${styles.taCard} ${styles.taSpan7}`}>
      <div className={styles.taCardHead}>
        <h3>Recent Orders</h3>
        <button type="button" className={styles.secondaryButton} onClick={onSeeAll}>
          See all
        </button>
      </div>
      {orders.length ? (
        <div className={styles.taTableWrap}>
          <table className={styles.taTable}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Total</th>
                <th>Status</th>
                <th aria-label="Details" />
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 7).map((order) => (
                <tr key={order.id}>
                  <td>
                    <div className={`${styles.taListCopy} ${styles.storeCell}`}>
                      <strong>{itemsLabel(order.items)}</strong>
                      <span>
                        {TIME_FORMAT.format(new Date(order.date))} · {order.email}
                      </span>
                    </div>
                  </td>
                  <td>{formatMoney(order.amount, order.currency)}</td>
                  <td>
                    <OrderStatus status={order.status} />
                  </td>
                  <td className={styles.storeAction}>
                    <DetailsButton order={order} isDenied={!canOpen} onOpen={onOpen} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles.taEmpty}>No orders yet.</div>
      )}
    </section>
  );
}

function DetailsButton({ order, isDenied, onOpen }) {
  return (
    <button type="button" className={`${styles.storeDetailsButton}${isDenied ? ` ${styles.rowActionButtonDenied}` : ""}`} onClick={() => onOpen(order)}>
      <Eye size={15} aria-hidden="true" />
      View details
    </button>
  );
}

function StoreOverview({ data, canReadOrders, canOpen, onOpen, onSeeAll }) {
  const days = useMemo(() => lastDays(), []);
  const summary = useMemo(() => summarize(data, days), [data, days]);
  const { series } = summary;

  const cards = [
    {
      label: "Revenue, 30 days",
      icon: DollarSign,
      tone: "green",
      value: usd(summary.revenue.current),
      percent: summary.revenue.percent,
      values: series.revenue,
      format: usd,
    },
    {
      label: "Sales, 30 days",
      icon: ShoppingBag,
      tone: "violet",
      value: count(summary.sales.current),
      percent: summary.sales.percent,
      values: series.sales,
      format: count,
    },
  ];
  if (data.customers) {
    cards.push({
      label: "Customers",
      icon: Users,
      tone: "blue",
      value: count(data.customers.total),
      percent: summary.newCustomers.percent,
      values: series.customers,
      format: count,
    });
  }
  cards.push({
    label: "Unpaid orders, 30 days",
    icon: Receipt,
    tone: "orange",
    value: count(summary.unpaid.current),
    percent: summary.unpaid.percent,
    rising: "bad",
    values: series.unpaid,
    format: count,
  });

  const { traffic } = data;
  return (
    <div className={styles.taGrid}>
      <div className={styles.taSpan12}>
        <SparkCards cards={cards} days={days} />
      </div>
      <div className={styles.taLead}>
        <RevenueCard orders={data.orders} isComplete={data.isComplete} />
        <div className={styles.storeStats}>
          {traffic ? (
            <StatCard label="Store Visitors" icon={Eye} tone="brand" value={count(traffic.visitors)} note="Last 30 Days" percent={traffic.visitorsChange} />
          ) : null}
          {traffic?.conversion != null ? (
            <StatCard
              label="Conversion Rate"
              icon={Percent}
              tone="green"
              value={`${traffic.conversion.toFixed(2)}%`}
              note="Last 30 Days"
              percent={traffic.conversionChange}
            />
          ) : null}
          <StatCard label="Average Order" icon={Receipt} tone="orange" value={usd(summary.average)} note="Last 30 Days" />
          <StatCard
            label="Returning Buyers"
            icon={Repeat}
            tone="blue"
            value={`${summary.buyers ? Math.round((summary.returning / summary.buyers) * 100) : 0}%`}
            note={`${count(summary.returning)} of ${count(summary.buyers)} buyers, 30 days`}
          />
        </div>
      </div>
      <CountriesCard summary={summary} />
      <ProductsCard summary={summary} />
      {canReadOrders ? (
        <RecentOrders orders={data.orders} canOpen={canOpen} onOpen={onOpen} onSeeAll={onSeeAll} />
      ) : (
        <div className={styles.taSpan7}>
          <PermissionLock isSmall title="You cannot see orders" permission="Read orders">
            <RecentOrders orders={ORDERS_BEHIND_LOCK} onOpen={() => {}} onSeeAll={() => {}} />
          </PermissionLock>
        </div>
      )}
    </div>
  );
}

function StoreOrders({ orders, isComplete, canOpen, onOpen }) {
  const [filterId, setFilterId] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const matches = useMemo(() => {
    const { test } = FILTERS.find((filter) => filter.id === filterId);
    const needle = query.trim().toLowerCase();
    return orders.filter(
      (order) =>
        test(order) &&
        (!needle ||
          order.id.includes(needle) ||
          order.email.includes(needle) ||
          order.items.some((item) => `${item.name} ${item.variant}`.toLowerCase().includes(needle)))
    );
  }, [orders, filterId, query]);
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const current = Math.min(page, pages);

  return (
    <section className={styles.taCard}>
      <div className={styles.taCardHead}>
        <div>
          <h3>Store Orders</h3>
          <p>
            {count(matches.length)} {matches.length === 1 ? "order" : "orders"}
            {isComplete ? "" : ", older ones are only in Komerza"}
          </p>
        </div>
        <div className={styles.storeTools}>
          <label className={styles.licenseSearchWrap}>
            <Search size={16} className={styles.licenseSearchIcon} aria-hidden="true" />
            <input
              type="search"
              className={styles.licenseSearchInput}
              placeholder="Search e-mail, product or order ID"
              aria-label="Search orders"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <div className={styles.taSegment} role="group" aria-label="Order status">
            {FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={filter.id === filterId}
                onClick={() => {
                  setFilterId(filter.id);
                  setPage(1);
                }}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {matches.length ? (
        <>
          <div className={styles.taTableWrap}>
            <table className={styles.taTable}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th aria-label="Details" />
                </tr>
              </thead>
              <tbody>
                {matches.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE).map((order) => (
                  <tr key={order.id}>
                    <td>
                      <div className={`${styles.taListCopy} ${styles.storeCell}`}>
                        <strong>{itemsLabel(order.items)}</strong>
                        <span>{order.items[0]?.variant || "—"}</span>
                      </div>
                    </td>
                    <td className={styles.storeEmail}>{order.email || "—"}</td>
                    <td className={styles.storeNowrap}>{TIME_FORMAT.format(new Date(order.date))}</td>
                    <td>{formatGateway(order.gateway) || "—"}</td>
                    <td>{formatMoney(order.amount, order.currency)}</td>
                    <td>
                      <OrderStatus status={order.status} />
                    </td>
                    <td className={styles.storeAction}>
                      <DetailsButton order={order} isDenied={!canOpen} onOpen={onOpen} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={current} total={matches.length} size={PAGE_SIZE} name="orders" onChange={setPage} />
        </>
      ) : (
        <div className={styles.taEmpty}>No orders match.</div>
      )}
    </section>
  );
}

function Facts({ title, rows }) {
  const visible = rows.filter(([, value]) => value);
  if (!visible.length) return null;
  return (
    <section className={styles.storeSection}>
      <h3>{title}</h3>
      <dl className={styles.storeFacts}>
        {visible.map(([name, value, copyText]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <span>{value}</span>
              {copyText ? <CopyButton text={copyText} label={`Copy ${name.toLowerCase()}`} /> : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function OrderDrawer({ order, request, onClose }) {
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const closeRef = useRef(null);
  const requestRef = useRef(request);
  const onCloseRef = useRef(onClose);
  requestRef.current = request;
  onCloseRef.current = onClose;

  useEffect(() => {
    let isCurrent = true;
    setError("");
    requestRef
      .current(`/api/admin/store/orders/${encodeURIComponent(order.id)}`)
      .then((result) => isCurrent && setDetails(result.order))
      .catch((failure) => isCurrent && setError(failure.message));
    return () => {
      isCurrent = false;
    };
  }, [order.id, attempt]);

  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      opener?.focus?.();
    };
  }, []);

  const shown = details || order;
  const money = (amount) => formatMoney(amount, shown.currency);
  const { text } = getPurchaseStatus(shown.status);
  const buyer = details?.buyer;

  return (
    <div className={`${styles.sideDrawer} ${styles.sideDrawerOpen}`} onClick={onClose}>
      <div
        className={`${styles.sideDrawerPanel} ${styles.sideDrawerPanelWide} ${styles.storeDrawer}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="store-order-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.tableHeader}>
          <h2 className={styles.noSpaceBottom} id="store-order-title">
            Order Details
          </h2>
          <button ref={closeRef} className={styles.closeButton} type="button" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className={styles.storeOrder}>
          <div className={styles.storeOrderTop}>
            <div>
              <strong>{money(shown.amount)}</strong>
              <span>{TIME_FORMAT.format(new Date(shown.date))}</span>
            </div>
            <OrderStatus status={shown.status} />
          </div>
          {shown.status === "Undeliverable" ? <p className={styles.storeNote}>{text}</p> : null}

          <section className={styles.storeSection}>
            <h3>Products</h3>
            <dl className={styles.storeSums}>
              {shown.items.map((item, index) => (
                <div key={index}>
                  <dt>
                    {item.name}
                    {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                    {item.variant ? <small>{item.variant}</small> : null}
                  </dt>
                  <dd>{money(item.total)}</dd>
                </div>
              ))}
              {details?.coupon ? (
                <div>
                  <dt>{`Discount ${details.coupon.code}`.trim()}</dt>
                  <dd>-{money(details.coupon.amount)}</dd>
                </div>
              ) : null}
              {details?.adjustment ? (
                <div>
                  <dt>{details.adjustment > 0 ? "Fees and tax" : "Other discounts"}</dt>
                  <dd>
                    {details.adjustment < 0 ? "-" : ""}
                    {money(Math.abs(details.adjustment))}
                  </dd>
                </div>
              ) : null}
              <div className={styles.storeTotal}>
                <dt>Total</dt>
                <dd>{money(shown.amount)}</dd>
              </div>
            </dl>
          </section>

          {error ? (
            <div className={styles.storeError} role="alert">
              <p>{error}</p>
              <button type="button" className={styles.secondaryButton} onClick={() => setAttempt((value) => value + 1)}>
                Try again
              </button>
            </div>
          ) : !details ? (
            <div className={styles.storeLoading} role="status" aria-label="Loading order details">
              {[112, 196, 148].map((height) => (
                <SkeletonBlock key={height} style={{ height }} />
              ))}
            </div>
          ) : (
            <>
              {details.products.map((product, index) => (
                <section className={styles.storeSection} key={index}>
                  <h3>Delivered: {product.name}</h3>
                  <ul className={styles.storeDeliveries}>
                    {product.deliveries.map((item) => (
                      <li key={item.id}>
                        {item.isKey ? <KeyRound size={16} aria-hidden="true" /> : <FileText size={16} aria-hidden="true" />}
                        <code>{item.content}</code>
                        {item.isFile ? null : <CopyButton text={item.content} label="Copy" />}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              <Facts
                title="Customer"
                rows={[
                  ["E-mail", details.email, details.email],
                  ["Country", buyer.countryCode ? countryName(buyer.countryCode) : ""],
                  ["City", buyer.place],
                  ["Customer since", buyer.since ? TIME_FORMAT.format(new Date(buyer.since)) : ""],
                  ["IP address", buyer.ip, buyer.ip],
                  ["Provider", buyer.isp],
                  ["VPN or proxy", buyer.ip ? (buyer.isProxy ? "Yes" : "No") : ""],
                  ["Browser", buyer.userAgent],
                ]}
              />
              <Facts
                title="Payment"
                rows={[
                  ["Method", formatGateway(details.gateway) || "Not chosen"],
                  ["Paid", money(details.amountPaid)],
                  ["Store balance used", details.appliedBalance ? money(details.appliedBalance) : ""],
                  ["Transaction ID", details.transactionId, details.transactionId],
                  ["Order ID", details.id, details.id],
                ]}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Store tabs of the admin panel. `page` is "overview", "orders", "discounts" or "tickets"; they share the same
 * loaded data. `can` tells whether this admin has a permission. */
export function AdminStoreView({ page, getAccessToken, onNavigate, can, onDenied }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [openOrder, setOpenOrder] = useState(null);
  const canOpen = can("orders.details");

  function showOrder(order) {
    if (canOpen) setOpenOrder(order);
    else onDenied("You do not have permission to open order details.");
  }

  async function request(url, { method = "GET", body } = {}) {
    const response = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${getAccessToken()}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Could not load the store data.");
    return result;
  }

  async function load() {
    // Tickets work without the orders, so nothing is asked for that would be refused.
    if (!["store.read", "orders.read", "discounts.read"].some(can)) return;
    setBusy(true);
    setError("");
    try {
      setData(await request("/api/admin/store"));
    } catch (failure) {
      // The data already on the screen stays there.
      if (!data) setError(failure?.message || String(failure));
    } finally {
      setBusy(false);
    }
  }

  // Each opened store tab gets the current data; what is already loaded stays visible meanwhile.
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  if (data && !data.connected) {
    return (
      <section className={styles.taCard}>
        <div className={styles.taEmpty}>Komerza is not connected. Set KOMERZA_API_KEY and NEXT_PUBLIC_KOMERZA_STORE_ID on the server.</div>
      </section>
    );
  }

  return (
    <div className={styles.storeView}>
      {error ? (
        <div className={styles.storeError} role="alert">
          <p>{error}</p>
          <button type="button" className={styles.secondaryButton} onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : null}
      {page === "tickets" ? (
        // Does not wait for the orders, they only add what the customer bought.
        <AdminTicketsView
          orders={can("orders.read") ? data?.orders || [] : []}
          request={request}
          canReply={can("tickets.reply")}
          canClose={can("tickets.close")}
          canOpenOrder={canOpen}
          onDenied={onDenied}
          onOpenOrder={showOrder}
        />
      ) : data ? (
        page === "orders" ? (
          <StoreOrders orders={data.orders} isComplete={data.isComplete} canOpen={canOpen} onOpen={showOrder} />
        ) : page === "discounts" ? (
          <AdminDiscountsView
            orders={data.orders}
            isComplete={data.isComplete}
            fetchedAt={data.fetchedAt}
            request={request}
            canEdit={can("discounts.edit")}
            onDenied={onDenied}
          />
        ) : (
          <StoreOverview data={data} canReadOrders={can("orders.read")} canOpen={canOpen} onOpen={showOrder} onSeeAll={() => onNavigate("store-orders")} />
        )
      ) : busy ? (
        <PanelViewSkeleton view={page === "overview" ? "store" : `store-${page}`} />
      ) : null}
      {openOrder ? <OrderDrawer key={openOrder.id} order={openOrder} request={request} onClose={() => setOpenOrder(null)} /> : null}
    </div>
  );
}
