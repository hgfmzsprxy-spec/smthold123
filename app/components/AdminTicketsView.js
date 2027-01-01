"use client";

import { CircleCheck, Lock, MessageCircleReply, MessagesSquare, Paperclip, Search, Send } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatMoney } from "../../lib/purchase-status";
import { PanelViewSkeleton } from "./PanelSkeleton";
import { PermissionLock } from "./PermissionLock";
import { StatCard, count } from "./PanelWidgets";
import { SkeletonBlock } from "./Skeleton";
import { CopyButton } from "./StoreParts";
import styles from "./PanelTheme.module.css";

const MESSAGE_MAX = 2048;
const REFRESH_MS = 20000;
const TIME_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

const STATUS = {
  opened: ["New", styles.storeStatusWait],
  customer: ["Customer replied", styles.storeStatusWait],
  store: ["Answered", styles.storeStatusGood],
  closed: ["Closed", ""],
  resolved: ["Resolved", ""],
};
const isWaiting = ({ status }) => status === "opened" || status === "customer";
const isAnswered = ({ status }) => status === "store";
const isClosed = ({ status }) => status === "closed" || status === "resolved";

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "waiting", label: "Waiting", test: isWaiting },
  { id: "answered", label: "Answered", test: isAnswered },
  { id: "closed", label: "Closed", test: isClosed },
];

function TicketStatus({ status }) {
  const [label, tone] = STATUS[status] || ["Unknown", ""];
  return <span className={`${styles.storeStatus} ${tone}`}>{label}</span>;
}

function Message({ entry }) {
  return (
    <li className={entry.isCustomer ? undefined : styles.ticketOwn}>
      <div>
        <p>{entry.message}</p>
        {entry.files.map((file, index) => (
          <a key={file} href={file} target="_blank" rel="noopener noreferrer">
            <Paperclip size={13} aria-hidden="true" />
            Attachment {index + 1}
          </a>
        ))}
      </div>
      <span>
        {entry.isCustomer ? "Customer" : entry.isAi ? "Komerza assistant" : "Your store"}, {TIME_FORMAT.format(new Date(entry.date))}
      </span>
    </li>
  );
}

/** One ticket with its messages. `summary` is its line in the list, shown until the messages are there. */
function Conversation({ summary, orders, request, draft, onDraft, canReply, canClose, canOpenOrder, onDenied, onChanged, onOpenOrder }) {
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const listRef = useRef(null);
  const latest = useRef({});
  latest.current = { request, onChanged, busy };
  const url = `/api/admin/store/tickets/${summary.id}`;

  function show(next) {
    setTicket(next);
    latest.current.onChanged(next);
  }

  // The customer can write at any moment, so an open conversation keeps itself up to date.
  useEffect(() => {
    let isCurrent = true;
    const load = (isFirst) =>
      latest.current
        .request(url)
        .then((result) => {
          // An answer from before a reply was sent would take that reply off the screen again.
          if (!isCurrent || (!isFirst && latest.current.busy)) return;
          setError("");
          show(result.ticket);
        })
        .catch((failure) => isCurrent && isFirst && setError(failure.message));
    void load(true);
    const timer = setInterval(() => document.visibilityState === "visible" && !latest.current.busy && void load(false), REFRESH_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [url]);

  const messageCount = ticket?.entries.length || 0;
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messageCount]);

  const shown = ticket || summary;
  const text = draft.trim();
  const customerOrders = orders.filter((order) => order.email === shown.email);
  const paid = customerOrders.filter((order) => order.status === "Delivered");

  async function run(action, options) {
    setBusy(action);
    setError("");
    try {
      const result = await request(url, options);
      if (action === "reply") onDraft("");
      show(result.ticket);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy("");
    }
  }

  function reply(event) {
    event.preventDefault();
    if (!text || busy || !canReply) return;
    void run("reply", { method: "POST", body: { message: text } });
  }

  function close() {
    if (!canClose) {
      onDenied("You do not have permission to close tickets.");
      return;
    }
    if (!window.confirm(`Close "${shown.subject}"? You cannot open it again yourself.${text ? "\n\nYour unsent answer will not be sent." : ""}`)) return;
    void run("close", { method: "DELETE" });
  }

  return (
    <section className={styles.ticketTalk} aria-label={`Ticket ${shown.subject}`}>
      <header>
        <div>
          <h3>{shown.subject}</h3>
          <p>
            {shown.email}
            <CopyButton text={shown.email} label="Copy e-mail" />
          </p>
        </div>
        <TicketStatus status={shown.status} />
        {isClosed(shown) ? null : (
          <button type="button" className={`${styles.secondaryButton}${canClose ? "" : ` ${styles.secondaryButtonDenied}`}`} disabled={Boolean(busy) || !ticket} onClick={close}>
            <Lock size={14} aria-hidden="true" />
            {busy === "close" ? "Closing…" : "Close ticket"}
          </button>
        )}
      </header>
      {customerOrders.length ? (
        <div className={styles.ticketBuyer}>
          <span>
            {count(paid.length)} paid of {count(customerOrders.length)} {customerOrders.length === 1 ? "order" : "orders"}, {formatMoney(paid.reduce((sum, order) => sum + order.amount, 0), "USD")} spent
          </span>
          <button type="button" className={`${styles.storeDetailsButton}${canOpenOrder ? "" : ` ${styles.rowActionButtonDenied}`}`} onClick={() => onOpenOrder(customerOrders[0])}>
            Latest order
          </button>
        </div>
      ) : null}

      <ul className={styles.ticketMessages} ref={listRef} tabIndex={0} aria-label="Messages">
        {ticket
          ? ticket.entries.map((entry) => <Message key={entry.id} entry={entry} />)
          : error
            ? null
            : [62, 48, 70].map((width, index) => (
                <li key={width} className={index === 1 ? styles.ticketOwn : undefined}>
                  <SkeletonBlock style={{ width: `${width}%`, height: 58, borderRadius: 10 }} />
                </li>
              ))}
      </ul>

      {error ? (
        <p className={styles.discountError} role="alert">
          {error}
        </p>
      ) : null}
      {isClosed(shown) ? (
        <p className={styles.ticketEnd}>
          <Lock size={14} aria-hidden="true" />
          {shown.status === "resolved" ? "The customer marked this ticket as resolved." : "This ticket is closed."}
        </p>
      ) : !canReply ? (
        <PermissionLock isSmall title="You cannot respond to tickets" permission="Respond to tickets">
          <div className={styles.ticketReply}>
            <textarea rows={3} readOnly tabIndex={-1} value="Write your answer here. The customer sees it under the name of your store." />
          </div>
        </PermissionLock>
      ) : (
        <form className={styles.ticketReply} onSubmit={reply}>
          <textarea
            aria-label="Your answer"
            rows={3}
            maxLength={MESSAGE_MAX}
            value={draft}
            disabled={busy === "reply" || !ticket}
            placeholder="Write your answer. The customer sees it under the name of your store."
            onChange={(event) => onDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) reply(event);
            }}
          />
          <div>
            <span>
              {draft.length > MESSAGE_MAX - 300 ? `${MESSAGE_MAX - draft.length} characters left` : "Ctrl + Enter sends"}
            </span>
            <button type="submit" className={styles.primaryButton} disabled={!text || Boolean(busy) || !ticket}>
              <Send size={14} aria-hidden="true" />
              {busy === "reply" ? "Sending…" : "Send answer"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

const GHOST_ROWS = ["Key does not work", "Question about my order", "How do I install it", "Upgrade to lifetime", "Payment went through twice", "Reset my computer"];

/** Made-up tickets, shown blurred to admins who may not read the real ones. */
export function TicketsGhost() {
  return (
    <div className={`${styles.taCard} ${styles.tickets}`}>
      <div className={styles.ticketList}>
        <ul>
          {GHOST_ROWS.map((subject, index) => (
            <li key={subject}>
              <button type="button" tabIndex={-1} aria-current={index === 0 || undefined}>
                <span>
                  <strong>{subject}</strong>
                  <TicketStatus status={index % 3 ? "store" : "customer"} />
                </span>
                <span>Hello, I need some help with my purchase from today.</span>
                <small>customer@example.com · 3 messages</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <section className={styles.ticketTalk}>
        <header>
          <div>
            <h3>{GHOST_ROWS[0]}</h3>
            <p>customer@example.com</p>
          </div>
        </header>
        <ul className={styles.ticketMessages}>
          {["Hello, my key does not work since this morning.", "Hi! Please restart the loader and try once more.", "I did that twice, it still shows the same error."].map((message, index) => (
            <li key={message} className={index === 1 ? styles.ticketOwn : undefined}>
              <div>
                <p>{message}</p>
              </div>
              <span>{index === 1 ? "Your store" : "Customer"}</span>
            </li>
          ))}
        </ul>
        <div className={styles.ticketReply}>
          <textarea rows={3} readOnly tabIndex={-1} value="Write your answer here." />
        </div>
      </section>
    </div>
  );
}

/** Tickets of the store's customers. `orders` are those of the other store tabs, once they are loaded. */
export default function AdminTicketsView({ orders, request, canReply, canClose, canOpenOrder, onDenied, onOpenOrder }) {
  const [tickets, setTickets] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [filterId, setFilterId] = useState("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("");
  // Unsent answers by ticket, so looking at another ticket does not lose one.
  const [drafts, setDrafts] = useState({});
  const requestRef = useRef(request);
  requestRef.current = request;

  useEffect(() => {
    let isCurrent = true;
    const load = (isFirst) =>
      requestRef
        .current("/api/admin/store/tickets")
        .then((result) => {
          if (!isCurrent) return;
          setLoadError("");
          setTickets(result.tickets);
        })
        .catch((failure) => isCurrent && isFirst && setLoadError(failure.message));
    void load(true);
    const timer = setInterval(() => document.visibilityState === "visible" && void load(false), REFRESH_MS * 3);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, []);

  const matches = useMemo(() => {
    const { test } = FILTERS.find((filter) => filter.id === filterId);
    const needle = query.trim().toLowerCase();
    return (tickets || [])
      .filter((ticket) => test(ticket) && (!needle || `${ticket.subject} ${ticket.email} ${ticket.lastMessage}`.toLowerCase().includes(needle)))
      .sort((a, b) => isWaiting(b) - isWaiting(a) || isClosed(a) - isClosed(b) || Date.parse(b.date) - Date.parse(a.date));
  }, [tickets, filterId, query]);

  if (loadError) {
    return (
      <div className={styles.storeError} role="alert">
        <p>{loadError}</p>
      </div>
    );
  }
  if (!tickets) return <PanelViewSkeleton view="store-tickets" />;

  const open = tickets.find(({ id }) => id === openId) || matches[0];
  const total = (test) => count(tickets.filter(test).length);

  /** Takes over what the opened conversation just learned about its ticket. */
  function update(ticket) {
    const last = ticket.entries[ticket.entries.length - 1];
    setTickets((current) =>
      current.map((entry) => (entry.id === ticket.id ? { ...entry, status: ticket.status, messages: ticket.entries.length, lastMessage: last?.message || entry.lastMessage } : entry))
    );
  }

  return (
    <>
      <div className={styles.metrics}>
        <StatCard label="Waiting for you" icon={MessageCircleReply} tone="orange" value={total(isWaiting)} note="New or the customer wrote last" />
        <StatCard label="Answered" icon={Send} tone="green" value={total(isAnswered)} note="Your store wrote last" />
        <StatCard label="Closed" icon={CircleCheck} tone="blue" value={total(isClosed)} note="Closed or resolved" />
        <StatCard label="All tickets" icon={MessagesSquare} tone="violet" value={count(tickets.length)} note="All time" />
      </div>
      <div className={`${styles.taCard} ${styles.tickets}`}>
        <div className={styles.ticketList}>
          <div className={styles.ticketTools}>
            <label className={styles.licenseSearchWrap}>
              <Search size={16} className={styles.licenseSearchIcon} aria-hidden="true" />
              <input type="search" className={styles.licenseSearchInput} placeholder="Search subject or e-mail" aria-label="Search tickets" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <div className={styles.taSegment} role="group" aria-label="Ticket status">
              {FILTERS.map((filter) => (
                <button key={filter.id} type="button" aria-pressed={filter.id === filterId} onClick={() => setFilterId(filter.id)}>
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
          {matches.length ? (
            <ul>
              {matches.map((ticket) => (
                <li key={ticket.id}>
                  <button type="button" data-waiting={isWaiting(ticket) || undefined} aria-current={ticket.id === open?.id || undefined} onClick={() => setOpenId(ticket.id)}>
                    <span>
                      <strong>{ticket.subject}</strong>
                      <TicketStatus status={ticket.status} />
                    </span>
                    <span>{ticket.lastMessage}</span>
                    <small>
                      {ticket.email} · {count(ticket.messages)} {ticket.messages === 1 ? "message" : "messages"} · opened {TIME_FORMAT.format(new Date(ticket.date))}
                    </small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className={styles.taEmpty}>{tickets.length ? "No tickets match." : "No tickets yet."}</div>
          )}
        </div>
        {open ? (
          <Conversation
            key={open.id}
            summary={open}
            orders={orders}
            request={request}
            draft={drafts[open.id] || ""}
            onDraft={(text) => setDrafts((current) => ({ ...current, [open.id]: text }))}
            canReply={canReply}
            canClose={canClose}
            canOpenOrder={canOpenOrder}
            onDenied={onDenied}
            onOpenOrder={onOpenOrder}
            onChanged={(ticket) => {
              // Stays open, even when its new status no longer matches the filter.
              setOpenId((current) => current || ticket.id);
              update(ticket);
            }}
          />
        ) : null}
      </div>
    </>
  );
}
