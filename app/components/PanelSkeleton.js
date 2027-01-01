"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { LicenseMetrics, DepositPlanMetrics, PanelHeading, ResellerMetrics, SidebarBrand, StatCardsSkeleton } from "./PanelWidgets";
import { SignInSkeleton } from "./PanelSignIn";
import { SkeletonBlock } from "./Skeleton";
import styles from "./PanelTheme.module.css";

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const storageKey = (panel) => `phantom-cheat.skeleton.${panel}`;

/**
 * Tables as they look while loading: the real header and row classes, so the columns stand where they will stand.
 * A cell is the width of its text, or "pill:w", "person:w" (picture and text) or "icons:n" (action buttons).
 */
const LICENSES = {
  title: "Licenses",
  head: ["Discord User", "Application", "License Key", "Duration", "Status", "Expires", "Action"],
  headClass: styles.licenseTableHeaders,
  rowClass: styles.licenseTableRow,
  cells: ["person:104", 118, 186, 66, "pill:62", 112, "icons:4"],
};

const MEMBERS = {
  head: ["Member", "Discord ID", "User ID", "Email", "Actions"],
  headClass: styles.teamTableHeaders,
  rowClass: styles.teamTableRow,
  cells: ["person:104", 140, 170, 160, "icons:2"],
};

const TABLES = {
  admin: {
    members: MEMBERS,
    applications: {
      title: "Application List",
      head: ["Application", "APP-ID", "Licenses", "Version", "Status", "Action"],
      headClass: styles.tableHeaders,
      rowClass: styles.tableRow,
      cells: ["person:116", 74, 26, 34, "pill:64", "icons:5"],
    },
    licenses: LICENSES,
    transactions: {
      title: "Transactions",
      head: ["Date", "Reseller", "Type", "Description", "Amount", "Balance"],
      headClass: `${styles.licenseTableHeaders} ${styles.transactionsColumnsAdmin}`,
      rowClass: `${styles.licenseTableRow} ${styles.transactionsColumnsAdmin}`,
      cells: [116, 92, "pill:108", 210, 62, 62],
      hint: "All balance changes, license purchases, and store activity across resellers.",
    },
    changelogs: {
      title: "Changelogs",
      head: ["Application", "Version", "Status", "Total logs", "Latest log", "Action"],
      headClass: styles.changelogTableHeaders,
      rowClass: styles.changelogTableRow,
      cells: ["person:116", 34, 76, 24, 130, "pill:112"],
    },
    changelogEntries: { headClass: styles.changelogEntryHeaders, rowClass: styles.changelogEntryRow, cells: [170, 90, 24, "icons:2"] },
    resellers: {
      title: "Active Resellers",
      head: ["Username", "Role", "Discount", "Apps", "Balance", "Action"],
      headClass: styles.resellerTableHeaders,
      rowClass: styles.resellerTableRow,
      cells: ["person:104", 58, 34, 20, 60, "icons:5"],
    },
    teamResellers: {
      head: ["Reseller", "Apps", "Members", "Limit", "Blocked", "Actions"],
      headClass: styles.resellerTableHeaders,
      rowClass: styles.resellerTableRow,
      cells: ["person:104", 20, 24, 60, 34, "icons:2"],
    },
    deposits: {
      title: "Deposit Plans",
      head: ["Plan", "Pay / Credit", "Product ID", "Variant ID", "Action"],
      headClass: styles.storeProductTableHeaders,
      rowClass: styles.storeProductTableRow,
      cells: [110, 90, 190, 190, "icons:2"],
    },
    banned: {
      title: "Banned users",
      head: ["User", "Detail", "Session", "Ban", "Date", "Actions"],
      headClass: `${styles.tableHeaders} ${styles.bannedColumns}`,
      rowClass: `${styles.tableRow} ${styles.bannedColumns}`,
      cells: ["person:104", 160, 90, "pill:60", 112, "icons:2"],
    },
    discounts: {
      title: "Discount codes",
      head: ["Code", "Discount", "Used", "Works on", "Orders brought", "Created", "Status", "Actions"],
      headClass: styles.licenseTableHeaders,
      rowClass: styles.licenseTableRow,
      cells: [140, 40, 54, 80, 70, 84, "pill:56", "icons:3"],
    },
    orders: {
      title: "Store Orders",
      head: ["Customer", "Product", "Date", "Amount", "Status", "Action"],
      headClass: styles.licenseTableHeaders,
      rowClass: styles.licenseTableRow,
      cells: ["person:150", 130, 112, 54, "pill:76", "pill:92"],
    },
  },
  resell: {
    members: MEMBERS,
    applications: {
      title: "Your Applications",
      head: ["Application", "Version", "Status", "Your licenses", "Action"],
      headClass: `${styles.licenseTableHeaders} ${styles.resellerAppsColumns}`,
      rowClass: `${styles.licenseTableRow} ${styles.resellerAppsColumns}`,
      cells: ["person:116", 34, "pill:72", 24, "icons:3"],
    },
    licenses: LICENSES,
    transactions: {
      title: "Transactions",
      head: ["Date", "Type", "Description", "Amount", "Balance"],
      headClass: `${styles.licenseTableHeaders} ${styles.transactionsColumns}`,
      rowClass: `${styles.licenseTableRow} ${styles.transactionsColumns}`,
      cells: [116, "pill:108", 230, 62, 62],
    },
  },
};

// Texts are never all equally long.
const LENGTHS = [1, 0.78, 0.92, 0.7, 0.86, 0.96, 0.74, 0.88, 0.8, 0.94];

function readCounts(panel) {
  try {
    return JSON.parse(window.localStorage.getItem(storageKey(panel)) || "{}");
  } catch {
    return {};
  }
}

/** Keeps how long each list was, so next time its skeleton is as long as the list that follows. */
export function useRememberedCounts(panel, counts, isReady) {
  const known = JSON.stringify(Object.fromEntries(Object.entries(counts).filter(([, count]) => count > 0)));
  useEffect(() => {
    if (!isReady) return;
    try {
      window.localStorage.setItem(storageKey(panel), JSON.stringify({ ...readCounts(panel), ...JSON.parse(known) }));
    } catch {
      // Without storage the skeletons have their usual length.
    }
  }, [panel, known, isReady]);
}

function useRows(panel, name, fallback) {
  const [rows, setRows] = useState(fallback);
  useBrowserLayoutEffect(() => {
    const count = Number(readCounts(panel)[name]);
    if (count > 0) setRows(Math.min(10, count));
  }, [panel, name]);
  return rows;
}

function Cell({ spec, length }) {
  const [kind, size] = typeof spec === "number" ? ["text", spec] : spec.split(":");
  const width = Math.round(Number(size) * length);
  if (kind === "icons") {
    return (
      <span className={styles.skRow}>
        {Array.from({ length: Number(size) }, (_, index) => (
          <SkeletonBlock key={index} className={styles.skIcon} />
        ))}
      </span>
    );
  }
  if (kind === "person") {
    return (
      <span className={styles.skRow}>
        <SkeletonBlock className={styles.skPicture} />
        <SkeletonBlock className={styles.skText} style={{ width }} />
      </span>
    );
  }
  return <SkeletonBlock className={kind === "pill" ? styles.skPill : styles.skText} style={{ width: kind === "pill" ? Number(size) : width }} />;
}

/** The rows of a table that is loading, for inside its real `tableList`. */
export function SkeletonRows({ panel = "admin", of, rows: fallback = 5 }) {
  const { rowClass, cells } = TABLES[panel][of];
  const rows = useRows(panel, of, fallback);
  return Array.from({ length: rows }, (_, row) => (
    <div key={row} className={rowClass} aria-hidden="true">
      {cells.map((spec, index) => (
        <div key={index}>
          <Cell spec={spec} length={LENGTHS[(row * 3 + index) % LENGTHS.length]} />
        </div>
      ))}
    </div>
  ));
}

/** The same rows where the table itself only appears together with its data. */
export function SkeletonTable({ panel = "admin", of, rows }) {
  const { head, headClass } = TABLES[panel][of];
  return (
    <div className={styles.tableList} role="status" aria-label="Loading">
      {head ? (
        <div className={headClass}>
          {head.map((label) => (
            <div key={label}>{label}</div>
          ))}
        </div>
      ) : null}
      <SkeletonRows panel={panel} of={of} rows={rows} />
    </div>
  );
}

function TableCard({ panel, of }) {
  return (
    <section className={styles.tableModule}>
      <div className={styles.tableHeader}>
        <div>
          <h2 className={styles.noSpaceBottom}>{TABLES[panel][of].title}</h2>
          {TABLES[panel][of].hint ? <p className={styles.tableHeaderHint}>{TABLES[panel][of].hint}</p> : null}
        </div>
      </div>
      <div className={styles.tableContent}>
        <SkeletonTable panel={panel} of={of} />
      </div>
    </section>
  );
}

/** Notifications, log entries and other lists of cards. */
export function SkeletonNotes({ panel = "admin", of = "notifications", rows: fallback = 3 }) {
  const rows = useRows(panel, of, fallback);
  if (of === "notifications") {
    return (
      <div className={styles.news} role="status" aria-label="Loading">
        <div className={styles.newsHead}>
          <h2>{panel === "admin" ? "Published" : "News"}</h2>
          <SkeletonBlock style={{ width: 92, height: 13 }} />
        </div>
        {Array.from({ length: Math.min(rows, 6) }, (_, index) => (
          <div key={index} className={`${styles.newsRow} ${styles.skNews}`}>
            <div className={styles.newsDate}>
              <SkeletonBlock style={{ width: 34, height: 26 }} />
              <SkeletonBlock style={{ width: 54, height: 11, marginTop: 9 }} />
              <SkeletonBlock className={styles.skNewsIcon} />
            </div>
            <div className={styles.newsBody}>
              <SkeletonBlock style={{ width: 74, height: 12, margin: "4px 0" }} />
              <SkeletonBlock style={{ width: `${38 * LENGTHS[index]}%`, height: 18, marginTop: 11 }} />
              <SkeletonBlock style={{ width: `${74 * LENGTHS[index + 1]}%`, height: 13, marginTop: 15 }} />
              <SkeletonBlock style={{ width: 170, height: 13, marginTop: 22 }} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={styles.noteList} role="status" aria-label="Loading">
      {Array.from({ length: Math.min(rows, 6) }, (_, index) => (
        <div key={index} className={styles.note}>
          <SkeletonBlock className={styles.noteIcon} />
          <div className={styles.noteBody}>
            <SkeletonBlock style={{ width: `${34 * LENGTHS[index]}%`, height: 18, marginTop: 3 }} />
            <SkeletonBlock style={{ width: `${70 * LENGTHS[index + 1]}%`, height: 13, marginTop: 14 }} />
            <SkeletonBlock style={{ width: 190, height: 13, marginTop: 20 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A few entries in the shape of the bell menu. */
export function SkeletonBell() {
  return [150, 190, 120].map((width) => (
    <div key={width} className={styles.topbarNotifItem} aria-hidden="true">
      <SkeletonBlock className={styles.skIcon} />
      <span className={styles.topbarNotifItemBody}>
        <SkeletonBlock className={styles.skText} style={{ width }} />
        <SkeletonBlock className={styles.skText} style={{ width: width + 60 }} />
      </span>
    </div>
  ));
}

/** A card of this height: a heading and its content, or in a low one a picture and two lines. */
function Card({ height, className = "" }) {
  if (height < 110) {
    return (
      <div className={`${styles.skCard} ${styles.skCardLow} ${className}`} style={{ height }}>
        <SkeletonBlock className={styles.skIcon} />
        <span>
          <SkeletonBlock className={styles.skText} style={{ width: 96 }} />
          <SkeletonBlock className={styles.skText} style={{ width: 150, marginTop: 7 }} />
        </span>
      </div>
    );
  }
  return (
    <div className={`${styles.skCard} ${className}`} style={{ height }}>
      <SkeletonBlock style={{ width: 160, maxWidth: "50%", height: 18 }} />
      <SkeletonBlock style={{ width: 280, maxWidth: "80%", height: 12 }} />
      <SkeletonBlock className={styles.skFill} />
    </div>
  );
}

/** Settings, logs and other cards made of a heading and lines. */
function LinesCard({ lines = 4 }) {
  return (
    <section className={styles.settingsCard}>
      <div className={styles.settingsCardHeader}>
        <SkeletonBlock style={{ width: 150, height: 20 }} />
        <SkeletonBlock style={{ width: 290, maxWidth: "100%", height: 13, marginTop: 12 }} />
      </div>
      <div className={styles.skLines}>
        {Array.from({ length: lines }, (_, index) => (
          <SkeletonBlock key={index} style={{ width: `${88 * LENGTHS[index]}%`, height: 16 }} />
        ))}
      </div>
    </section>
  );
}

function WelcomeSkeleton({ links }) {
  return (
    <section className={styles.welcomeHub}>
      <div className={styles.welcomeHero}>
        <img className={styles.welcomeLogo} src="/images/phantom-cheats-header.png" alt="" />
        <SkeletonBlock style={{ width: 380, maxWidth: "100%", height: 16 }} />
      </div>
      <Card height={70} />
      <div className={styles.welcomeQuickLinks}>
        <div className={styles.welcomeQuickLinksHead}>
          <h2>Quick Links</h2>
          <SkeletonBlock style={{ width: 260, height: 13, marginTop: 9 }} />
        </div>
        <div className={styles.welcomeQuickGrid}>
          {Array.from({ length: links }, (_, index) => (
            <div key={index} className={styles.welcomeQuickCard}>
              <SkeletonBlock className={styles.welcomeQuickIcon} />
              <span className={styles.welcomeQuickCopy}>
                <SkeletonBlock style={{ width: 90 * LENGTHS[index % 10], height: 13 }} />
                <SkeletonBlock style={{ width: 190 * LENGTHS[(index + 3) % 10], height: 11, marginTop: 5 }} />
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className={styles.welcomeMetrics}>
        {[0, 1, 2, 3].map((index) => (
          <Card key={index} height={66} />
        ))}
      </div>
    </section>
  );
}

/** One tab in its own layout, without its data. */
export function PanelViewSkeleton({ panel = "admin", view }) {
  const table = (of) => <TableCard panel={panel} of={of} />;
  switch (view) {
    case "welcome":
      return <WelcomeSkeleton links={panel === "admin" ? 13 : 12} />;
    case "applications":
      return (
        <>
          <LicenseMetrics />
          {panel === "admin" ? <Card height={292} /> : null}
          {table("applications")}
          <div className={styles.taGrid}>
            <Card height={300} className={styles.taSpan5} />
            <Card height={300} className={styles.taSpan7} />
          </div>
        </>
      );
    case "licenses":
      return (
        <>
          <LicenseMetrics />
          <Card height={105} />
          {table("licenses")}
        </>
      );
    case "transactions":
      return (
        <>
          <StatCardsSkeleton isCompact labels={["Transactions", "Purchases", "Purchase Value", "Balance Top-ups"]} />
          <Card height={76} />
          {table("transactions")}
        </>
      );
    case "resellers":
      return (
        <>
          <ResellerMetrics loading />
          {table("resellers")}
        </>
      );
    case "deposit-plans":
      return (
        <>
          <DepositPlanMetrics loading />
          {table("deposits")}
        </>
      );
    case "changelogs":
      return table("changelogs");
    case "banned-users":
      return table("banned");
    case "team":
      return (
        <>
          <LinesCard />
          <LinesCard lines={3} />
        </>
      );
    case "notifications":
      return (
        <>
          {panel === "admin" ? <Card height={548} /> : null}
          <SkeletonNotes panel={panel} />
        </>
      );
    case "threat-logs":
    case "protection-logs":
      return <SkeletonNotes panel={panel} of="logs" rows={5} />;
    case "store":
      return (
        <>
          <StatCardsSkeleton labels={["Revenue, 30 days", "Sales, 30 days", "Customers", "Unpaid orders, 30 days"]} />
          <div className={styles.taGrid}>
            <Card height={696} className={styles.taSpan7} />
            <Card height={696} className={styles.taSpan5} />
            <Card height={420} className={styles.taSpan5} />
            <Card height={420} className={styles.taSpan7} />
          </div>
        </>
      );
    case "store-orders":
      return table("orders");
    case "store-tickets":
      return (
        <>
          <StatCardsSkeleton labels={["Waiting for you", "Answered", "Closed", "All tickets"]} />
          <Card height={640} />
        </>
      );
    case "store-discounts":
      return (
        <>
          <StatCardsSkeleton labels={["Orders with a code, 30 days", "Paid with a code, 30 days", "Given away, 30 days", "Share of all orders"]} />
          <div className={styles.taGrid}>
            <Card height={466} className={styles.taSpan7} />
            <Card height={466} className={styles.taSpan5} />
          </div>
          {table("discounts")}
        </>
      );
    case "deposit":
      return <CatalogSkeleton />;
    case "faq":
      return (
        <div className={styles.skStack}>
          {Array.from({ length: 9 }, (_, index) => (
            <Card key={index} height={58} />
          ))}
        </div>
      );
    default:
      return (
        <>
          <LinesCard />
          <LinesCard lines={5} />
        </>
      );
  }
}

function CatalogSkeleton() {
  return (
    <div className={styles.skCatalog}>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <Card key={index} height={176} />
      ))}
    </div>
  );
}

// How many entries each group of the side menu has.
const MENUS = { admin: [2, 4, 5, 2, 3, 3], resell: [2, 4, 2, 3] };

/**
 * The whole panel while access is still being checked: side menu, top bar and the tab that will open.
 * `readView` returns that tab and `isGuest` whether nobody is signed in here; both are only known in the browser.
 * The page from the server therefore holds both the panel and the login, and a script picks one before anything is
 * drawn, together with the theme saved under `themeKey`. `sessionKey` is where a session would be stored, resellers
 * are marked by FirstPaintScript.
 */
function markBoot(themeLight, themeKey, sessionKey) {
  try {
    const main = document.currentScript.parentElement;
    main.classList.toggle(themeLight, localStorage.getItem(themeKey) === "light");
    const isKnown = sessionKey ? localStorage.getItem(sessionKey) : document.documentElement.hasAttribute("data-signed-in");
    if (!isKnown && !new URLSearchParams(location.search).has("code")) main.setAttribute("data-guest", "");
  } catch {
    // Without storage it starts as the panel in its usual colours.
  }
}

export function PanelBootSkeleton({ panel, titles, groups, readView, isGuest, themeKey, sessionKey = "" }) {
  const [known, setKnown] = useState(null);
  useBrowserLayoutEffect(() => {
    setKnown({ view: readView(), isGuest: isGuest() });
    // Read once, as the panel does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (known?.isGuest) return <SignInSkeleton panel={panel} />;
  const view = known?.view;
  return (
    <>
    {known ? null : (
      <>
        <script
          dangerouslySetInnerHTML={{
            __html: `(${markBoot.toString()})(${[styles.themeLight, themeKey, sessionKey].map((value) => JSON.stringify(value)).join()})`,
          }}
        />
        <SignInSkeleton panel={panel} className={styles.bootGuest} />
      </>
    )}
    <div className={`${styles.adminLayout} ${styles.bootPanel}`} role="status" aria-busy="true" aria-label="Loading panel">
      <header className={styles.adminTopbar}>
        <SkeletonBlock className={styles.skButton} />
        <SkeletonBlock className={styles.skSearch} />
        <span className={styles.skTools}>
          <SkeletonBlock className={styles.skButton} style={{ width: 126 }} />
          <SkeletonBlock className={styles.skButton} />
          <SkeletonBlock className={styles.skButton} />
          <SkeletonBlock className={styles.skButton} style={{ width: 140 }} />
        </span>
      </header>
      <div className={styles.adminBody}>
        <aside className={styles.adminSidebar}>
          <SidebarBrand />
          <div className={styles.adminSidebarScroll}>
            {MENUS[panel].map((count, group) => (
              <div key={group} className={styles.adminNavSection}>
                <div className={styles.adminNavSectionLabel}>
                  <SkeletonBlock style={{ width: 84 * LENGTHS[group], height: 9, margin: "3px 0" }} />
                </div>
                <div className={styles.adminNavItems}>
                  {Array.from({ length: count }, (_, index) => (
                    <div key={index} className={styles.adminNavItem}>
                      <SkeletonBlock style={{ width: 16, height: 16, borderRadius: 4 }} />
                      <SkeletonBlock style={{ width: 104 * LENGTHS[(group * 2 + index) % 10], height: 12, margin: "4px 0" }} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className={styles.adminSidebarFooter}>
            <div className={styles.skProfile}>
              <SkeletonBlock className={styles.skButton} />
              <span>
                <SkeletonBlock style={{ width: 92, height: 12 }} />
                <SkeletonBlock style={{ width: 66, height: 10, marginTop: 7 }} />
              </span>
            </div>
          </div>
        </aside>
        <div className={styles.adminMain}>
          <div className={styles.adminContent}>
            <div className={styles.dashboard}>
              {view ? <PanelHeading root={panel === "admin" ? "Admin" : "Reseller"} group={groups[view]} title={titles[view]} /> : null}
              {view ? (
                <PanelViewSkeleton panel={panel} view={view} />
              ) : (
                <>
                  <StatCardsSkeleton />
                  <Card height={420} />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
