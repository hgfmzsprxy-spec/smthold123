"use client";

import { DollarSign, Gift, Hash, Infinity as InfinityIcon, ListChecks, Pencil, Percent, Plus, Receipt, Search, ShoppingBag, Shuffle, Store, Tag, Trash2, Wallet, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { PACK_CODE_PREFIX } from "../../lib/packs-config";
import { formatMoney } from "../../lib/purchase-status";
import { PanelViewSkeleton } from "./PanelSkeleton";
import { AreaChart, Pager, SparkCards, compact, count, last30Days, lastDays, sumByDay, usePages } from "./PanelWidgets";
import { CopyButton, ShareList } from "./StoreParts";
import styles from "./PanelTheme.module.css";

const PAGE_SIZE = 20;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const SERIES_COLORS = ["#919dda", "#8bb4dd"];

const usd = (value) => formatMoney(value, "USD");
const cents = (value) => Math.round(value * 100) / 100;
const orderDate = (order) => order.date;
const isGift = (discount) => discount.code.toUpperCase().startsWith(PACK_CODE_PREFIX);
const isUsedUp = (discount) => discount.maximumUses >= 0 && discount.uses >= discount.maximumUses;
const isExpired = (discount) => Boolean(discount.expiresAt) && Date.parse(discount.expiresAt) <= Date.now();
const isOpen = (discount) => discount.isEnabled && !isUsedUp(discount) && !isExpired(discount);
const valueLabel = (discount) => (discount.percent ? `${discount.percent}%` : usd(discount.amount));

const FILTERS = [
  { id: "own", label: "My codes", test: (discount) => !isGift(discount) },
  { id: "gift", label: "Gift packs", test: isGift },
  { id: "open", label: "Active", test: isOpen },
  { id: "closed", label: "Inactive", test: (discount) => !isOpen(discount) },
  { id: "all", label: "All", test: () => true },
];

function randomCode() {
  const picks = crypto.getRandomValues(new Uint32Array(8));
  return Array.from(picks, (pick) => CODE_ALPHABET[pick % CODE_ALPHABET.length]).join("");
}

/** What the codes did, from the delivered orders. The amount of an order is already the reduced one. */
function summarize(orders, days, isComplete) {
  const sold = orders.filter((order) => order.status === "Delivered");
  const discounted = sold.filter((order) => order.coupon);
  const given = (order) => order.coupon.amount;
  const paid = (order) => order.amount;
  const since = isComplete ? 0 : Date.parse(orders[orders.length - 1]?.date) || 0;
  const month = (list, getValue) => last30Days(list, orderDate, getValue, since);

  const byCode = new Map();
  discounted.forEach((order) => {
    const entry = byCode.get(order.coupon.id) || { orders: 0, paid: 0, given: 0 };
    entry.orders += 1;
    entry.paid = cents(entry.paid + paid(order));
    entry.given = cents(entry.given + given(order));
    byCode.set(order.coupon.id, entry);
  });

  // All gift packs together, else every one of their single-use codes would be a line of its own.
  const top = new Map();
  discounted.forEach((order) => {
    const gift = isGift(order.coupon);
    const key = gift ? "gift" : order.coupon.id;
    const entry = top.get(key) || { key, isGift: gift, title: gift ? "Gift packs" : order.coupon.code, orders: 0, given: 0 };
    entry.orders += 1;
    entry.given = cents(entry.given + given(order));
    top.set(key, entry);
  });

  return {
    byCode,
    top: [...top.values()].sort((a, b) => b.orders - a.orders),
    total: discounted.length,
    orders: month(discounted),
    given: month(discounted, given),
    paid: month(discounted, paid),
    allOrders: month(sold),
    days: {
      orders: sumByDay(discounted, days, orderDate),
      given: sumByDay(discounted, days, orderDate, given),
      paid: sumByDay(discounted, days, orderDate, paid),
      all: sumByDay(sold, days, orderDate),
    },
  };
}

function DiscountStatus({ discount }) {
  const [label, tone] = isExpired(discount)
    ? ["Expired", styles.storeStatusBad]
    : isUsedUp(discount)
      ? ["Used up", styles.storeStatusWait]
      : discount.isEnabled
        ? ["Active", styles.storeStatusGood]
        : ["Off", ""];
  return <span className={`${styles.storeStatus} ${tone}`}>{label}</span>;
}

/** The discount as a paper ticket, filled in while it is being written. */
function Ticket({ code, value, note }) {
  return (
    <div className={styles.ticket}>
      <strong>{value}</strong>
      <div>
        <code>{code || "YOUR-CODE"}</code>
        <span>{note}</span>
      </div>
    </div>
  );
}

function toDraft(discount) {
  return {
    code: discount?.code || "",
    kind: discount?.amount ? "amount" : "percent",
    value: String(discount?.amount || discount?.percent || ""),
    isLimited: discount ? discount.maximumUses >= 0 : false,
    maximumUses: String(discount?.maximumUses >= 0 ? discount.maximumUses : 100),
    isForAll: !discount?.variantIds.length,
    variantIds: discount?.variantIds || [],
    emails: (discount?.emails || []).join("\n"),
    isEnabled: discount ? discount.isEnabled : true,
  };
}

function DiscountDrawer({ discount, products, onSave, onClose }) {
  const [draft, setDraft] = useState(() => toDraft(discount));
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const set = (patch) => setDraft((current) => ({ ...current, ...patch }));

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

  const value = Number(draft.value) || 0;
  const isPercent = draft.kind === "percent";
  // An example price makes the size of the discount easier to judge.
  const variants = products.flatMap((product) => product.variants.map((variant) => ({ ...variant, product: product.name })));
  const example = variants.find((variant) => variant.price > 0 && (draft.isForAll || draft.variantIds.includes(variant.id)));
  const reduced = example ? Math.max(0, example.price - (isPercent ? (example.price * Math.min(value, 100)) / 100 : value)) : 0;

  function toggleVariants(ids, isOn) {
    set({ variantIds: isOn ? [...new Set([...draft.variantIds, ...ids])] : draft.variantIds.filter((id) => !ids.includes(id)) });
  }

  async function submit(event) {
    event.preventDefault();
    if (isSaving) return;
    if (!draft.isForAll && !draft.variantIds.length) {
      setError("Pick at least one product, or let the code work on everything.");
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      await onSave({
        code: draft.code.trim(),
        percent: isPercent ? value : null,
        amount: isPercent ? null : value,
        maximumUses: draft.isLimited ? Number(draft.maximumUses) : -1,
        variantIds: draft.isForAll ? [] : draft.variantIds,
        emails: draft.emails.split(/[\s,;]+/).filter(Boolean),
        isEnabled: draft.isEnabled,
      });
    } catch (failure) {
      setError(failure.message);
      setIsSaving(false);
    }
  }

  return (
    <div className={`${styles.sideDrawer} ${styles.sideDrawerOpen}`} onClick={onClose}>
      <div
        className={`${styles.sideDrawerPanel} ${styles.sideDrawerPanelWide} ${styles.storeDrawer}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="discount-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={styles.tableHeader}>
          <h2 className={styles.noSpaceBottom} id="discount-title">
            {discount ? "Edit discount" : "New discount"}
          </h2>
          <button ref={closeRef} className={styles.closeButton} type="button" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form className={styles.discountForm} onSubmit={submit}>
          <Ticket
            code={draft.code.trim().toUpperCase()}
            value={value ? `-${isPercent ? `${value}%` : usd(value)}` : "-?"}
            note={example && value ? `${example.product}, ${example.name}: ${usd(example.price)} becomes ${usd(reduced)}` : "Off the whole order"}
          />

          <div className={styles.group}>
            <label htmlFor="discount-code">Code</label>
            <div className={styles.discountRow}>
              <input
                id="discount-code"
                type="text"
                value={draft.code}
                minLength={3}
                maxLength={32}
                required
                autoComplete="off"
                spellCheck={false}
                placeholder="SUMMER20"
                onChange={(event) => set({ code: event.target.value.replace(/\s/g, "") })}
              />
              <button type="button" className={styles.secondaryButton} onClick={() => set({ code: randomCode() })}>
                <Shuffle size={15} aria-hidden="true" />
                Generate code
              </button>
            </div>
          </div>

          <div className={styles.group}>
            <label htmlFor="discount-value">Discount</label>
            <div className={styles.discountRow}>
              <input
                id="discount-value"
                type="number"
                inputMode="decimal"
                value={draft.value}
                min={isPercent ? 1 : 0.01}
                max={isPercent ? 100 : 100000}
                step={isPercent ? "any" : 0.01}
                required
                placeholder={isPercent ? "20" : "5.00"}
                onChange={(event) => set({ value: event.target.value })}
              />
              <Choice
                label="Kind of discount"
                isSecond={!isPercent}
                options={[
                  ["Percent", Percent],
                  ["Amount", DollarSign],
                ]}
                onChange={(isAmount) => set({ kind: isAmount ? "amount" : "percent" })}
              />
            </div>
          </div>

          <div className={styles.group}>
            <label htmlFor="discount-uses">How many times it works</label>
            <div className={styles.discountRow}>
              <input
                id="discount-uses"
                type="number"
                inputMode="numeric"
                value={draft.isLimited ? draft.maximumUses : ""}
                min={Math.max(1, discount?.uses || 0)}
                max={100000000}
                step={1}
                required={draft.isLimited}
                disabled={!draft.isLimited}
                placeholder="Unlimited"
                onChange={(event) => set({ maximumUses: event.target.value })}
              />
              <Choice
                label="Limit"
                isSecond={draft.isLimited}
                options={[
                  ["Unlimited", InfinityIcon],
                  ["Limited", Hash],
                ]}
                onChange={(isLimited) => set({ isLimited })}
              />
            </div>
          </div>

          <div className={styles.group}>
            <div className={styles.discountLabelRow}>
              <span>Works on</span>
              <Choice
                label="Products"
                isSecond={!draft.isForAll}
                options={[
                  ["Everything", Store],
                  ["Chosen", ListChecks],
                ]}
                onChange={(isChosen) => set({ isForAll: !isChosen })}
              />
            </div>
            {draft.isForAll ? null : (
              <div className={styles.discountProducts}>
                {products.map((product) => {
                  const ids = product.variants.map(({ id }) => id);
                  const picked = ids.filter((id) => draft.variantIds.includes(id)).length;
                  return (
                    <fieldset key={product.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={picked === ids.length && picked > 0}
                          ref={(node) => {
                            if (node) node.indeterminate = picked > 0 && picked < ids.length;
                          }}
                          onChange={(event) => toggleVariants(ids, event.target.checked)}
                        />
                        <strong>{product.name}</strong>
                      </label>
                      {product.variants.map((variant) => (
                        <label key={variant.id}>
                          <input
                            type="checkbox"
                            checked={draft.variantIds.includes(variant.id)}
                            onChange={(event) => toggleVariants([variant.id], event.target.checked)}
                          />
                          {variant.name}
                          <span>{usd(variant.price)}</span>
                        </label>
                      ))}
                    </fieldset>
                  );
                })}
              </div>
            )}
          </div>

          <div className={styles.group}>
            <label htmlFor="discount-emails">Only for these e-mails (optional)</label>
            <textarea
              id="discount-emails"
              rows={3}
              value={draft.emails}
              placeholder="Empty means everyone. One address per line."
              onChange={(event) => set({ emails: event.target.value })}
            />
          </div>

          <div className={styles.discountLabelRow}>
            <span>Customers can use it right away</span>
            <Switch isOn={draft.isEnabled} label="Active" onChange={(isEnabled) => set({ isEnabled })} />
          </div>

          <p className={styles.discountHint}>Works for payments through Komerza. It does not work when a customer pays with crypto.</p>
          {discount?.expiresAt ? (
            <p className={styles.storeNote}>
              This code has an end date, {DATE_FORMAT.format(new Date(discount.expiresAt))}. It can only be set in the Komerza dashboard, so check it there after saving.
            </p>
          ) : null}
          {error ? (
            <div className={styles.storeError} role="alert">
              <p>{error}</p>
            </div>
          ) : null}
          <div className={styles.discountFoot}>
            <button type="submit" className={styles.primaryButton} disabled={isSaving}>
              {isSaving ? "Saving…" : discount ? "Save changes" : "Create discount"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Two options side by side; the marked field slides to the chosen one. `onChange` gets true for the second. */
function Choice({ label, options, isSecond, onChange }) {
  return (
    <div className={styles.choice} role="group" aria-label={label} data-second={isSecond || undefined}>
      {options.map(([name, Icon], index) => (
        <button key={name} type="button" aria-pressed={isSecond === (index === 1)} onClick={() => onChange(index === 1)}>
          <Icon size={15} aria-hidden="true" />
          {name}
        </button>
      ))}
    </div>
  );
}

function Switch({ isOn, label, disabled = false, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      className={styles.switch}
      aria-checked={isOn}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!isOn)}
    />
  );
}

/** Discount codes of the store. `orders` are those of the other store tabs; `request` calls the admin API. */
export default function AdminDiscountsView({ orders, isComplete, fetchedAt, request, canEdit, onDenied }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState(null);
  const [busyId, setBusyId] = useState("");
  // null: closed, "new" or the discount being edited.
  const [opened, setOpened] = useState(null);
  const [filterId, setFilterId] = useState("own");
  const [query, setQuery] = useState("");
  const requestRef = useRef(request);
  requestRef.current = request;

  useEffect(() => {
    let isCurrent = true;
    setLoadError("");
    requestRef
      .current("/api/admin/store/discounts")
      .then((result) => isCurrent && setData(result))
      .catch((failure) => isCurrent && setLoadError(failure.message));
    return () => {
      isCurrent = false;
    };
  }, [fetchedAt]);

  const days = useMemo(() => lastDays(), []);
  const summary = useMemo(() => summarize(orders, days, isComplete), [orders, days, isComplete]);
  const discounts = data?.discounts;
  const matches = useMemo(() => {
    const { test } = FILTERS.find((filter) => filter.id === filterId);
    const needle = query.trim().toLowerCase();
    return (discounts || []).filter((discount) => test(discount) && discount.code.toLowerCase().includes(needle));
  }, [discounts, filterId, query]);
  const { shown, pager } = usePages(matches, PAGE_SIZE, `${filterId} ${query}`);

  if (loadError) {
    return (
      <div className={styles.storeError} role="alert">
        <p>{loadError}</p>
      </div>
    );
  }
  if (!data) return <PanelViewSkeleton view="store-discounts" />;

  const guard = (action) => {
    if (canEdit) action();
    else onDenied("You do not have permission to change discounts.");
  };
  const replace = (discount) =>
    setData((current) => ({
      ...current,
      discounts: current.discounts.some(({ id }) => id === discount.id)
        ? current.discounts.map((entry) => (entry.id === discount.id ? discount : entry))
        : [discount, ...current.discounts],
    }));

  async function save(input) {
    const isNew = opened === "new";
    const { discount } = await request(`/api/admin/store/discounts${isNew ? "" : `/${opened.id}`}`, { method: isNew ? "POST" : "PUT", body: input });
    replace(discount);
    setOpened(null);
    setMessage({ type: "success", text: `${discount.code.toUpperCase()} ${isNew ? "created" : "saved"}.` });
    if (isNew) setFilterId("own");
  }

  async function run(discount, action) {
    setBusyId(discount.id);
    setMessage(null);
    try {
      await action();
    } catch (failure) {
      setMessage({ type: "error", text: failure.message });
    } finally {
      setBusyId("");
    }
  }

  const toggle = (discount, isEnabled) =>
    run(discount, async () => {
      const result = await request(`/api/admin/store/discounts/${discount.id}`, { method: "PUT", body: { isEnabled } });
      replace(result.discount);
    });

  function remove(discount) {
    const warning = isGift(discount) && isOpen(discount) ? "\n\nIt comes from a gift pack, so the customer who drew it loses the discount." : "";
    if (!window.confirm(`Delete the code ${discount.code.toUpperCase()}? This cannot be undone. To only stop it for now, switch it off instead.${warning}`)) return;
    void run(discount, async () => {
      await request(`/api/admin/store/discounts/${discount.id}`, { method: "DELETE" });
      setData((current) => ({ ...current, discounts: current.discounts.filter(({ id }) => id !== discount.id) }));
      setMessage({ type: "success", text: `${discount.code.toUpperCase()} deleted.` });
    });
  }

  const share = summary.allOrders.current ? (summary.orders.current / summary.allOrders.current) * 100 : 0;
  const cards = [
    { label: "Orders with a code, 30 days", icon: ShoppingBag, tone: "violet", value: count(summary.orders.current), percent: summary.orders.percent, values: summary.days.orders, format: count },
    { label: "Paid with a code, 30 days", icon: Wallet, tone: "green", value: usd(summary.paid.current), percent: summary.paid.percent, values: summary.days.paid, format: usd },
    { label: "Given away, 30 days", icon: Receipt, tone: "orange", rising: "bad", value: usd(summary.given.current), percent: summary.given.percent, values: summary.days.given, format: usd },
    { label: "Share of all orders", icon: Percent, tone: "blue", value: `${Math.round(share)}%`, percent: null, values: summary.days.all.map((all, index) => (all ? Math.round((summary.days.orders[index] / all) * 100) : 0)), format: (value) => `${value}%` },
  ];
  const series = [
    { name: "Paid by customers", values: summary.days.paid },
    { name: "Given away", values: summary.days.given },
  ];

  return (
    <div className={styles.taGrid}>
      <div className={styles.taSpan12}>
        <SparkCards cards={cards} days={days} />
      </div>
      <section className={`${styles.taCard} ${styles.taSpan7}`}>
        <div className={styles.taCardHead}>
          <div>
            <h3>Orders with a code</h3>
            <p>What customers paid and what the codes took off, last 30 days</p>
          </div>
        </div>
        <div className={styles.taLegend}>
          {series.map((entry, index) => (
            <span key={entry.name}>
              <i className={styles.taDot} style={{ background: SERIES_COLORS[index] }} />
              {entry.name}
            </span>
          ))}
        </div>
        <AreaChart days={days} series={series} format={usd} formatShort={(value) => `$${compact(value)}`} smooth />
      </section>
      <section className={`${styles.taCard} ${styles.taSpan5}`}>
        <div className={styles.taCardHead}>
          <div>
            <h3>Most used</h3>
            <p>{isComplete ? "All delivered orders" : "The latest delivered orders"}</p>
          </div>
        </div>
        <ShareList
          empty="No order used a code yet."
          rows={summary.top.slice(0, 6).map((entry) => ({
            key: entry.key,
            image: (
              <span className={styles.taListImg} aria-hidden="true">
                {entry.isGift ? <Gift size={18} /> : <Tag size={18} />}
              </span>
            ),
            title: entry.title,
            note: `${count(entry.orders)} ${entry.orders === 1 ? "order" : "orders"} · ${usd(entry.given)} off`,
            share: (entry.orders / summary.total) * 100,
          }))}
        />
      </section>

      <section className={`${styles.taCard} ${styles.taSpan12}`}>
        <div className={styles.taCardHead}>
          <div>
            <h3>Discount codes</h3>
            <p>
              {count(matches.length)} of {count(discounts.length)} codes, {count(discounts.filter(isOpen).length)} active
            </p>
          </div>
          <div className={styles.storeTools}>
            <label className={styles.licenseSearchWrap}>
              <Search size={16} className={styles.licenseSearchIcon} aria-hidden="true" />
              <input type="search" className={styles.licenseSearchInput} placeholder="Search code" aria-label="Search codes" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <div className={styles.taSegment} role="group" aria-label="Which codes">
              {FILTERS.map((filter) => (
                <button key={filter.id} type="button" aria-pressed={filter.id === filterId} onClick={() => setFilterId(filter.id)}>
                  {filter.label}
                </button>
              ))}
            </div>
            <button type="button" className={`${styles.primaryButton}${canEdit ? "" : ` ${styles.primaryButtonDenied}`}`} onClick={() => guard(() => setOpened("new"))}>
              <Plus size={15} aria-hidden="true" />
              New discount
            </button>
          </div>
        </div>
        {message ? (
          <p className={message.type === "error" ? styles.discountError : styles.discountDone} role="status">
            {message.text}
          </p>
        ) : null}
        {shown.length ? (
          <>
            <div className={styles.taTableWrap}>
              <table className={styles.taTable}>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Discount</th>
                    <th>Used</th>
                    <th>Works on</th>
                    <th>Orders brought</th>
                    <th>Created</th>
                    <th>Status</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((discount) => {
                    const result = summary.byCode.get(discount.id);
                    const isBusy = busyId === discount.id;
                    return (
                      <tr key={discount.id}>
                        <td>
                          <span className={styles.discountCode}>
                            <code>{discount.code}</code>
                            <CopyButton text={discount.code.toUpperCase()} label="Copy code" />
                          </span>
                        </td>
                        <td className={styles.discountValue}>-{valueLabel(discount)}</td>
                        <td>
                          <div className={styles.discountUses}>
                            <span>
                              {count(discount.uses)} of {discount.maximumUses < 0 ? "∞" : count(discount.maximumUses)}
                            </span>
                            {discount.maximumUses > 0 ? <i style={{ "--value": `${Math.min(100, (discount.uses / discount.maximumUses) * 100)}%` }} /> : null}
                          </div>
                        </td>
                        <td>
                          {discount.variantIds.length ? `${count(discount.variantIds.length)} ${discount.variantIds.length === 1 ? "variant" : "variants"}` : "Everything"}
                          {discount.emails.length ? `, ${count(discount.emails.length)} e-mails` : ""}
                        </td>
                        <td>
                          {result ? (
                            <div className={styles.taListCopy}>
                              <strong>{usd(result.paid)}</strong>
                              <span>{usd(result.given)} given away</span>
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className={styles.storeNowrap}>{DATE_FORMAT.format(new Date(discount.createdAt))}</td>
                        <td>
                          <DiscountStatus discount={discount} />
                        </td>
                        <td>
                          <div className={styles.discountActions}>
                            <Switch isOn={discount.isEnabled} label={`${discount.code} active`} disabled={isBusy} onChange={(isOn) => guard(() => void toggle(discount, isOn))} />
                            <button type="button" className={styles.rowActionButton} title="Edit" aria-label={`Edit ${discount.code}`} disabled={isBusy} onClick={() => guard(() => setOpened(discount))}>
                              <Pencil size={15} />
                            </button>
                            <button type="button" className={styles.rowActionButton} title="Delete" aria-label={`Delete ${discount.code}`} disabled={isBusy} onClick={() => guard(() => remove(discount))}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager {...pager} name="codes" />
          </>
        ) : (
          <div className={styles.taEmpty}>{discounts.length ? "No codes match." : "No discount codes yet."}</div>
        )}
      </section>
      {opened ? <DiscountDrawer discount={opened === "new" ? null : opened} products={data.products} onSave={save} onClose={() => setOpened(null)} /> : null}
    </div>
  );
}
