"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import ProductImageLightbox from "./ProductImageLightbox";
import { Children, createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgePercent,
  Ban,
  CalendarDays,
  Camera,
  Activity,
  AppWindow,
  Bold,
  CircuitBoard,
  Keyboard,
  Settings,
  Wifi,
  Check,
  Link2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleArrowDown,
  CircleArrowUp,
  CircleCheck,
  CircleX,
  Clock3,
  Copy,
  Cpu,
  Download,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  Gamepad2,
  Hash,
  HardDrive,
  Headphones,
  HelpCircle,
  House,
  KeyRound,
  Layers,
  ListChecks,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  MapPinOff,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  Monitor,
  Send,
  ShieldCheck,
  Underline,
  ShieldX,
  ShoppingCart,
  Snowflake,
  Sparkles,
  ExternalLink,
  Megaphone,
  Pencil,
  Plus,
  Play,
  Pause,
  RefreshCw,
  Rocket,
  Loader2,
  Images,
  Info,
  Search,
  Star,
  Store,
  Tags,
  TicketPercent,
  Trash2,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { computeAverageRating } from "../../lib/myvouches";
import { bioGalleryHeroVideo } from "../../lib/bio-data";
import resellStyles from "./ResellProgramPage.module.css";
import {
  apexLegendsFeatures,
  callOfDutyFeatures,
  fortniteFeatures,
  hwidSpooferFeatures,
  kbmAimAssistFeatures,
  productFeatures,
  robRunFeatures,
  temporarySpooferFeatures,
} from "../../lib/product-features";
import siteData from "../data/site-data.json";
import { ProductPaymentMethods } from "./ProductPaymentMethods";
import { PurchaseCountryFlag } from "./PurchaseCountryFlag";
import { SkeletonBlock, LoaderCardSkeleton } from "./Skeleton";
import { LoaderDownloadModal } from "./LoaderDownloadModal";
import { LoaderRedeemModal } from "./LoaderRedeemModal";
import HeroStats from "./HeroStats";
import useScrollReveal from "../hooks/useScrollReveal";
import { getProductGuideHref, LOADER_ERRORS_GUIDE_HREF, LOADER_INSTALLATION_GUIDE_HREF } from "../../lib/guide-links";
import { ProductCheckoutModal } from "./ProductCheckoutModal";
import {
  clearCompletedRedeem,
  loadCompletedRedeem,
  saveCompletedRedeem,
  fetchLoaderDisplayMeta,
  getInitialLoaderDisplayMetaMap,
  getStaticLoaderDisplayMetaMap,
  refreshLoaderDisplayMetaMap,
  formatLoaderAppDate,
  getLoaderAppId,
  getCachedLoaderDownloadAccess,
  resolveLoaderDownloadAccess,
  checkApplicationFrozen,
  extractDiscordProfile,
} from "../../lib/loader-redeem";
import { rememberLoaderBrand } from "../../lib/loader-brand-cookie";
import { triggerLocalLoaderLaunch } from "../../lib/loader-launch";
import {
  computeSubscriptionMetrics,
  isExpiredLinkedLicense,
  resolveRestoredSubscriptionSession,
  syncLinkedLicense,
  syncSubscriptionMetrics,
} from "../../lib/loader-subscription";
import { supabase } from "../../lib/supabase";
import { DISCORD_INVITE_URL } from "../../lib/discord";
import { loaderGuideChapters } from "../../lib/loader-guide-chapters";
import { LOGIN_GUEST_FAQ_ITEMS, LOGIN_LOGGED_IN_FAQ_ITEMS } from "../../lib/login-faq";
import {
  CHECKOUT_EMAIL_KEY,
  hasKomerzaProduct,
  isKomerzaConfigured,
  KOMERZA_COUPON_MAX_LENGTH,
  readCheckoutCoupon,
  readCheckoutEmail,
  startKomerzaCheckout,
  validateKomerzaCoupon,
} from "../../lib/komerza";
import { useAuthUser, useIsClient } from "../../lib/use-auth-user";

const navItems = [
  { href: "/", label: "Home", key: "home", icon: House },
  { href: "/loader", label: "Loader", key: "loader", icon: Monitor },
  { href: "/reviews", label: "Reviews", key: "reviews", icon: Star },
];

const navOtherItems = [
  { href: "/guide", label: "Instructions", key: "guide", icon: ListChecks, tone: "guide" },
  { href: "/ai-support", label: "AI-Support", key: "ai-support", icon: Sparkles, tone: "ai" },
  { href: "/resell-program", label: "Resell program", key: "resell-panel", icon: Store, tone: "resell" },
  { href: "/bio", label: "Bio", key: "bio", icon: User, tone: "bio" },
  { href: "/terms", label: "Terms", key: "terms", icon: FileText, tone: "terms" },
];

const navOtherActiveKeys = new Set(navOtherItems.map((item) => item.key));

const modeColors = ["#E5990D", "#0886EB", "#12AD81", "#252525"];
const modeDotColors = ["#22c55e", "#22c55e", "#ef4444", "#ef4444"];
const featureSlugs = ["prefix", "gwiazdki", "keys", "sklep-czas", "codzienna"];
const homeGameProducts = [
  { name: "Rainbow Six Lite", price: "9.99 USD", oldPrice: "14.99 USD", tags: ["# New"] },
  { name: "Rainbow Six Premium", price: "14.99 USD", oldPrice: "24.99 USD", tags: ["# Premium"] },
  {
    slug: "permanent-spoofer",
    name: "HWID Spoofer",
    price: "14.99 USD",
    oldPrice: "24.99 USD",
    image: "/images/perm-spoofer.png",
    tags: ["# Best"],
  },
];
const homeGameCards = Array.from({ length: 8 }, (_, index) => ({
  id: `rainbow-six-${index + 1}`,
  name: "Rainbow Six",
  image: "/images/rainbow-six-card.png",
  products: homeGameProducts,
}));
function SolidProductsIcon({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M5.7 3.6h4.65c.86 0 1.55.7 1.55 1.55V9.8c0 .86-.7 1.55-1.55 1.55H5.7c-.86 0-1.55-.7-1.55-1.55V5.15c0-.86.7-1.55 1.55-1.55Zm7.95 0h4.65c.86 0 1.55.7 1.55 1.55V9.8c0 .86-.7 1.55-1.55 1.55h-4.65c-.86 0-1.55-.7-1.55-1.55V5.15c0-.86.7-1.55 1.55-1.55ZM5.7 12.65h4.65c.86 0 1.55.7 1.55 1.55v4.65c0 .86-.7 1.55-1.55 1.55H5.7c-.86 0-1.55-.7-1.55-1.55V14.2c0-.86.7-1.55 1.55-1.55Zm7.95 0h4.65c.86 0 1.55.7 1.55 1.55v4.65c0 .86-.7 1.55-1.55 1.55h-4.65c-.86 0-1.55-.7-1.55-1.55V14.2c0-.86.7-1.55 1.55-1.55Z"
      />
      <path fill="#fff" d="M6.45 5.75h3.2v1.05h-3.2V5.75Zm7.95 9.05h3.2v1.05h-3.2V14.8Z" opacity=".22" />
    </svg>
  );
}

function imgFromAsset(asset) {
  if (!asset) return "";
  if (typeof asset === "string") return asset;
  if (asset.url) return asset.url;
  return "";
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

function scrollTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

const CART_STORAGE_KEY = "phantom-cheats.com-cart";
const CART_EVENT = "phantom-cheats.com-cart-change";

function CartBasketIcon({ size = 19 }) {
  return (
    <svg className="cart-basket-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7.1 8.3h11.74c1.45 0 2.5 1.38 2.1 2.78l-.98 3.46a3.7 3.7 0 0 1-3.56 2.69H9.76a3.7 3.7 0 0 1-3.61-2.89L4.2 5.7H2.95a1.05 1.05 0 0 1 0-2.1h1.73c.73 0 1.37.5 1.54 1.21l.88 3.49Z"
      />
      <path fill="rgba(255,255,255,.82)" d="M9.3 20.42a1.72 1.72 0 1 0 0-3.44 1.72 1.72 0 0 0 0 3.44Zm7.74 0a1.72 1.72 0 1 0 0-3.44 1.72 1.72 0 0 0 0 3.44Z" />
      <path fill="rgba(255,255,255,.32)" d="M8.03 10.25h10.44l-.62 2.2H8.55l-.52-2.2Z" />
    </svg>
  );
}

function priceParts(price = "") {
  const parts = String(price).trim().split(/\s+/);
  const numeric = Number((parts[0] || "0").replace(",", "."));

  return {
    value: Number.isFinite(numeric) ? numeric : 0,
    currency: parts.slice(1).join(" ") || "USD",
  };
}

function normalizeCartItems(items) {
  if (!Array.isArray(items)) return [];

  return items
    .map((item) => ({
      id: String(item.id || ""),
      slug: String(item.slug || ""),
      name: String(item.name || "Product"),
      variant: String(item.variant || "1 Day"),
      price: String(item.price || "0.00 USD"),
      priceValue: Number(item.priceValue || priceParts(item.price).value || 0),
      currency: String(item.currency || priceParts(item.price).currency || "USD"),
      image: String(item.image || "/images/best-seller-product.png"),
      quantity: Math.max(1, Number(item.quantity || 1)),
    }))
    .filter((item) => item.id);
}

function readCookieCartItems() {
  if (typeof document === "undefined") return [];

  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${CART_STORAGE_KEY}=`));

  if (!cookie) return [];

  try {
    return normalizeCartItems(JSON.parse(decodeURIComponent(cookie.split("=").slice(1).join("="))));
  } catch {
    return [];
  }
}

function writeCookieCartItems(items) {
  if (typeof document === "undefined") return;

  document.cookie = `${CART_STORAGE_KEY}=${encodeURIComponent(JSON.stringify(items))}; path=/; max-age=2592000; samesite=lax`;
}

function readCartItems() {
  if (typeof window === "undefined") return [];

  try {
    if (window.localStorage) {
      return normalizeCartItems(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) || "[]"));
    }
  } catch {
    const cookieItems = readCookieCartItems();
    if (cookieItems.length) return cookieItems;
  }

  const cookieItems = readCookieCartItems();
  if (cookieItems.length) return cookieItems;

  return normalizeCartItems(window.__phantomCheatsComCartItems || []);
}

function persistCartItems(items) {
  if (typeof window === "undefined") return [];

  const normalized = normalizeCartItems(items);

  try {
    if (window.localStorage) {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // Keep cart usable when browser storage is unavailable.
  }

  window.__phantomCheatsComCartItems = normalized;
  writeCookieCartItems(normalized);
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: normalized }));

  return normalized;
}

function useCartItems() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    function refresh() {
      setItems(readCartItems());
    }

    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener(CART_EVENT, refresh);

    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(CART_EVENT, refresh);
    };
  }, []);

  function save(nextItems) {
    setItems(persistCartItems(nextItems));
  }

  return [items, save];
}

function cartTotalQuantity(items) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

function cartSubtotal(items) {
  return items.reduce((sum, item) => sum + item.priceValue * item.quantity, 0);
}

function formatCartMoney(value, currency = "USD") {
  return `${Number(value || 0).toFixed(2)} ${currency}`;
}

function cartItemFromProduct(product, variant) {
  const price = priceParts(variant.price);
  const variantSlug = productSlug(variant.label);

  return {
    id: `${product.slug}-${variantSlug}`,
    slug: product.slug,
    name: product.name,
    variant: variant.label,
    price: variant.price,
    priceValue: price.value,
    currency: price.currency,
    image: product.image,
    quantity: 1,
  };
}

function addProductToCart(product, variant) {
  const item = cartItemFromProduct(product, variant);
  const current = readCartItems();
  const existing = current.find((entry) => entry.id === item.id);
  const next = existing
    ? current.map((entry) => (entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry))
    : [...current, item];

  return persistCartItems(next);
}

function CustomScrollbar() {
  const [bar, setBar] = useState({ height: 0, top: 0, visible: false });

  useEffect(() => {
    let frame = 0;

    function update() {
      const doc = document.documentElement;
      const scrollHeight = doc.scrollHeight;
      const viewportHeight = window.innerHeight;
      const maxScroll = Math.max(scrollHeight - viewportHeight, 0);

      if (!maxScroll) {
        setBar({ height: 0, top: 0, visible: false });
        return;
      }

      const height = Math.max((viewportHeight / scrollHeight) * viewportHeight, 48);
      const top = (window.scrollY / maxScroll) * (viewportHeight - height);
      setBar({ height, top, visible: true });
    }

    function scheduleUpdate() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }

    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, []);

  return (
    <div className="custom-scrollbar" aria-hidden="true">
      <span
        style={{
          height: `${bar.height}px`,
          transform: `translate3d(0, ${bar.top}px, 0)`,
          opacity: bar.visible ? 1 : 0,
        }}
      />
    </div>
  );
}

function applyBrandName(text, brandName) {
  if (!brandName || !text) return text;
  return String(text).replace(/phantom-cheats\.com/gi, brandName);
}

function hexToRgbTuple(hex) {
  const raw = String(hex || "").trim().toLowerCase();
  const stripped = raw.replace(/^#/, "");
  let r = 0;
  let g = 0;
  let b = 0;
  if (/^[0-9a-f]{6}$/.test(stripped)) {
    r = parseInt(stripped.slice(0, 2), 16);
    g = parseInt(stripped.slice(2, 4), 16);
    b = parseInt(stripped.slice(4, 6), 16);
  } else if (/^[0-9a-f]{3}$/.test(stripped)) {
    r = parseInt(stripped[0] + stripped[0], 16);
    g = parseInt(stripped[1] + stripped[1], 16);
    b = parseInt(stripped[2] + stripped[2], 16);
  } else {
    return null;
  }
  return [r, g, b];
}

function buildBrandColorVars(color) {
  const tuple = hexToRgbTuple(color);
  if (!tuple) return null;
  const [r, g, b] = tuple;
  const dark = [
    Math.round(r * 0.75),
    Math.round(g * 0.75),
    Math.round(b * 0.75),
  ];
  const light = [
    Math.min(255, Math.round(r + (255 - r) * 0.22)),
    Math.min(255, Math.round(g + (255 - g) * 0.22)),
    Math.min(255, Math.round(b + (255 - b) * 0.22)),
  ];
  return {
    "--primary": `rgb(${r}, ${g}, ${b})`,
    "--primary-rgb": `${r}, ${g}, ${b}`,
    "--primary-dark": `rgb(${dark[0]}, ${dark[1]}, ${dark[2]})`,
    "--primary-soft": `rgba(${r}, ${g}, ${b}, 0.2)`,
    "--primary-start": `rgb(${r}, ${g}, ${b})`,
    "--primary-end": `rgb(${light[0]}, ${light[1]}, ${light[2]})`,
    "--primary-gradient": `linear-gradient(135deg, rgb(${r}, ${g}, ${b}) 0%, rgb(${light[0]}, ${light[1]}, ${light[2]}) 100%)`,
    "--loader-brand-color": `rgb(${r}, ${g}, ${b})`,
  };
}

function DismissableAnnounceBar({ storageKey, className, href, children, onDismiss }) {
  const [dismissed, setDismissed] = useState(false);

  useLayoutEffect(() => {
    try { if (localStorage.getItem(storageKey) === "1") setDismissed(true); } catch {}
  }, [storageKey]);

  if (dismissed) return null;

  function dismiss(e) {
    e.preventDefault();
    e.stopPropagation();
    try { localStorage.setItem(storageKey, "1"); } catch {}
    setDismissed(true);
    onDismiss?.();
  }

  const Tag = href ? "a" : "div";
  const tagProps = href ? { href, className: `site-announce-bar ${className || ""}`.trim() } : { className: `site-announce-bar ${className || ""}`.trim() };

  return (
    <Tag {...tagProps} role="status">
      {children}
      <button className="site-announce-close" onClick={dismiss} aria-label="Dismiss">
        <X size={12} />
      </button>
    </Tag>
  );
}

export function PageChrome({ active, children, brand }) {
  useScrollReveal();

  const [visibleCount, setVisibleCount] = useState(2);
  useLayoutEffect(() => {
    let count = 0;
    try { if (localStorage.getItem("ann-compat") !== "1") count++; } catch {}
    try { if (localStorage.getItem("ann-robrun") !== "1") count++; } catch {}
    setVisibleCount(count);
  }, []);

  const brandVars = brand
    ? { ...buildBrandColorVars(brand.color), "--site-announce-height": "0px" }
    : visibleCount === 0
    ? { "--site-announce-height": "0px" }
    : visibleCount === 1
    ? { "--site-announce-height": "26px" }
    : null;

  return (
    <div
      className={`site-shell${brand ? " site-shell--branded" : ""}`}
      style={brandVars || undefined}
    >
      {brand ? null : (
        <div suppressHydrationWarning>
          <DismissableAnnounceBar storageKey="ann-compat" className="site-announce-bar--compat" onDismiss={() => setVisibleCount((c) => Math.max(0, c - 1))}>
            <img src="/images/guide-icons/fortnite.png" alt="Fortnite" className="site-announce-icon" />
            <img src="/images/guide-icons/apex-legends.png" alt="Apex Legends" className="site-announce-icon" />
            <img src="/images/guide-icons/call-of-duty.png" alt="Call of Duty" className="site-announce-icon" />
            <img src="/images/guide-icons/rob-run.png" alt="Rob Run" className="site-announce-icon" />
            <span>ALL CHEATS ARE COMPATIBLE WITH THE LATEST VERSION OF WINDOWS 11 26H2</span>
          </DismissableAnnounceBar>
          <DismissableAnnounceBar storageKey="ann-robrun" className="site-announce-bar--link" href="/product/rob-run" onDismiss={() => setVisibleCount((c) => Math.max(0, c - 1))}>
            <img src="/images/guide-icons/rob-run.png" alt="Rob Run" className="site-announce-icon" />
            <span>ROB RUN <strong>2.99$</strong> EXTERNAL CHEAT JUST RELEASED!</span>
            <strong className="site-announce-cta">PURCHASE NOW!</strong>
          </DismissableAnnounceBar>
        </div>
      )}
      <HeroBackdrop />
      {brand ? <div className="branded-grid-bg" aria-hidden="true" /> : null}
      <Navbar active={active} brand={brand} />
      {children}
      {brand ? null : <Footer />}
      <CustomScrollbar />
    </div>
  );
}

function HeroBackdrop() {
  return <div className="hero-backdrop" aria-hidden="true" />;
}

function FilledCartIcon({ size = 18 }) {
  return (
    <svg className="filled-cart-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M3.6 3.2c-.55 0-1 .45-1 1s.45 1 1 1h1.34l1.84 8.98A3.4 3.4 0 0 0 10.11 17h6.96a3.4 3.4 0 0 0 3.24-2.37l1.08-3.37A2.6 2.6 0 0 0 18.91 7.9H7.05l-.51-2.5a2.75 2.75 0 0 0-2.69-2.2H3.6Z"
      />
      <path
        fill="currentColor"
        d="M9.2 21a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Zm8.2 0a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z"
      />
    </svg>
  );
}

function DiscordIcon({ size = 15 }) {
  return (
    <svg className="discord-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20.32 4.37A19.8 19.8 0 0 0 15.36 2.84a.07.07 0 0 0-.08.04c-.21.38-.45.88-.62 1.27a18.4 18.4 0 0 0-5.52 0 12.9 12.9 0 0 0-.63-1.27.08.08 0 0 0-.08-.04A19.7 19.7 0 0 0 3.47 4.38a.07.07 0 0 0-.03.03C.3 9.09-.54 13.65-.12 18.15c0 .02.01.05.03.06a19.9 19.9 0 0 0 6.08 3.07.08.08 0 0 0 .09-.03c.47-.64.89-1.32 1.24-2.03a.08.08 0 0 0-.04-.1 13.2 13.2 0 0 1-1.9-.9.08.08 0 0 1 0-.13c.13-.1.26-.2.38-.3a.08.08 0 0 1 .08-.01c3.96 1.8 8.25 1.8 12.17 0a.08.08 0 0 1 .08.01c.13.1.25.2.39.3a.08.08 0 0 1 0 .13c-.6.36-1.23.66-1.9.9a.08.08 0 0 0-.04.1c.36.7.78 1.39 1.24 2.03a.08.08 0 0 0 .09.03 19.9 19.9 0 0 0 6.09-3.07.08.08 0 0 0 .03-.06c.5-5.2-.84-9.72-3.6-13.74a.06.06 0 0 0-.03-.04ZM8.02 15.41c-1.19 0-2.17-1.09-2.17-2.43 0-1.33.96-2.42 2.17-2.42 1.22 0 2.2 1.1 2.17 2.42 0 1.34-.96 2.43-2.17 2.43Zm7.97 0c-1.19 0-2.17-1.09-2.17-2.43 0-1.33.96-2.42 2.17-2.42 1.22 0 2.2 1.1 2.17 2.42 0 1.34-.95 2.43-2.17 2.43Z"
      />
    </svg>
  );
}

function Brand({ compact = false, brand }) {
  if (brand) {
    return (
      <span className={`brand-link brand-link--static ${compact ? "brand-link--compact" : ""}`}>
        <span className="brand-logo">
          {brand.logo ? (
            <img src={brand.logo} alt={brand.brandName || "Brand"} />
          ) : (
            <img src="/images/phantom.png" alt={brand.brandName || "Brand"} />
          )}
        </span>
        <span className="brand-name">{brand.brandName || "phantom-cheats.com"}</span>
      </span>
    );
  }
  return (
    <Link className={`brand-link ${compact ? "brand-link--compact" : ""}`} href="/">
      <span className="brand-logo">
        <img src="/images/phantom.png" alt="phantom-cheats.com" />
      </span>
      <span className="brand-name">phantom-cheats.com</span>
    </Link>
  );
}

const SITE_RESPONSE_HISTORY_LIMIT = 60;

function SiteResponseChart({ history }) {
  const width = 600;
  const height = 150;
  const pad = { l: 38, r: 14, t: 12, b: 22 };
  const gridStroke = "rgba(255,255,255,0.06)";
  const labelFill = "#7c7c7c";
  const metaFill = "#bdbdbd";

  if (history.length < 2) {
    return <div className="site-response-chart-empty">Collecting response samples…</div>;
  }

  const values = history.map((h) => h.ms);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const yMax = Math.max(max, 50);
  const yMin = 0;
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const xStep = innerW / Math.max(history.length - 1, 1);
  const y = (v) => pad.t + innerH - ((v - yMin) / (yMax - yMin)) * innerH;
  const x = (i) => pad.l + i * xStep;
  const linePath = history.map((h, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(h.ms).toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L${x(history.length - 1).toFixed(1)},${(pad.t + innerH).toFixed(1)} L${x(0).toFixed(1)},${(pad.t + innerH).toFixed(1)} Z`;
  const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  const gridLevels = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(yMin + f * (yMax - yMin)));
  const last = history[history.length - 1];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="site-response-chart" role="img" aria-label="Response time chart">
      {gridLevels.map((g, i) => (
        <g key={i}>
          <line x1={pad.l} x2={width - pad.r} y1={y(g)} y2={y(g)} stroke={gridStroke} strokeWidth="1" />
          <text x={pad.l - 6} y={y(g) + 3} textAnchor="end" fontSize="9" fill={labelFill}>
            {g}ms
          </text>
        </g>
      ))}
      <path d={areaPath} className="site-response-chart-area" />
      <path d={linePath} className="site-response-chart-line" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(history.length - 1)} cy={y(last.ms)} r="3" className="site-response-chart-point" strokeWidth="1.5" />
      <text x={width - pad.r} y={height - 6} textAnchor="end" fontSize="9" fill={labelFill}>
        now
      </text>
      <text x={pad.l} y={height - 6} textAnchor="start" fontSize="9" fill={labelFill}>
        -{history.length}s
      </text>
      <text x={width - pad.r} y={pad.t + 8} textAnchor="end" fontSize="9" fill={metaFill}>
        cur {last.ms}ms · avg {avg}ms · min {min}ms · max {max}ms
      </text>
    </svg>
  );
}

function SiteResponseMonitor({ preview = false, portalRef = null }) {
  const [responseMs, setResponseMs] = useState(null);
  const [history, setHistory] = useState([]);
  const [region, setRegion] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer = null;
    let regionFetched = false;

    async function ping() {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      if (!origin) return;
      const target = `${origin.replace(/\/+$/, "")}/api/ping?t=${Date.now()}`;
      const start = performance.now();
      try {
        const res = await fetch(target, { method: "GET", cache: "no-store" });
        if (!regionFetched && res.ok) {
          regionFetched = true;
          const data = await res.json().catch(() => null);
          if (data?.region) setRegion(String(data.region));
        }
      } catch {
        // ignore — round-trip still measured
      }
      if (cancelled) return;
      const ms = Math.round(performance.now() - start);
      setResponseMs(ms);
      setHistory((h) => [...h, { t: Date.now(), ms }].slice(-SITE_RESPONSE_HISTORY_LIMIT));
    }

    ping();
    timer = setInterval(ping, 1000);
    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className="branded-toolbar-btn"
        onClick={() => setOpen(true)}
        title="Backend response monitor"
      >
        <Info size={13} />
        <span>Response: {responseMs == null ? "—" : `${responseMs}ms`}</span>
      </button>

      {open
        ? preview
          ? createPortal(
            <div className="site-response-overlay site-response-overlay--preview" onClick={() => setOpen(false)}>
              <div className="redeem-panel site-response-panel" onClick={(event) => event.stopPropagation()}>
                <div className="redeem-panel-header">
                  <div>
                    <div className="redeem-panel-kicker">Backend monitor</div>
                    <h3>Response time</h3>
                  </div>
                  <button type="button" className="redeem-close" aria-label="Close" onClick={() => setOpen(false)}>
                    <X size={18} />
                  </button>
                </div>

                <div className="redeem-panel-body">
                  <div className="site-response-stats">
                    <div className="site-response-stat">
                      <span className="site-response-stat-label">Current</span>
                      <strong className="site-response-stat-value">{responseMs == null ? "—" : `${responseMs}ms`}</strong>
                    </div>
                    <div className="site-response-stat">
                      <span className="site-response-stat-label">Average</span>
                      <strong className="site-response-stat-value">
                        {history.length ? `${Math.round(history.reduce((a, h) => a + h.ms, 0) / history.length)}ms` : "—"}
                      </strong>
                    </div>
                    <div className="site-response-stat">
                      <span className="site-response-stat-label">Samples</span>
                      <strong className="site-response-stat-value">{history.length}</strong>
                    </div>
                  </div>

                  <div className="site-response-chart-wrap">
                    <SiteResponseChart history={history} />
                  </div>

                  <p className="site-response-footnote">
                    Response time is measured every second against the backend REST endpoint.{" "}
                    <span className="site-response-region">
                      <span className="site-response-region-label">Region:</span>
                      <span className="site-response-region-value">{region || "—"}</span>
                    </span>
                  </p>
                </div>
              </div>
            </div>,
            portalRef?.current ?? null
          )
          : createPortal(
            <div className="site-response-overlay" onClick={() => setOpen(false)}>
              <div className="redeem-panel site-response-panel" onClick={(event) => event.stopPropagation()}>
                <div className="redeem-panel-header">
                  <div>
                    <div className="redeem-panel-kicker">Backend monitor</div>
                    <h3>Response time</h3>
                  </div>
                  <button type="button" className="redeem-close" aria-label="Close" onClick={() => setOpen(false)}>
                    <X size={18} />
                  </button>
                </div>

                <div className="redeem-panel-body">
                  <div className="site-response-stats">
                    <div className="site-response-stat">
                      <span className="site-response-stat-label">Current</span>
                      <strong className="site-response-stat-value">{responseMs == null ? "—" : `${responseMs}ms`}</strong>
                    </div>
                    <div className="site-response-stat">
                      <span className="site-response-stat-label">Average</span>
                      <strong className="site-response-stat-value">
                        {history.length ? `${Math.round(history.reduce((a, h) => a + h.ms, 0) / history.length)}ms` : "—"}
                      </strong>
                    </div>
                    <div className="site-response-stat">
                      <span className="site-response-stat-label">Samples</span>
                      <strong className="site-response-stat-value">{history.length}</strong>
                    </div>
                  </div>

                  <div className="site-response-chart-wrap">
                    <SiteResponseChart history={history} />
                  </div>

                  <p className="site-response-footnote">
                    Response time is measured every second against the backend REST endpoint.{" "}
                    <span className="site-response-region">
                      <span className="site-response-region-label">Region:</span>
                      <span className="site-response-region-value">{region || "—"}</span>
                    </span>
                  </p>
                </div>
              </div>
            </div>,
            typeof document !== "undefined" ? document.body : null
          )
        : null}
    </>
  );
}

function NavOtherMenu({ active, onNavigate }) {
  const isActive = navOtherActiveKeys.has(active);

  return (
    <li className="nav-other-wrap">
      <div className="nav-other-anchor">
        <button
          type="button"
          className={`nav-item nav-other-trigger ${isActive ? "active" : ""}`}
          aria-haspopup="menu"
          aria-expanded="false"
        >
          <ChevronDown className="nav-icon nav-other-chevron" size={16} strokeWidth={2.2} aria-hidden="true" />
          <span>Other</span>
        </button>
        <div className="nav-other-menu" role="menu" aria-label="Other links">
          <div className="nav-other-menu-panel">
            {navOtherItems.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`nav-other-link ${active === item.key ? "active" : ""}`}
                  role="menuitem"
                  onClick={onNavigate}
                >
                  <span className={`nav-other-link-icon nav-other-link-icon--${item.tone}`} aria-hidden="true">
                    <Icon size={14} strokeWidth={2.15} />
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </li>
  );
}

function Navbar({ active, brand }) {
  const [open, setOpen] = useState(false);
  const [cartItems] = useCartItems();
  const cartCount = cartTotalQuantity(cartItems);
  const { user } = useAuthUser();
  const isClient = useIsClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const getDiscordAvatar = () => {
    if (!user) return null;
    const avatar = user.user_metadata?.avatar_url;
    if (avatar) return avatar;
    return null;
  };

  const getDiscordUsername = () => {
    if (!user) return null;
    return user.user_metadata?.full_name || user.user_metadata?.name || user.email;
  };

  if (brand) return null;

  return (
    <nav className={`navbar${brand ? " navbar--branded" : ""}`}>
      <div className="container nav-inner">
        <div className="nav-head">
          <Brand brand={brand} />
          <button
            className={`burger ${open ? "is-open" : ""}`}
            type="button"
            aria-label="Menu"
            onClick={() => setOpen((value) => !value)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
        <div className={`nav-content ${open ? "is-open" : ""}`}>
          <ul className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <li key={item.key}>
                  <Link className={`nav-item ${active === item.key ? "active" : ""}`} href={item.href}>
                    <Icon className="nav-icon" size={16} strokeWidth={2.2} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
            <NavOtherMenu active={active} onNavigate={() => setOpen(false)} />
            <li className="nav-cart-wrap">
              <Link className={`nav-cart ${active === "cart" ? "active" : ""}`} href="/cart" aria-label={`Cart with ${cartCount} products`}>
                <CartBasketIcon size={24} />
                {cartCount > 0 ? <span>{cartCount}</span> : null}
              </Link>
            </li>
            {!isClient ? (
              <li className="nav-auth-placeholder" aria-hidden="true" />
            ) : user ? (
              <li className="nav-user-wrap">
                <div className="nav-user">
                  {getDiscordAvatar() ? (
                    <img
                      src={getDiscordAvatar()}
                      alt="User Avatar"
                      className="nav-user-avatar"
                    />
                  ) : (
                    <div className="nav-user-avatar-placeholder" />
                  )}
                  <span className="nav-user-name">{getDiscordUsername()}</span>
                  <button
                    className="nav-logout"
                    onClick={handleLogout}
                    title="Logout"
                  >
                    <X size={16} />
                  </button>
                </div>
              </li>
            ) : (
              <li className="nav-shop-wrap">
                <Link className={`button button-secondary nav-shop ${active === "login" ? "active" : ""}`} href="/login">
                  Login
                  <LogIn size={16} strokeWidth={2.4} />
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-line" data-reveal />
        <div className="footer-top">
          <div className="footer-copy" data-reveal-group data-reveal-base="80">
            <div className="footer-brand-line" data-reveal>
              <Brand compact />
            </div>
            <div className="footer-contact-card" data-reveal>
              <span>
                <small>CONTACT US AT</small>
                <strong>admin@phantom-cheats.com</strong>
              </span>
              <a className="footer-contact-action" href={DISCORD_INVITE_URL} aria-label="Contact support on Discord">
                <ArrowRight size={21} strokeWidth={3.2} />
              </a>
            </div>
            <div className="footer-text" data-reveal>
              <p>
                <strong>EN</strong> - Skip the hassle, spoof your hardware, and get back in-game within minutes. With our advanced solution, you're always one step ahead.
              </p>
            </div>
          </div>
          <a className="discord-card" href={DISCORD_INVITE_URL} data-reveal>
            <img src="/images/discord-community-banner.png" alt="" />
            <span>
              Join Our
              <strong>Community</strong>
            </span>
          </a>
        </div>
        <div className="footer-bottom">
          <div className="footer-links">
            <Link href="/pomoc#regulamin">Terms</Link>
            <Link href="/resell-program">Reseller program</Link>
            <Link href="/pomoc#polityka-prywatnosci">Refunds & Privacy Policy</Link>
            <a className="powered-by" href="https://phantom-cheats.com">
              <span className="powered-by-icon">
                <img src="/images/phantom.png" alt="" />
              </span>
              <span>
                <small>Powered by</small>
                phantom-cheats.com
              </span>
            </a>
          </div>
        </div>
        <button className="scroll-top" type="button" onClick={scrollTop}>
          Back to top <CircleArrowUp size={18} />
        </button>
      </div>
    </footer>
  );
}

function HeaderStatus() {
  const [copied, setCopied] = useState(false);

  async function copyIp() {
    try {
      await navigator.clipboard.writeText("phantom-cheats.com");
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="server-status-card">
      <div className="status-dot status-dot-large">
        <span />
        <span />
      </div>
      <div className="status-content">
        <div className="status-row">
          <div className="status-name">
            <strong>phantom-cheats.com</strong>
            <button className="copy-ip" type="button" onClick={copyIp} aria-label="Copy address">
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
          <strong>2/500</strong>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ transform: "translateX(-99.6%)" }} />
        </div>
      </div>
    </div>
  );
}

function HomeHero() {
  function scrollToProducts() {
    document.querySelector("#home-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <header className="home-hero">
      <div className="container">
        <div className="hero-banner" data-reveal data-reveal-group data-reveal-base="140">
          <div data-reveal>
            <h1>phantom-cheats.com</h1>
            <h2>Elevate your gameplay with cheats!</h2>
          </div>
          <p data-reveal>Top Provider of Undetected Premium Game Cheats - Instant Delivery &amp; 24/7 Support</p>
          <div className="hero-banner-actions" data-reveal>
            <button className="button button-secondary hero-banner-button" type="button" onClick={scrollToProducts}>
              Shop now
              <FilledCartIcon size={18} />
            </button>
            <a className="button button-primary-soft hero-banner-button hero-discord-button" href={DISCORD_INVITE_URL}>
              Join Discord
              <DiscordIcon size={15} />
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

function ModeCard({ server, index }) {
  const active = Boolean(server.active);
  const color = modeColors[index] || "#252525";
  const dot = modeDotColors[index] || "#ef4444";
  const href = active ? "/#games" : "/#";
  const image = imgFromAsset(server.image);

  return (
    <div className={`mode-card ${index % 2 ? "mode-card--lower" : ""} ${active ? "" : "mode-card--disabled"}`}>
      <div className="mode-head" style={{ backgroundColor: color }}>
        <div className="sunbeam">
          <img src="/images/sunbeam_overlay3.svg" alt="" />
        </div>
        <div className="mode-state">
          <span className="mode-diamond">
            <i style={{ backgroundColor: dot }} />
          </span>
          <span>{active ? "Zapraszamy do gry!" : "Tryb wyłączony"}</span>
        </div>
        <h3>Tryb {server.name}</h3>
        <p>{server.description}</p>
        {active ? (
          <Link className="button mode-button" href={href}>
            Odwiedź sklep <CircleArrowUp size={18} />
          </Link>
        ) : (
          <button className="button mode-button" type="button" disabled>
            Wkrótce
          </button>
        )}
      </div>
      <div className="mode-image">
        <img src={image} alt={`Tryb ${server.name}`} />
      </div>
    </div>
  );
}

function ModesSection({ selectedGame, setSelectedGame }) {
  const products = selectedGame?.products || [];
  const sectionRef = useRef(null);

  function chooseGame(game) {
    setSelectedGame(game);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }


}

const bestSellerProducts = [
  {
    slug: "fortnite-private",
    name: "Fortnite Private",
    price: "5.99 USD",
    oldPrice: "7.99 USD",
    image: "/images/fortnite.png",
    tags: ["UNDETECTED"],
  },
  {
    slug: "rob-run",
    name: "Rob Run External",
    price: "2.99 USD",
    oldPrice: "5.99 USD",
    image: "/images/rob-run.png",
    tags: ["ONLY 2.99$", "NEW"],
  },
  {
    slug: "call-of-duty",
    name: "Call of Duty",
    price: "4.99 USD",
    oldPrice: "9.99 USD",
    image: "/images/cod.png",
    tags: ["UNDETECTED"],
  },
  {
    slug: "apex-legends",
    name: "Apex Legends",
    price: "4.99 USD",
    oldPrice: "9.99 USD",
    image: "/images/apex-legends.png",
    tags: ["UNDETECTED"],
  },
  {
    slug: "permanent-spoofer",
    name: "Permanent Spoofer",
    price: "14.99 USD",
    oldPrice: "24.99 USD",
    image: "/images/perm-spoofer.png",
    tags: ["BEST SELLER"],
  },
  {
    slug: "temporary-spoofer",
    name: "Temporary Spoofer [UEFI]",
    price: "4.99 USD",
    oldPrice: "9.99 USD",
    image: "/images/temp-spoofer.png",
    tags: ["NEW"],
  },
];

const whyChooseUsBenefits = [
  {
    icon: Zap,
    title: "Instant Delivery",
    description: "Your license key is sent to your email immediately after checkout.",
  },
  {
    icon: ShieldCheck,
    title: "HWID Unban Experts",
    description: "It helps you unban yourself from your favorite games in a moment.",
  },
  {
    icon: Headphones,
    title: "24/7 Live Support",
    description: "Our team is available around the clock on Discord when you need help.",
  },
  {
    icon: Lock,
    title: "Secure Checkout",
    description: "Encrypted payments through trusted providers with buyer protection.",
  },
  {
    icon: RefreshCw,
    title: "Regular Updates",
    description: "Products are maintained and updated for the latest game patches.",
  },
  {
    icon: Star,
    title: "Proven Track Record",
    description: "Trusted by thousands of customers with verified reviews.",
  },
];

const RECENT_PURCHASES_STORAGE_KEY = "phantom-cheats.com-recent-purchases-v2";
const RECENT_PURCHASES_MAX = 4;
const RECENT_PURCHASE_MIN_INTERVAL_MS = 30 * 60 * 1000;
const RECENT_PURCHASE_MAX_INTERVAL_MS = 300 * 60 * 1000;

const recentPurchaseProducts = [
  { slug: "fortnite-private", name: "Fortnite Private", image: "/images/fortnite.png" },
  { slug: "call-of-duty", name: "Call of Duty", image: "/images/cod.png" },
  { slug: "apex-legends", name: "Apex Legends", image: "/images/apex-legends.png" },
  { slug: "permanent-spoofer", name: "Permanent Spoofer", image: "/images/perm-spoofer.png" },
  { slug: "temporary-spoofer", name: "Temporary Spoofer [UEFI]", image: "/images/temp-spoofer.png" },
];

const recentPurchaseCountries = [
  { code: "DE", name: "Germany" },
  { code: "US", name: "United States" },
  { code: "PL", name: "Poland" },
  { code: "GB", name: "United Kingdom" },
  { code: "FR", name: "France" },
  { code: "NL", name: "Netherlands" },
  { code: "CA", name: "Canada" },
  { code: "BR", name: "Brazil" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" },
  { code: "AU", name: "Australia" },
  { code: "TR", name: "Turkey" },
  { code: "UA", name: "Ukraine" },
];

function randomRecentPurchaseIntervalMs() {
  return (
    RECENT_PURCHASE_MIN_INTERVAL_MS +
    Math.floor(Math.random() * (RECENT_PURCHASE_MAX_INTERVAL_MS - RECENT_PURCHASE_MIN_INTERVAL_MS + 1))
  );
}

function pickRandomRecentPurchaseProduct() {
  return recentPurchaseProducts[Math.floor(Math.random() * recentPurchaseProducts.length)];
}

function pickRandomRecentPurchaseCountry() {
  return recentPurchaseCountries[Math.floor(Math.random() * recentPurchaseCountries.length)];
}

function createRecentPurchase(purchasedAt = new Date()) {
  const product = pickRandomRecentPurchaseProduct();
  const country = pickRandomRecentPurchaseCountry();
  const purchasedAtDate = purchasedAt instanceof Date ? purchasedAt : new Date(purchasedAt);

  return {
    id: `${product.slug}-${purchasedAtDate.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    name: product.name,
    image: product.image,
    purchasedAt: purchasedAtDate.toISOString(),
    countryCode: country.code,
    countryName: country.name,
  };
}

function seedRecentPurchases() {
  const now = Date.now();

  return Array.from({ length: RECENT_PURCHASES_MAX }, (_, index) => {
    const minutesAgo = 30 + Math.floor(Math.random() * (300 - 30 + 1)) + index * 3;
    return createRecentPurchase(new Date(now - minutesAgo * 60 * 1000));
  }).sort((left, right) => new Date(right.purchasedAt) - new Date(left.purchasedAt));
}

function readRecentPurchasesState() {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(RECENT_PURCHASES_STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.items) || !parsed.items.length) return null;

    return {
      items: parsed.items
        .map((item) => {
          const fallbackCountry = pickRandomRecentPurchaseCountry();

          return {
            id: String(item.id || ""),
            name: String(item.name || "Product"),
            image: String(item.image || "/images/best-seller-product.png"),
            purchasedAt: String(item.purchasedAt || new Date().toISOString()),
            countryCode: String(item.countryCode || fallbackCountry.code),
            countryName: String(item.countryName || fallbackCountry.name),
          };
        })
        .filter((item) => item.id)
        .slice(0, RECENT_PURCHASES_MAX),
      nextPurchaseAt: Number(parsed.nextPurchaseAt) || Date.now() + randomRecentPurchaseIntervalMs(),
    };
  } catch {
    return null;
  }
}

function writeRecentPurchasesState(state) {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(RECENT_PURCHASES_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors and keep the live feed usable.
  }
}

function formatPurchaseTimeAgo(isoString, now = Date.now()) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Math.max(0, now - date.getTime());
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

function useNowTick(intervalMs = 60000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [intervalMs]);

  return now;
}

function useRecentPurchases() {
  const [purchases, setPurchases] = useState([]);
  const timeoutRef = useRef(null);
  const nextPurchaseAtRef = useRef(0);

  useEffect(() => {
    let stored = readRecentPurchasesState();

    if (!stored) {
      const items = seedRecentPurchases();
      const nextPurchaseAt = Date.now() + randomRecentPurchaseIntervalMs();
      stored = { items, nextPurchaseAt };
      writeRecentPurchasesState(stored);
    }

    setPurchases(stored.items);
    nextPurchaseAtRef.current = stored.nextPurchaseAt;

    function scheduleNextPurchase() {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }

      const delay = Math.max(0, nextPurchaseAtRef.current - Date.now());
      timeoutRef.current = window.setTimeout(() => {
        setPurchases((current) => {
          const nextItems = [createRecentPurchase(), ...current].slice(0, RECENT_PURCHASES_MAX);
          nextPurchaseAtRef.current = Date.now() + randomRecentPurchaseIntervalMs();
          writeRecentPurchasesState({
            items: nextItems,
            nextPurchaseAt: nextPurchaseAtRef.current,
          });
          scheduleNextPurchase();
          return nextItems;
        });
      }, delay);
    }

    scheduleNextPurchase();

    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return purchases;
}

const fortniteRequirements = [
  { label: "Operating System", value: "Windows 10 & 11", icon: Monitor },
  { label: "Processors", value: "AMD & Intel", icon: Cpu },
  { label: "Anti-Cheat", value: "Easy Anti-Cheat", icon: ShieldCheck },
  { label: "Game Mode", value: "Borderless & Windowed", icon: Gamepad2 },
  { label: "Spoofer Included", value: "No (Only Disk hidder)", icon: ShieldCheck },
  { label: "Platform", value: "Epic Games", icon: Layers },
];

const hwidSpooferRequirements = [
  { label: "Operating System", value: "Windows 10 & 11", icon: Monitor },
  { label: "Motherboards", value: "98,71% Supported", icon: Cpu },
  { label: "Tournament Ready", value: "Yes", icon: Trophy },
  { label: "Spoofer Type", value: "Permanent", icon: Fingerprint },
  { label: "Disk Spoofing", value: "Yes", icon: HardDrive },
  { label: "TPM Spoofing", value: "Yes", icon: KeyRound },
];

const temporarySpooferRequirements = [
  { label: "Operating System", value: "Windows 10 & 11", icon: Monitor },
  { label: "Motherboards", value: "All Supported", icon: Cpu },
  { label: "Tournament Ready", value: "Yes", icon: Trophy },
  { label: "Spoofer Type", value: "Temporary", icon: Fingerprint },
  { label: "Disk Spoofing", value: "Yes", icon: HardDrive },
  { label: "TPM Spoofing", value: "Yes", icon: KeyRound },
];

const kbmAimAssistRequirements = [
  { label: "Operating System", value: "Windows 10 & 11", icon: Monitor },
  { label: "Processors", value: "AMD & Intel", icon: Cpu },
  { label: "Input", value: "Mouse & Keyboard", icon: Gamepad2 },
  { label: "Output", value: "Virtual Xbox 360 Pad", icon: Gamepad2 },
  { label: "Driver", value: "ViGEm Bus (auto-install)", icon: ShieldCheck },
  { label: "Platform", value: "Any controller-only game", icon: Layers },
];

const apexLegendsRequirements = [
  { label: "Operating System", value: "Windows 10 & 11", icon: Monitor },
  { label: "Processors", value: "AMD & Intel", icon: Cpu },
  { label: "Anti-Cheat", value: "EA Javelin Anticheat", icon: ShieldCheck },
  { label: "Game Mode", value: "Borderless & Windowed", icon: Gamepad2 },
  { label: "Spoofer Included", value: "No", icon: ShieldCheck },
  { label: "Platform", value: "Steam & EA App", icon: Layers },
];

const callOfDutyRequirements = [
  { label: "Operating System", value: "Windows 10 & 11", icon: Monitor },
  { label: "Processors", value: "AMD & Intel", icon: Cpu },
  { label: "Anti-Cheat", value: "Ricochet", icon: ShieldCheck },
  { label: "Game Mode", value: "Borderless & Windowed", icon: Gamepad2 },
  { label: "Spoofer Included", value: "No", icon: ShieldCheck },
  { label: "Platform", value: "Steam & Battle.net", icon: Layers },
];

const robRunRequirements = [
  { label: "Operating System", value: "Windows 10 & 11", icon: Monitor },
  { label: "Processors", value: "AMD & Intel", icon: Cpu },
  { label: "Anti-Cheat", value: "Easy Anti-Cheat", icon: ShieldCheck },
  { label: "Game Mode", value: "Borderless & Windowed", icon: Gamepad2 },
  { label: "Spoofer Included", value: "No", icon: ShieldCheck },
  { label: "Platform", value: "Steam", icon: Layers },
];

const hwidSpooferPlanComparisonRows = [
  { label: "1 User application access", oneTime: true, lifetime: true },
  { label: "Unlimited usage access", oneTime: false, lifetime: true },
  { label: "Detailed instructions", oneTime: true, lifetime: true },
  { label: "Reliable customer support", oneTime: true, lifetime: true },
  { key: "smbios_fixer", label: "SMBIOS & Manufacturer Fixer", oneTime: false, lifetime: true },
  { label: "Basic Spoofing", oneTime: true, lifetime: true },
  { key: "disk_spoofer", label: "Disk spoofer included", oneTime: false, lifetime: true },
  { label: "TPM 2.0 Spoofing", oneTime: true, lifetime: true },
  { key: "tpm_bypass", label: "TPM 2.0 Bypass", oneTime: false, lifetime: true },
];

const hwidSpooferModuleInfoCards = [
  {
    key: "smbios_fixer",
    title: "SMBIOS Fixer",
    body: [
      "This is merely an additional tool. It is used to repair serials, manufacturers, strings, versions of your PC component parts.",
      "It's not required for unban.",
    ],
  },
  {
    key: "disk_spoofer",
    title: "Disk Spoofing",
    body: [
      "Disk spoofing is not required for all games, and may not be required at all - depends. The Disk spoofer is just an addition and a faster solution.",
      "The only advantage is saving time. For people with a One-Time subscription, we also have disk ban bypass solution that works 100%.",
    ],
  },
  {
    key: "tpm_spoofing",
    title: "TPM 2.0 Spoofing",
    body: [
      "Trusted Platform Module 2.0 (TPM) is an add-on only. It is not required for any game, since our HWID Spoofer supports TPM spoofing.",
      "Bypass is definitely a quick and convenient option, especially for regular cheaters.",
    ],
  },
];

const hwidSpooferPlanInfoCopy = {
  smbios_fixer: hwidSpooferModuleInfoCards[0],
  disk_spoofer: hwidSpooferModuleInfoCards[1],
  tpm_bypass: {
    title: "TPM 2.0 Bypass",
    body: [
      "Trusted Platform Module 2.0 (TPM) is an add-on only. It is not required for any game, since our HWID Spoofer supports TPM spoofing.",
      "Bypass is definitely a quick and convenient option, especially for regular cheaters.",
    ],
  },
};

const hwidSpooferGames = [
  "Fortnite",
  "Valorant",
  "Call of Duty",
  "Apex Legends",
  "DayZ",
  "Delta Force",
  "The Finals",
  "Marvel Rivals",
  "Battlefield",
  "Arena Breakout Infinite",
  "Rust",
  "Roblox",
  "FiveM",
  "GTA V Online",
  "Rainbow Six Siege",
  "PUBG: Battlegrounds",
  "EA Sports FC / FIFA",
  "League of Legends",
  "Minecraft",
  "Rocket League",
  "World of Warcraft",
  "Overwatch 2",
  "Destiny 2",
  "Warframe",
  "Team Fortress 2",
  "ARK: Survival Ascended",
  "Dead by Daylight",
  "Sea of Thieve",
  "Lost Ark",
  "Enlisted",
  "WOT & WOW",
];

const hwidSpooferMotherboards = [
  "AAEON",
  "Acer",
  "American Portwell Technology",
  "AOpen",
  "AORUS",
  "Arbor Technology",
  "ASRock",
  "ASUS",
  "Biostar",
  "Colorful",
  "Commell",
  "Dell",
  "DFI",
  "EVGA",
  "Fujitsu",
  "Gigabyte",
  "HP",
  "IBase",
  "iGame",
  "Intel",
  "Lanner",
  "Lenovo",
  "MSI",
  "MSI OEM",
  "NZXT",
  "ONDA",
  "Pegatron",
  "PNY",
  "PowerColor",
  "Prime",
  "ProArt",
  "Quanta",
  "ROG",
  "Samsung",
  "Sapphire",
  "SECO",
  "Shuttle",
  "SOYO",
  "Toshiba",
  "TUF Gaming",
  "Zotac",
];

const hwidSpooferAsusMotherboards = new Set(["ASUS", "AORUS", "ROG", "TUF Gaming", "ProArt"]);
const hwidSpooferLenovoDellMotherboards = new Set(["Lenovo", "Dell"]);

const hwidSpooferUnsupportedGames = new Set(["Arena Breakout Infinite", "Delta Force"]);

function checkHwidSpooferCompatibility(game, motherboard) {
  if (motherboard === "Samsung") {
    return {
      supported: false,
      reason: "Samsung motherboards are not supported for any game.",
    };
  }

  if (hwidSpooferUnsupportedGames.has(game)) {
    return {
      supported: false,
      reason: `${game} is not supported on any motherboard.`,
    };
  }

  if (game === "Valorant" && hwidSpooferAsusMotherboards.has(motherboard)) {
    return {
      supported: false,
      reason: "Valorant is not supported on ASUS motherboards.",
    };
  }

  if (game === "Valorant" && hwidSpooferLenovoDellMotherboards.has(motherboard)) {
    return {
      supported: false,
      reason: `Valorant is not supported on ${motherboard} motherboards.`,
    };
  }

  return {
    supported: true,
    reason: "This game and motherboard are supported by our HWID Spoofer",
  };
}

function filterHwidSpooferOptions(options, query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  return options.filter((option) => option.toLowerCase().includes(normalized)).slice(0, 8);
}

const hwidSpooferUnsupportedEntries = [
  {
    label: "Arena Breakout Infinite",
    description: "Unsupported on all motherboards.",
  },
  {
    label: "Delta Force",
    description: "Unsupported on all motherboards.",
  },
  {
    label: "Valorant",
    description: "Unsupported on ASUS, AORUS, ROG, TUF Gaming, ProArt, Lenovo, and Dell motherboards.",
  },
  {
    label: "Samsung",
    description: "Unsupported for all games.",
  },
];

const checkoutProducts = [
  {
    slug: "rainbow-six-lite",
    name: "Rainbow Six Lite",
    shortName: "Lite",
    price: "9.99 USD",
    image: "/images/best-seller-product.png",
    description:
      "A clean phantom-cheats.com build for Rainbow Six players who want a lightweight setup, instant delivery, and simple configuration.",
    variants: [
      { label: "1 Day", price: "9.99 USD" },
      { label: "3 Days", price: "14.99 USD" },
      { label: "1 Week", price: "24.99 USD" },
      { label: "1 Month", price: "39.99 USD" },
    ],
  },
  {
    slug: "rainbow-six-premium",
    name: "Rainbow Six Premium",
    shortName: "Premium",
    price: "14.99 USD",
    image: "/images/best-seller-product.png",
    description:
      "The balanced phantom-cheats.com package with more tools, stronger visuals, and premium configuration options for Rainbow Six.",
    variants: [
      { label: "1 Day", price: "14.99 USD" },
      { label: "3 Days", price: "24.99 USD" },
      { label: "1 Week", price: "39.99 USD" },
      { label: "1 Month", price: "59.99 USD" },
    ],
  },
  {
    slug: "kbm-aim-assist",
    name: "KBM Aim Assist",
    shortName: "Aim Assist",
    price: "19.99 USD",
    image: "/images/aim-assist.png",
    description:
      "Turn mouse and keyboard into a virtual Xbox 360 controller with sticky aim, recoil control, and full stick tuning for controller-only games.",
    variants: [
      { label: "7 Days License", price: "19.99 USD" },
      { label: "30 Days License", price: "29.99 USD" },
      { label: "365 Days License", price: "89.99 USD" },
    ],
    secondaryImages: [
      { src: "/images/secondary-images/emu1.png", alt: "KBM Aim Assist | Main Panel" },
      { src: "/images/secondary-images/emu2.png", alt: "KBM Aim Assist | Stick Settings" },
      { src: "/images/secondary-images/emu3.png", alt: "KBM Aim Assist | Keybinds" },
      { src: "/images/secondary-images/emu4.png", alt: "KBM Aim Assist | Aim Assist" },
      { src: "/images/secondary-images/emu5.png", alt: "KBM Aim Assist | Crosshair & Configs" },
    ],
    requirements: kbmAimAssistRequirements,
    features: kbmAimAssistFeatures,
  },
  {
    slug: "permanent-spoofer",
    name: "Permanent Spoofer",
    shortName: "Permanent",
    price: "14.99 USD",
    image: "/images/perm-spoofer.png",
    description:
      "A permanent HWID spoofer with fast setup, stable protection, and instant delivery after purchase.",
    variants: [
      { label: "One-Time License", price: "14.99 USD" },
      { label: "Lifetime License", price: "29.99 USD" },
    ],
    secondaryImages: [
      { src: "/images/secondary-images/spoofing.png", alt: "Spoofing" },
      { src: "/images/secondary-images/beforespoof.png", alt: "Before Spoof" },
      { src: "/images/secondary-images/afterspoof.png", alt: "After Spoof" },
    ],
    requirements: hwidSpooferRequirements,
    features: hwidSpooferFeatures,
  },
  {
    slug: "temporary-spoofer",
    name: "Temporary Spoofer [UEFI]",
    shortName: "Temporary",
    price: "4.99 USD",
    image: "/images/temp-spoofer.png",
    description:
      "A temporary HWID spoofer for quick sessions, fast setup, and instant delivery after purchase.",
    variants: [
      { label: "1 Day License", price: "4.99 USD" },
      { label: "7 Days License", price: "19.99 USD" },
      { label: "30 Days License", price: "49.99 USD" },
      { label: "90 Days License", price: "99.99 USD" },
    ],
    secondaryImages: [
      { src: "/images/secondary-images/temp1.png", alt: "Temporary Spoofer | 1" },
      { src: "/images/secondary-images/temp2.png", alt: "Temporary Spoofer | 2" },
      {
        src: "/images/secondary-images/temp3.png",
        alt: "Temporary Spoofer | Full Spoofing Process",
        video: "https://cdn.discordapp.com/attachments/1538380252676489368/1570556306761453689/1112_1.mp4?ex=6b07580b&is=6b06068b&hm=26f4be9dbbda25b43376ba399d2b0f25b049f3502412a3da396cea1beb6be83d&",
      },
    ],
    requirements: temporarySpooferRequirements,
    features: temporarySpooferFeatures,
  },
  {
    slug: "call-of-duty",
    name: "Call of Duty",
    shortName: "Call of Duty",
    price: "4.99 USD",
    image: "/images/cod.png",
    description:
      "A stable Call of Duty product with fast setup, instant access, and the phantom-cheats.com product panel.",
    variants: [
      { label: "1 Day License", price: "4.99 USD" },
      { label: "7 Days License", price: "14.99 USD" },
      { label: "30 Days License", price: "39.99 USD" },
      { label: "Lifetime License", price: "99.99 USD" },
    ],
    requirements: callOfDutyRequirements,
    features: callOfDutyFeatures,
    secondaryImages: [
      { src: "/images/secondary-images/cod1.png", alt: "Menu | Aimbot" },
      { src: "/images/secondary-images/cod2.png", alt: "Menu | Visuals" },
      { src: "/images/secondary-images/cod3.png", alt: "Menu | Visuals" },
      { src: "/images/secondary-images/cod4.png", alt: "Menu | Radar", lightboxOnly: true },
      { src: "/images/secondary-images/cod5.png", alt: "Menu | Lobby Data", lightboxOnly: true },
      { src: "/images/secondary-images/cod6.png", alt: "Menu | Misc", lightboxOnly: true },
      { src: "/images/secondary-images/cod7.png", alt: "Menu | Configs", lightboxOnly: true },
    ],
  },
  {
    slug: "apex-legends",
    name: "Apex Legends",
    shortName: "Apex Legends",
    price: "4.99 USD",
    image: "/images/apex-legends.png",
    description:
      "A stable Apex Legends product with fast setup, instant access, and the phantom-cheats.com product panel.",
    variants: [
      { label: "1 Day License", price: "4.99 USD" },
      { label: "7 Days License", price: "14.99 USD" },
      { label: "30 Days License", price: "39.99 USD" },
      { label: "Lifetime License", price: "99.99 USD" },
    ],
    requirements: apexLegendsRequirements,
    features: apexLegendsFeatures,
    secondaryImages: [
      { src: "/images/secondary-images/apex1.png", alt: "Apex Legends Menu" },
      { src: "/images/secondary-images/apex2.png", alt: "Apex Legends Aimbot" },
      { src: "/images/secondary-images/apex3.png", alt: "Apex Legends Visuals" },
      { src: "/images/secondary-images/apex4.png", alt: "Apex Legends Settings", lightboxOnly: true },
      { src: "/images/secondary-images/apex5.png", alt: "Apex Legends ESP", lightboxOnly: true },
      { src: "/images/secondary-images/apex6.png", alt: "Apex Legends Radar", lightboxOnly: true },
      { src: "/images/secondary-images/apex7.png", alt: "Apex Legends Skinchanger", lightboxOnly: true },
      { src: "/images/secondary-images/apex8.png", alt: "Apex Legends Misc", lightboxOnly: true },
    ],
  },
  {
    slug: "fortnite-private",
    name: "Fortnite Private",
    shortName: "Private",
    price: "5.99 USD",
    image: "/images/fortnite.png",
    description:
      "A private Fortnite product with smooth setup, clean visuals, and instant delivery after purchase.",
    variants: [
      { label: "1 Day License", price: "5.99 USD" },
      { label: "7 Days License", price: "19.99 USD" },
      { label: "30 Days License", price: "39.99 USD" },
      { label: "Lifetime License", price: "99.99 USD" },
    ],
    requirements: fortniteRequirements,
    features: fortniteFeatures,
    secondaryImages: [
      { src: "/images/secondary-images/fortnite1.png", alt: "Fortnite Menu" },
      { src: "/images/secondary-images/fortnite2.png", alt: "Fortnite Aimbot" },
      { src: "/images/secondary-images/fortnite3.png", alt: "Fortnite ESP" },
      { src: "/images/secondary-images/fortnite4.png", alt: "Fortnite Visuals", lightboxOnly: true },
    ],
  },
  {
    slug: "rob-run",
    name: "Rob Run External",
    shortName: "Rob Run",
    price: "2.99 USD",
    image: "/images/rob-run.png",
    description:
      "External cheat for Rob Run with aimbot, full ESP, warnings, and config system in one panel.",
    variants: [
      { label: "1 Day License", price: "2.99 USD" },
      { label: "7 Days License", price: "7.99 USD" },
      { label: "30 Days License", price: "19.99 USD" },
      { label: "Lifetime License", price: "49.99 USD" },
    ],
    secondaryImages: [
      { src: "/images/secondary-images/robrun1.png", alt: "Rob Run | 1" },
      { src: "/images/secondary-images/robrun2.png", alt: "Rob Run | 2" },
      { src: "/images/secondary-images/robrun3.png", alt: "Rob Run | 3" },
    ],
    requirements: robRunRequirements,
    features: robRunFeatures,
  },
];

const productRequirements = [
  { label: "Operating System", value: "Windows 10 & 11", icon: Monitor },
  { label: "Processors", value: "AMD & Intel", icon: Cpu },
  { label: "Anti-Cheat", value: "Denuvo", icon: ShieldCheck },
  { label: "Game Mode", value: "Borderless & Windowed", icon: Gamepad2 },
  { label: "Spoofer Included", value: "No", icon: ShieldCheck },
  { label: "Platform", value: "Steam & Epic Games", icon: Layers },
];

const loaderProducts = [
  {
    slug: "fortnite-private",
    name: "Fortnite Private",
    image: "/images/fortnite.png",
    featurePreviewCount: 3,
    version: "v2.5.1",
    updated: "24.06.2026",
    compatibility: "Windows 10/11",
    description: "Private cheat with WDF technology, perfect for long competitive games and tournaments.",
    note: "Use the latest game build and disable overlays before launch for the cleanest session.",
    subscription: "Redeem your active license to unlock the current Fortnite Private loader build and sync access instantly.",
    steps: [
      "Open the phantom-cheats.com launcher and sign in to your active license.",
      "Select Fortnite Private and let the loader sync the current build.",
      "Start the game in borderless or windowed mode and wait for the session check.",
      "Press Launch Loader and confirm the in-game ready status before playing.",
    ],
    modules: ["Aimbot", "Visuals", "Radar", "Streamproof", "Config Sync", "FOV Control", "Quick Launch", "Hotkeys"],
  },
  {
    slug: "rob-run",
    name: "Rob Run External",
    image: "/images/rob-run.png",
    featurePreviewCount: 3,
    version: "v1.0.0",
    updated: "20.11.2026",
    compatibility: "Windows 10/11",
    description: "External cheat for Rob Run with aimbot, full ESP, warnings, and config system in one panel.",
    note: "Launch Rob Run before starting the loader and stay in the lobby before injecting.",
    subscription: "Redeem your Rob Run key to unlock loader access and sync the latest build.",
    steps: [
      "Open the phantom-cheats.com loader and select Rob Run.",
      "Let the loader verify your license and sync the current build.",
      "Start Rob Run, stay in the lobby, then return to the loader.",
      "Press Launch and wait for the in-game ready confirmation.",
    ],
    modules: ["Aimbot", "ESP", "Warnings", "Crosshair", "Configs", "World ESP", "Vehicle State", "V-Sync"],
  },
  {
    slug: "apex-legends",
    name: "Apex Legends",
    image: "/images/apex-legends.png",
    featurePreviewCount: 3,
    version: "v1.2.0",
    updated: "15.07.2026",
    compatibility: "Windows 10/11",
    description: "Stable Apex Legends build with aimbot, visuals, radar, skinchanger, and world ESP in one panel.",
    note: "Launch Apex in borderless or windowed mode and stay in the lobby before injecting.",
    subscription: "Redeem your Apex Legends key to unlock the loader subscription and sync the latest package.",
    steps: [
      "Open the phantom-cheats.com panel and select the Apex Legends license.",
      "Let the loader verify and sync the current build.",
      "Start Apex Legends, stay in the lobby, then return to the loader.",
      "Press Launch and wait for the in-game ready confirmation.",
    ],
    modules: ["Aimbot", "Visuals", "Radar", "Skinchanger", "World ESP", "Configs", "Spectators", "V-Sync"],
  },
  {
    slug: "permanent-spoofer",
    name: "Permanent Spoofer",
    image: "/images/perm-spoofer.png",
    featurePreviewCount: 2,
    version: "v3.1.0",
    updated: "28.06.2026",
    compatibility: "Windows 10/11",
    description: "Definitely our flagship product with the latest Legit S.M.A.R.T Spoofing technology systems.",
    note: "Close launchers and anti-cheat related processes before applying a new spoof profile.",
    subscription: "Redeem your spoofer license to enable subscription access, fresh profiles, and the latest supported build.",
    steps: [
      "Open the phantom-cheats.com spoofer loader and choose your target profile.",
      "Run the environment scan and confirm that all required services are ready.",
      "Click Apply Spoof and wait until the hardware profile switch is complete.",
      "Restart the machine or selected services, then launch your game from a fresh session.",
    ],
    modules: ["TPM Spoofing", "Disk spoofing", "Serial spoofing", "MAC address", "Disk spoofing", "TPM spoofing", "SMBIOS", "Network adapter"],
  },
  {
    slug: "temporary-spoofer",
    name: "Temporary Spoofer [UEFI]",
    image: "/images/temp-spoofer.png",
    featurePreviewCount: 2,
    version: "v1.4.2",
    updated: "15.07.2026",
    compatibility: "Windows 10/11",
    description: "Temporary HWID spoofer that supports all motherboards as well as games and anti-cheats.",
    note: "Close anti-cheat related processes before applying a temporary spoof profile.",
    subscription: "Redeem your Temporary Spoofer key to unlock loader access and pull the latest supported build.",
    steps: [
      "Open the phantom-cheats.com temporary spoofer loader and choose your profile.",
      "Run the environment scan and confirm all required services are ready.",
      "Click Apply Spoof and wait until the temporary profile is active.",
      "Launch your game from a fresh session for the current spoof window.",
    ],
    modules: ["Hypervisor", "TPM 2.0", "DISKS", "Disk spoofing", "MAC address", "Cleaner support", "GPU serials", "RAM serials"],
  },
  {
    slug: "call-of-duty",
    name: "Call of Duty",
    image: "/images/cod.png",
    featurePreviewCount: 3,
    version: "v1.0.0",
    updated: "20.07.2026",
    compatibility: "Windows 10/11",
    description: "Stable Call of Duty build with humanized aimbot, full visuals, radar, and lobby data in one panel.",
    note: "Launch Call of Duty in borderless or windowed mode and stay in the lobby before injecting.",
    subscription: "Redeem your Call of Duty key to unlock the loader subscription and sync the latest package.",
    steps: [
      "Open the phantom-cheats.com panel and select the Call of Duty license.",
      "Let the loader verify and sync the current build.",
      "Start Call of Duty, stay in the lobby, then return to the loader.",
      "Press Launch and wait for the in-game ready confirmation.",
    ],
    modules: ["Aimbot", "Visuals", "Radar", "Lobby Data", "Crosshair", "Configs", "Prediction", "V-Sync"],
  },
];

const loaderChangelogBySlug = {
  "fortnite-private": [
    {
      version: "v2.5.1",
      date: "24.06.2026",
      notes: [
        "Humanized aimbot smoothing rework for tournament play.",
        "Streamproof overlay now excludes OBS game capture.",
        "Config Sync stability improvements across sessions.",
      ],
    },
    {
      version: "v2.5.0",
      date: "10.06.2026",
      notes: [
        "Added FOV Control slider with per-preset memory.",
        "Radar performance optimised for large lobbies.",
      ],
    },
    {
      version: "v2.4.2",
      date: "28.05.2026",
      notes: ["Fixed rare Quick Launch hang after game update."],
    },
    {
      version: "v2.4.0",
      date: "14.05.2026",
      notes: [
        "Reworked Visuals rendering pipeline for smoother ESP tracking.",
        "Added Hotkey rebinding for aim and trigger modules.",
        "Reduced overlay CPU draw during large end-game circles.",
      ],
    },
    {
      version: "v2.3.3",
      date: "30.04.2026",
      notes: [
        "Aim prediction tuned for the latest projectile weapons.",
        "Config Sync now supports cloud preset sharing between devices.",
      ],
    },
    {
      version: "v2.3.0",
      date: "12.04.2026",
      notes: [
        "Introduced Radar zoom and player-count filters.",
        "Streamproof mode hardened against new capture plugins.",
        "Fixed FOV Control resetting after game focus loss.",
      ],
    },
    {
      version: "v2.2.4",
      date: "26.03.2026",
      notes: [
        "Stability pass on the loader handshake for slower connections.",
        "Visuals distance fade now respects per-preset thresholds.",
      ],
    },
  ],
  "call-of-duty": [
    {
      version: "v1.0.0",
      date: "20.07.2026",
      notes: [
        "Initial Call of Duty loader release.",
        "Humanized aimbot, full visuals and radar in one panel.",
        "Lobby Data readout and prediction module included.",
      ],
    },
  ],
  "apex-legends": [
    {
      version: "v1.2.0",
      date: "15.07.2026",
      notes: [
        "Skinchanger catalogue updated for the current season.",
        "World ESP distance fade added.",
        "Spectators counter accuracy improvements.",
      ],
    },
    {
      version: "v1.1.4",
      date: "01.07.2026",
      notes: ["V-Sync frame pacing fix for high refresh monitors."],
    },
  ],
  "kbm-aim-assist": [
    {
      version: "v1.0.0",
      date: "31.08.2026",
      notes: [
        "Initial release with virtual Xbox 360 controller emulation.",
        "Sticky aim, recoil reducer, and bunny hop modules added.",
        "Config import/export and Fortnite mode included.",
      ],
    },
  ],
  "permanent-spoofer": [
    {
      version: "v3.1.0",
      date: "28.06.2026",
      notes: [
        "S.M.A.R.T spoofing expanded to additional disk controllers.",
        "SMBIOS generation hardened against detection.",
        "Network adapter spoof now persists across reboots.",
      ],
    },
    {
      version: "v3.0.2",
      date: "14.06.2026",
      notes: ["TPM 2.0 spoof stability improvements."],
    },
  ],
  "temporary-spoofer": [
    {
      version: "v1.4.2",
      date: "15.07.2026",
      notes: [
        "Hypervisor profile switching faster on AMD platforms.",
        "GPU and RAM serial spoof added.",
        "Cleaner support extended for new anti-cheat builds.",
      ],
    },
    {
      version: "v1.4.0",
      date: "30.06.2026",
      notes: ["DISKS spoof rework for newer NVMe drives."],
    },
  ],
};

function getLoaderChangelog(slug) {
  return loaderChangelogBySlug[slug] || [];
}

async function fetchLoaderChangelogs(appId) {
  if (!appId) return [];

  try {
    const response = await fetch(`/api/loader-changelogs?appId=${encodeURIComponent(appId)}`, {
      cache: "no-store",
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return [];
    return Array.isArray(result.entries) ? result.entries.filter((entry) => entry?.version && Array.isArray(entry.notes)) : [];
  } catch {
    return [];
  }
}

const fortniteLoaderFeatures = [
  {
    title: "Information",
    items: [
      "Windows 10 & 11",
      "Processors: AMD & Intel",
      "Anti-cheat: Easy Anti-Cheat",
      "Spoofer: No (disk hidder only)",
      "Platform: Epic Games",
    ],
  },
  {
    title: "Aimbot",
    items: ["Aimbot", "Humanization", "Aim prediction", "Customization", "Weapon configuration"],
  },
  {
    title: "Visuals",
    items: ["ESP", "Visuals Checks", "Sliders config", "Display options", "Other"],
  },
];

const apexLegendsLoaderFeatures = [
  {
    title: "Information",
    items: [
      "Windows 10 & 11",
      "Processors: AMD & Intel",
      "Anti-cheat: Easy Anti-Cheat",
      "Spoofer Included: No",
      "Platform: Steam & EA App",
    ],
  },
  {
    title: "Aimbot",
    items: ["Enable Aimbot", "FOV", "Smooth", "Recoil Reduction", "Bone Selection"],
  },
  {
    title: "Visuals",
    items: ["Box", "Skeleton", "Snaplines", "Healthbar", "Shieldbar"],
  },
];

const callOfDutyLoaderFeatures = [
  {
    title: "Information",
    items: [
      "Windows 10 & 11",
      "Processors: AMD & Intel",
      "Anti-cheat: Ricochet",
      "Spoofer Included: No",
      "Platform: Steam & Battle.net",
    ],
  },
  {
    title: "Aimbot",
    items: ["Enable Aimbot", "Humanized Aim", "FOV", "Smooth", "Bone Selection", "Prediction"],
  },
  {
    title: "Visuals",
    items: ["Box", "Skeleton", "Snaplines", "Healthbar", "Weapon", "Offscreen Arrows"],
  },
];

const kbmAimAssistLoaderFeatures = [
  {
    title: "Information",
    items: [
      "Windows 10 & 11",
      "Processors: AMD & Intel",
      "Input: Mouse & Keyboard",
      "Output: Virtual Xbox 360 Pad",
      "Platform: Any controller-only game",
    ],
  },
  {
    title: "Controller Emulation",
    items: [
      "ViGEm virtual pad",
      "X/Y sensitivity & invert",
      "Dead zone & noise filter",
      "Linear / Exponential curve",
      "Sync with Windows mouse DPI",
      "Fortnite mode",
    ],
  },
  {
    title: "Aim Assist",
    items: ["Sticky aim", "ADS-only mode", "Recoil reducer", "Bunny hop", "Crosshair overlay"],
  },
];

const temporarySpooferLoaderFeatures = [
  {
    title: "Information",
    items: [
      "Windows 10 & 11",
      "Motherboards: All Supported",
      "Tournament Ready: Yes",
      "Spoofer Type: Temporary",
      "Disk & TPM Spoofing: Yes",
    ],
  },
  {
    title: "Spoof List",
    items: [
      "Network Adapters",
      "Registry Values",
      "Monitor / GPU / RAM Serials",
      "TPM Serials",
      "Storage Drive Serials (DISKS)",
    ],
  },
  {
    title: "Cleaner Support",
    items: ["Rust", "FiveM", "Valorant", "Apex Legends", "Escape From Tarkov"],
  },
];

const loaderFeatureSectionsBySlug = {
  "kbm-aim-assist": () => kbmAimAssistLoaderFeatures,
  "permanent-spoofer": () => hwidSpooferFeatures.slice(0, 2),
  "temporary-spoofer": () => temporarySpooferLoaderFeatures,
  "call-of-duty": () => callOfDutyLoaderFeatures,
  "fortnite-private": () => fortniteLoaderFeatures,
  "apex-legends": () => apexLegendsLoaderFeatures,
};

function productSlug(name = "") {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function loaderHref(product, brandSlug) {
  const base = `/loader/${product.slug}`;
  return brandSlug ? `${base}?${brandSlug}` : base;
}

function getResellerProductImage(slug) {
  return `/images/loader-resellers/${slug}.png`;
}

function isLoaderProductInactive(displayMeta) {
  const status = String(displayMeta?.status || "").trim();
  return status === "Maintenance" || status === "Detected";
}

function getLoaderProductStatusClass(status) {
  const normalized = String(status || "").trim().toLowerCase();
  if (normalized === "maintenance") return "is-maintenance";
  if (normalized === "detected") return "is-detected";
  return "is-undetected";
}

function resolveLoaderProductBadge({ result, completed, displayMeta }) {
  const hasStoredKey = Boolean(completed?.licenseKey);
  const hasLinkedLicense = Boolean(result?.license);
  const hasLicenseContext = hasStoredKey || hasLinkedLicense;

  if (hasLicenseContext) {
    if (result?.keyMissing) {
      return "inactive";
    }

    const mode = result?.mode || "empty";

    if (mode === "expired") {
      return "inactive";
    }

    if (mode === "banned") {
      return "banned";
    }

    if (mode === "active" || mode === "frozen") {
      return "active";
    }

    return "redeemed";
  }

  if (isLoaderProductInactive(displayMeta)) {
    return "inactive";
  }

  return "inactive";
}

function getLoaderProduct(slug) {
  return loaderProducts.find((product) => product.slug === slug) || loaderProducts[0];
}

function productHref(product) {
  return `/product/${product.slug || productSlug(product.name)}`;
}

function getCheckoutProduct(slug) {
  return checkoutProducts.find((product) => product.slug === slug) || checkoutProducts[0];
}

function getProductPreviewImages(slug) {
  const checkoutProduct = checkoutProducts.find((product) => product.slug === slug);
  if (!checkoutProduct) return [];

  return (checkoutProduct.secondaryImages || []).filter((image) => !image.lightboxOnly);
}

function getProductLightboxImages(slug) {
  const checkoutProduct = checkoutProducts.find((product) => product.slug === slug);
  return checkoutProduct?.secondaryImages || [];
}

function checkoutHrefForItem(item = {}) {
  const normalizedName = productSlug(item.name);
  const matchedProduct =
    checkoutProducts.find((product) => product.slug === item.checkoutSlug) ||
    checkoutProducts.find((product) => productSlug(product.name) === normalizedName) ||
    checkoutProducts[0];

  return productHref(matchedProduct);
}

function splitPriceLabel(price = "") {
  if (!price) return ["", ""];
  const parts = price.trim().split(/\s+/);
  if (parts.length <= 1) return [price, ""];
  return [parts.slice(0, -1).join(" "), parts[parts.length - 1]];
}

function BestSellerCard({ product }) {
  const [priceAmount, priceCurrency] = splitPriceLabel(product.price);
  const [oldPriceAmount, oldPriceCurrency] = splitPriceLabel(product.oldPrice);
  const href = productHref(product);

  return (
    <article className="best-product-card">
      <h3>{product.name}</h3>
      <Link className="best-product-visual" href={href}>
        <img src={product.image || "/images/best-seller-product.png"} alt={product.name} />
        <div className="best-product-tags">
          {product.tags.map((tag) => (
            <span key={`${product.name}-${tag}`}>
              {tag.startsWith("ONLY") ? <TicketPercent size={14} /> : <Hash size={14} />}
              {tag}
            </span>
          ))}
        </div>
      </Link>
      <div className="best-product-bottom">
        <Link className="button button-secondary best-product-buy" href={href}>
          Buy now <CircleArrowUp size={18} />
        </Link>
        <div className="best-product-price">
          <span className="best-product-price-lines">
            {product.oldPrice ? (
              <small className="best-product-old-price">
                <span>{oldPriceAmount}</span>
                <span>{oldPriceCurrency}</span>
              </small>
            ) : null}
            <span className="best-product-price-row">
              <span className="best-product-price-label">From</span>
              <strong>{priceAmount}</strong>
              <span className="best-product-price-currency">{priceCurrency}</span>
            </span>
          </span>
          <span className="best-product-coin" aria-hidden="true">
            <img src="/images/icon_pln.png" alt="" />
          </span>
        </div>
      </div>
    </article>
  );
}

function BestSellersSection() {
  return (
    <section className="section best-sellers-section" id="home-products" data-reveal-group data-reveal-base="70">
      <div className="container">
        <div className="best-sellers-head" data-reveal>
          <h2>
            <Trophy size={22} strokeWidth={2.4} />
            Browse Our Products
          </h2>
        </div>
        <div className="best-products-grid" data-reveal-group data-reveal-base="130">
          {bestSellerProducts.map((product) => (
            <BestSellerCard product={product} key={product.name} />
          ))}
        </div>
      </div>
    </section>
  );
}
function WhyChooseUsSection() {
  return (
    <section className="section why-choose-section" data-reveal-group data-reveal-base="70">
      <div className="container">
        <div className="why-choose-head" data-reveal>
          <h2>
            <ShieldCheck size={26} strokeWidth={2.6} />
            Why You Should Choose Us?
          </h2>
        </div>
        <div className="why-choose-grid" data-reveal-group data-reveal-base="130">
          {whyChooseUsBenefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <article className="why-choose-card" key={benefit.title}>
                <div className="why-choose-card-icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={2.2} />
                </div>
                <h3>{benefit.title}</h3>
                <p>{benefit.description}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function PurchasesSection() {
  const recent = useRecentPurchases();
  const now = useNowTick(60000);

  return (
    <section className="section purchases-section">
      <div className="container">
        <div className="purchases-card" data-reveal data-reveal-group data-reveal-base="130">
          <div className="purchases-head" data-reveal>
            <h2>Recent Purchases</h2>
            <span>Live product orders</span>
          </div>
          <div className="purchase-list" data-reveal-group data-reveal-base="220">
            {recent.map((item) => (
              <div className="purchase-item" key={item.id}>
                <div className="purchase-image">
                  <img src={item.image} alt="" />
                </div>
                <div className="purchase-meta">
                  <strong>{item.name}</strong>
                  <time dateTime={item.purchasedAt}>
                    <span className="purchase-meta-line">
                      {formatPurchaseTimeAgo(item.purchasedAt, now)}
                      <span className="purchase-meta-separator" aria-hidden="true">
                        •
                      </span>
                      <span className="purchase-country">
                        <PurchaseCountryFlag code={item.countryCode} />
                        <span>{item.countryName}</span>
                      </span>
                    </span>
                  </time>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function HwidSpooferAutocompleteField({
  id,
  kicker,
  options,
  value,
  selected,
  onValueChange,
  onSelect,
}) {
  const wrapperRef = useRef(null);
  const inputWrapRef = useRef(null);
  const suggestionsRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [menuStyle, setMenuStyle] = useState(null);
  const suggestions = useMemo(() => filterHwidSpooferOptions(options, value), [options, value]);

  const updateMenuPosition = useCallback(() => {
    const anchor = inputWrapRef.current;
    if (!anchor) return;

    const rect = anchor.getBoundingClientRect();
    setMenuStyle({
      top: `${rect.bottom - 1}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
    });
  }, []);

  useEffect(() => {
    setHighlightIndex(0);
  }, [value, suggestions.length]);

  useLayoutEffect(() => {
    if (!open || !suggestions.length) {
      setMenuStyle(null);
      return undefined;
    }

    updateMenuPosition();

    function handleReposition() {
      updateMenuPosition();
    }

    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);

    return () => {
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
    };
  }, [open, suggestions.length, updateMenuPosition]);

  useEffect(() => {
    function handlePointerDown(event) {
      if (
        wrapperRef.current?.contains(event.target) ||
        suggestionsRef.current?.contains(event.target)
      ) {
        return;
      }

      setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  function chooseOption(option) {
    onValueChange(option);
    onSelect(option);
    setOpen(false);
  }

  function handleKeyDown(event) {
    if (!open || !suggestions.length) {
      if (event.key === "ArrowDown" && suggestions.length) {
        setOpen(true);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightIndex((current) => (current + 1) % suggestions.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightIndex((current) => (current - 1 + suggestions.length) % suggestions.length);
      return;
    }

    if (event.key === "Enter" && suggestions[highlightIndex]) {
      event.preventDefault();
      chooseOption(suggestions[highlightIndex]);
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="hwid-check-field" ref={wrapperRef}>
      <div className="hwid-check-field-head">
        <label className="hwid-check-label" htmlFor={id}>
          {kicker}
        </label>
        <span className={`hwid-check-field-status${selected ? " is-selected" : " is-not-selected"}`}>
          {selected ? <Check size={12} /> : null}
          {selected ? "Selected" : "Not Selected"}
        </span>
      </div>
      <div
        ref={inputWrapRef}
        className={`hwid-check-input-wrap${open && suggestions.length ? " is-open" : ""}`}
      >
        <input
          id={id}
          className="hwid-check-input"
          type="text"
          value={value}
          placeholder="Start typing to search..."
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            onValueChange(event.target.value);
            onSelect(null);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          aria-controls={`${id}-suggestions`}
        />
      </div>
      {open && suggestions.length && menuStyle
        ? createPortal(
            <ul
              ref={suggestionsRef}
              className="hwid-check-suggestions hwid-check-suggestions--portal"
              id={`${id}-suggestions`}
              role="listbox"
              style={menuStyle}
            >
              {suggestions.map((option, index) => (
                <li key={option} role="option" aria-selected={index === highlightIndex}>
                  <button
                    type="button"
                    className={index === highlightIndex ? "active" : ""}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => chooseOption(option)}
                  >
                    {option}
                  </button>
                </li>
              ))}
            </ul>,
            document.body,
          )
        : null}
    </div>
  );
}

function HwidSpooferPlanCompareIcon({ included }) {
  if (included) {
    return <CircleCheck size={18} className="product-plan-compare-icon product-plan-compare-icon--yes" aria-hidden="true" />;
  }

  return <CircleX size={18} className="product-plan-compare-icon product-plan-compare-icon--no" aria-hidden="true" />;
}

function HwidSpooferPlanComparison() {
  const [infoKey, setInfoKey] = useState("");

  const infoCopy = infoKey ? hwidSpooferPlanInfoCopy[infoKey] || null : null;

  return (
    <article className="product-plan-compare-card" data-reveal>
      <div className="product-plan-compare-scroll">
        <table className="product-plan-compare-table">
          <thead>
            <tr>
              <th scope="col" className="product-plan-compare-feature-col" />
              <th scope="col">One-Time License</th>
              <th scope="col">Lifetime License</th>
            </tr>
          </thead>
          <tbody>
            {hwidSpooferPlanComparisonRows.map((row) => (
              <tr key={row.label}>
                <th scope="row">
                  <span className="product-plan-compare-feature">
                    <span>{row.label}</span>
                    {row.key ? (
                      <button
                        type="button"
                        className="product-plan-compare-info-button"
                        onClick={() => setInfoKey((current) => (current === row.key ? "" : row.key))}
                        aria-label="Information"
                        aria-expanded={infoKey === row.key}
                      >
                        <Info size={14} aria-hidden="true" />
                      </button>
                    ) : null}
                  </span>
                </th>
                <td aria-label={row.oneTime ? "Included" : "Not included"}>
                  <HwidSpooferPlanCompareIcon included={row.oneTime} />
                </td>
                <td aria-label={row.lifetime ? "Included" : "Not included"}>
                  <HwidSpooferPlanCompareIcon included={row.lifetime} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {infoCopy ? (
        <div className="redeem-info-card product-plan-compare-info-card">
          <button className="redeem-info-back" type="button" onClick={() => setInfoKey("")}>
            <ChevronLeft size={16} />
            <span>Back</span>
          </button>
          <div className="redeem-info-copy">
            <p>
              <strong>{infoCopy.title}</strong>
            </p>
            {infoCopy.body.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </div>
      ) : null}
    </article>
  );
}

function HwidSpooferModuleInfoCards() {
  return (
    <div className="hwid-module-info-grid" data-reveal-group data-reveal-base="110">
      {hwidSpooferModuleInfoCards.map((card) => (
        <article className="product-feature-card hwid-module-info-card" key={card.key} data-reveal>
          <h3>{card.title}</h3>
          <div className="hwid-module-info-copy">
            {card.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

function HwidSpooferCompatibilityChecker() {
  const [motherboardQuery, setMotherboardQuery] = useState("");
  const [gameQuery, setGameQuery] = useState("");
  const [selectedMotherboard, setSelectedMotherboard] = useState(null);
  const [selectedGame, setSelectedGame] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [infoView, setInfoView] = useState(false);
  const [viewHeight, setViewHeight] = useState(null);
  const [hasRevealed, setHasRevealed] = useState(false);
  const cardRef = useRef(null);
  const checkerViewRef = useRef(null);
  const lockedHeightRef = useRef(null);

  const measureCheckerHeight = useCallback(() => {
    if (!checkerViewRef.current) return null;

    const height = checkerViewRef.current.offsetHeight;
    lockedHeightRef.current = height;
    setViewHeight(height);
    return height;
  }, []);

  useEffect(() => {
    const node = cardRef.current;
    if (!node || hasRevealed) return undefined;

    if (!("IntersectionObserver" in window)) {
      setHasRevealed(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasRevealed]);

  useLayoutEffect(() => {
    const node = cardRef.current;
    if (!node) return undefined;

    const grid = node.closest("[data-reveal-group]");
    if (!grid) return undefined;

    const base = Number(grid.getAttribute("data-reveal-base") || 0);
    const step = Number(grid.getAttribute("data-reveal-step") || 95);
    const cards = grid.querySelectorAll(".product-feature-card");
    const index = Array.from(cards).indexOf(node);

    if (index >= 0) {
      node.style.setProperty("--reveal-delay", `${Math.min(base + index * step, 720)}ms`);
    }
  }, []);

  useEffect(() => {
    const node = cardRef.current;
    if (!hasRevealed || !node) return undefined;

    function lockReveal() {
      node.classList.add("is-reveal-locked");
    }

    node.addEventListener("transitionend", lockReveal, { once: true });
    const timer = window.setTimeout(lockReveal, 900);

    return () => {
      node.removeEventListener("transitionend", lockReveal);
      window.clearTimeout(timer);
    };
  }, [hasRevealed]);

  useLayoutEffect(() => {
    if (infoView) return undefined;

    measureCheckerHeight();

    if (!checkerViewRef.current || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      measureCheckerHeight();
    });
    observer.observe(checkerViewRef.current);
    return () => observer.disconnect();
  }, [infoView, measureCheckerHeight, result, error]);

  function resetResult() {
    setResult(null);
    setError("");
  }

  function handleAnalyze() {
    resetResult();

    if (!selectedMotherboard || !hwidSpooferMotherboards.includes(selectedMotherboard)) {
      setError("Select your motherboard from the suggestions list.");
      return;
    }

    if (!selectedGame || !hwidSpooferGames.includes(selectedGame)) {
      setError("Select your game from the suggestions list.");
      return;
    }

    setResult(checkHwidSpooferCompatibility(selectedGame, selectedMotherboard));
  }

  function toggleInfoView() {
    if (!infoView) {
      measureCheckerHeight();
    }

    setInfoView((current) => !current);
    resetResult();
  }

  const lockedHeight = viewHeight ?? lockedHeightRef.current;

  return (
    <article
      ref={cardRef}
      className={`product-feature-card hwid-check-card${infoView ? " is-info-view" : ""}${hasRevealed ? " is-revealed" : ""}`}
    >
      <div className="hwid-check-app-shell">
        <div className="hwid-check-app-bar">
          <span className="hwid-check-app-title" key={infoView ? "info" : "check"}>
            {infoView ? "UNSUPPORTED COMPONENTS & GAMES" : "COMPATIBILITY CHECK"}
          </span>
          <div className="hwid-check-window-controls" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>

        <div className="hwid-check-app-content">
          <div
            className="hwid-check-views"
            style={infoView && lockedHeight ? { height: `${lockedHeight}px` } : undefined}
          >
            {!infoView ? (
              <div
                ref={checkerViewRef}
                className="hwid-check-view hwid-check-view--checker hwid-check-view--enter"
                key="checker"
              >
                <p className="hwid-check-intro">
                  Select your motherboard and game, then run the analysis to verify support.
                </p>

                <div className="hwid-check-body">
                  <HwidSpooferAutocompleteField
                    id="hwid-check-game"
                    kicker="Game"
                    options={hwidSpooferGames}
                    value={gameQuery}
                    selected={selectedGame}
                    onValueChange={(nextValue) => {
                      setGameQuery(nextValue);
                      resetResult();
                    }}
                    onSelect={(nextValue) => {
                      setSelectedGame(nextValue);
                      resetResult();
                    }}
                  />

                  <HwidSpooferAutocompleteField
                    id="hwid-check-motherboard"
                    kicker="Motherboard"
                    options={hwidSpooferMotherboards}
                    value={motherboardQuery}
                    selected={selectedMotherboard}
                    onValueChange={(nextValue) => {
                      setMotherboardQuery(nextValue);
                      resetResult();
                    }}
                    onSelect={(nextValue) => {
                      setSelectedMotherboard(nextValue);
                      resetResult();
                    }}
                  />

                  <div className={`hwid-check-action-row${result || error ? " has-feedback" : ""}`}>
                    <div className="hwid-check-action-buttons">
                      <button className="button button-secondary hwid-check-analyze" type="button" onClick={handleAnalyze}>
                        <Search size={18} />
                        Analyze
                      </button>
                      <button
                        className="hwid-check-info-button"
                        type="button"
                        onClick={toggleInfoView}
                        aria-label="Show unsupported components and games"
                        aria-pressed={false}
                      >
                        <Info size={16} />
                      </button>
                    </div>
                    {result ? (
                      <div
                        key={`${selectedGame}-${selectedMotherboard}-${result.supported}`}
                        className={`hwid-check-result hwid-check-result--${result.supported ? "supported" : "unsupported"}`}
                      >
                        {result.supported ? (
                          <Check size={18} className="hwid-check-result-icon hwid-check-result-icon--supported" />
                        ) : (
                          <X size={18} className="hwid-check-result-icon hwid-check-result-icon--unsupported" />
                        )}
                        <div className="hwid-check-result-copy">
                          <strong>{result.supported ? "Supported" : "Unsupported"}</strong>
                          <p>{result.reason}</p>
                        </div>
                      </div>
                    ) : error ? (
                      <p className="hwid-check-error hwid-check-error--inline" role="alert">
                        {error}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              <div className="hwid-check-view hwid-check-view--info hwid-check-view--enter" key="info">
                <p className="hwid-check-intro">
                  These games and components are currently unsupported by the HWID Spoofer.
                </p>

                <div className="hwid-check-body hwid-check-body--info">
                  <ul className="hwid-check-unsupported-list">
                    {hwidSpooferUnsupportedEntries.map((entry) => (
                      <li key={entry.label}>
                        <X size={14} className="hwid-check-unsupported-icon" />
                        <div>
                          <strong>{entry.label}</strong>
                          <span>{entry.description}</span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <button
                    className="hwid-check-back-button"
                    type="button"
                    onClick={toggleInfoView}
                  >
                    <ChevronLeft size={16} />
                    Back
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

const apexShowcaseChapters = [
  { time: 1, label: "Aimbot" },
  { time: 13, label: "Visuals" },
  { time: 40, label: "Glow" },
  { time: 93, label: "Radar" },
  { time: 99, label: "Skinchanger" },
  { time: 121, label: "World ESP" },
  { time: 138, label: "Misc" },
  { time: 171, label: "Configs" },
  { time: 177, label: "Game" },
];

const callOfDutyShowcaseChapters = [
  { time: 1, label: "Clip 1" },
  { time: 72, label: "Clip 2" },
  { time: 169, label: "Clip 3" },
];

const kbmAimAssistShowcaseChapters = [
  { time: 1, label: "Aim Assist" },
  { time: 77, label: "No Recoil" },
];


const productShowcaseBySlug = {
  "call-of-duty": {
    streamableId: "of6gbj",
    chapters: callOfDutyShowcaseChapters,
    legacyBranding: true,
  },
  "apex-legends": {
    streamableId: "wvgyc8",
    chapters: apexShowcaseChapters,
    legacyBranding: true,
  },
  "fortnite-private": {
    streamableId: "4l66yt",
    chapters: [],
    legacyBranding: true,
  },
  "kbm-aim-assist": {
    src: bioGalleryHeroVideo.src,
    chapters: kbmAimAssistShowcaseChapters,
  },
};

function ProductShowcaseLegacyNotice() {
  return (
    <div className="loader-note product-showcase-legacy-notice" role="note">
      <p>
        This showcase uses our previous branding, but the product itself is unchanged and works exactly the same.
      </p>
    </div>
  );
}

function formatShowcaseTime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function ProductShowcaseVideo({ src = "", streamableId = "", chapters = [], id, className = "", poster }) {
  const playerRef = useRef(null);
  const videoRef = useRef(null);
  const seekRef = useRef(null);
  const [resolvedSrc, setResolvedSrc] = useState(src || "");
  const [mediaStatus, setMediaStatus] = useState(src ? "ready" : streamableId ? "loading" : "error");
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hoverChapter, setHoverChapter] = useState(null);
  const [volume, setVolume] = useState(0.8);
  const [muted, setMuted] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [markersVisible, setMarkersVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [centerAction, setCenterAction] = useState(null);
  const lastVolumeRef = useRef(0.8);
  const volumeCloseTimerRef = useRef(null);
  const centerActionTimerRef = useRef(null);
  const videoClickTimerRef = useRef(null);

  const chapterFallbackDuration = chapters.length
    ? Math.max(...chapters.map((chapter) => Number(chapter.time) || 0)) + 20
    : 0;
  const effectiveDuration = Number.isFinite(duration) && duration > 0 ? duration : chapterFallbackDuration;
  const progress = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;
  const displayVolume = muted ? 0 : volume;
  const canPlay = mediaStatus === "ready" && Boolean(resolvedSrc);

  function syncDuration(video) {
    const next = Number(video?.duration);
    if (Number.isFinite(next) && next > 0) {
      setDuration(next);
    }
  }

  useEffect(() => {
    if (!streamableId) {
      setResolvedSrc(src || "");
      setMediaStatus(src ? "ready" : "error");
      return undefined;
    }

    let cancelled = false;

    async function resolveStreamable() {
      try {
        const response = await fetch(`/api/streamable/${encodeURIComponent(streamableId)}`, {
          cache: "no-store",
        });
        const body = await response.json();
        if (cancelled) return;

        if (body?.url) {
          setResolvedSrc(body.url);
          setMediaStatus("ready");
          return;
        }

        setMediaStatus(body?.status === 0 || body?.status === 1 ? "processing" : "error");
      } catch {
        if (!cancelled) setMediaStatus("error");
      }
    }

    setMediaStatus("loading");
    void resolveStreamable();
    const timerId = window.setInterval(() => {
      void resolveStreamable();
    }, 12000);

    return () => {
      cancelled = true;
      window.clearInterval(timerId);
    };
  }, [src, streamableId]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = Math.min(1, Math.max(0, volume));
    video.muted = muted || volume <= 0;
  }, [muted, volume]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !resolvedSrc) return undefined;

    const onMeta = () => syncDuration(video);
    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("durationchange", onMeta);
    video.addEventListener("loadeddata", onMeta);
    syncDuration(video);

    return () => {
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("durationchange", onMeta);
      video.removeEventListener("loadeddata", onMeta);
    };
  }, [resolvedSrc]);

  useEffect(() => {
    if (window.matchMedia("(max-width: 720px)").matches) {
      setMarkersVisible(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (volumeCloseTimerRef.current) window.clearTimeout(volumeCloseTimerRef.current);
      if (centerActionTimerRef.current) window.clearTimeout(centerActionTimerRef.current);
      if (videoClickTimerRef.current) window.clearTimeout(videoClickTimerRef.current);
    };
  }, []);

  useEffect(() => {
    function syncFullscreen() {
      const active = document.fullscreenElement || document.webkitFullscreenElement || null;
      setIsFullscreen(Boolean(playerRef.current && active === playerRef.current));
    }

    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("webkitfullscreenchange", syncFullscreen);
    };
  }, []);

  function openVolumePicker() {
    if (volumeCloseTimerRef.current) {
      window.clearTimeout(volumeCloseTimerRef.current);
      volumeCloseTimerRef.current = null;
    }
    setVolumeOpen(true);
  }

  function scheduleCloseVolumePicker() {
    if (volumeCloseTimerRef.current) window.clearTimeout(volumeCloseTimerRef.current);
    volumeCloseTimerRef.current = window.setTimeout(() => {
      setVolumeOpen(false);
      const active = document.activeElement;
      if (active instanceof HTMLElement && active.closest?.(".product-showcase-volume")) {
        active.blur();
      }
      volumeCloseTimerRef.current = null;
    }, 80);
  }

  function seekTo(time) {
    const video = videoRef.current;
    if (!video) return;
    const max = effectiveDuration || time;
    const next = Math.max(0, Math.min(max, time));
    video.currentTime = next;
    setCurrentTime(next);
  }

  function flashCenterAction(kind) {
    if (centerActionTimerRef.current) {
      window.clearTimeout(centerActionTimerRef.current);
      centerActionTimerRef.current = null;
    }
    setCenterAction({ kind, id: Date.now() });
    centerActionTimerRef.current = window.setTimeout(() => {
      setCenterAction(null);
      centerActionTimerRef.current = null;
    }, 560);
  }

  function togglePlay() {
    const video = videoRef.current;
    if (!video || !canPlay) return;
    if (video.paused) {
      flashCenterAction("play");
      void video.play();
    } else {
      flashCenterAction("pause");
      video.pause();
    }
  }

  function handleVideoClick() {
    if (!canPlay) return;
    if (videoClickTimerRef.current) {
      window.clearTimeout(videoClickTimerRef.current);
      videoClickTimerRef.current = null;
      return;
    }

    videoClickTimerRef.current = window.setTimeout(() => {
      videoClickTimerRef.current = null;
      togglePlay();
    }, 220);
  }

  function handleVideoDoubleClick() {
    if (videoClickTimerRef.current) {
      window.clearTimeout(videoClickTimerRef.current);
      videoClickTimerRef.current = null;
    }
    void toggleFullscreen({ flash: true });
  }

  function setVolumeLevel(nextVolume) {
    const clamped = Math.min(1, Math.max(0, nextVolume));
    setVolume(clamped);
    if (clamped > 0) {
      lastVolumeRef.current = clamped;
      setMuted(false);
    } else {
      setMuted(true);
    }
  }

  function toggleMute() {
    if (muted || volume <= 0) {
      const restored = lastVolumeRef.current > 0 ? lastVolumeRef.current : 0.8;
      setVolume(restored);
      setMuted(false);
      return;
    }
    lastVolumeRef.current = volume > 0 ? volume : lastVolumeRef.current;
    setMuted(true);
  }

  async function toggleFullscreen({ flash = true } = {}) {
    const player = playerRef.current;
    if (!player) return;

    try {
      const active = document.fullscreenElement || document.webkitFullscreenElement || null;
      const isActive = Boolean(player && active === player);

      if (isActive) {
        if (flash) flashCenterAction("minimize");
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        return;
      }

      if (flash) flashCenterAction("maximize");
      if (player.requestFullscreen) await player.requestFullscreen();
      else if (player.webkitRequestFullscreen) player.webkitRequestFullscreen();
    } catch {
      // Ignore fullscreen denial / unsupported environments.
    }
  }

  function handleSeekClick(event) {
    if (!seekRef.current || effectiveDuration <= 0) return;
    if (event.target.closest(".product-showcase-marker")) return;
    const rect = seekRef.current.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    seekTo(ratio * effectiveDuration);
  }

  const statusMessage =
    mediaStatus === "loading"
      ? "Loading showcase…"
      : mediaStatus === "processing"
        ? "Showcase is still processing. Check back shortly."
        : mediaStatus === "error"
          ? "Showcase video is unavailable right now."
          : "";

  return (
    <div
      ref={playerRef}
      className={`loader-guide-video product-showcase-player${className ? ` ${className}` : ""}${isFullscreen ? " is-fullscreen" : ""}${canPlay ? "" : " is-pending"}`}
      id={id || undefined}
    >
      {canPlay ? (
        <video
          ref={videoRef}
          className="loader-guide-video-player"
          src={resolvedSrc}
          poster={poster || undefined}
          playsInline
          preload="auto"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onLoadedMetadata={(event) => {
            syncDuration(event.currentTarget);
            setCurrentTime(event.currentTarget.currentTime || 0);
            event.currentTarget.volume = volume;
            event.currentTarget.muted = muted;
          }}
          onDurationChange={(event) => syncDuration(event.currentTarget)}
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime || 0)}
          onClick={handleVideoClick}
          onDoubleClick={handleVideoDoubleClick}
        />
      ) : (
        <div className="product-showcase-pending" role="status">
          <span>{statusMessage}</span>
        </div>
      )}
      {centerAction ? (
        <div className="product-showcase-center-action" key={centerAction.id} aria-hidden="true">
          <div className={`product-showcase-center-action-bubble is-${centerAction.kind}`}>
            {centerAction.kind === "play" ? (
              <Play size={34} strokeWidth={2.4} fill="currentColor" />
            ) : centerAction.kind === "pause" ? (
              <Pause size={34} strokeWidth={2.4} fill="currentColor" />
            ) : centerAction.kind === "minimize" ? (
              <Minimize2 size={30} strokeWidth={2.4} />
            ) : (
              <Maximize2 size={30} strokeWidth={2.4} />
            )}
          </div>
        </div>
      ) : null}
      {canPlay ? (
      <div className="product-showcase-controls">
        <button className="product-showcase-play" type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <span className="product-showcase-pause-icon" aria-hidden="true" /> : <Play size={16} strokeWidth={2.6} fill="currentColor" />}
        </button>
        <div
          className="product-showcase-seek"
          ref={seekRef}
          onClick={handleSeekClick}
          role="slider"
          aria-label="Video progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(effectiveDuration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") seekTo(currentTime + 5);
            if (event.key === "ArrowLeft") seekTo(currentTime - 5);
          }}
        >
          <div className="product-showcase-seek-track" />
          <div className="product-showcase-seek-fill" style={{ width: `${progress}%` }} />
          <div className="product-showcase-time">
            {formatShowcaseTime(currentTime)} / {formatShowcaseTime(effectiveDuration)}
          </div>
          {effectiveDuration > 0
            ? chapters.map((chapter, index) => {
                const nextTime = index < chapters.length - 1 ? chapters[index + 1].time : effectiveDuration + 1;
                const left = Math.min(98.5, Math.max(1.2, (chapter.time / effectiveDuration) * 100));
                const isActive = currentTime >= chapter.time && currentTime < nextTime;
                const isHovered = hoverChapter === chapter.time;
                return (
                  <button
                    key={`${chapter.time}-${chapter.label}`}
                    type="button"
                    className={`product-showcase-marker${isActive ? " is-active" : ""}${isHovered ? " is-hovered" : ""}${index % 2 === 1 ? " is-offset" : ""}${markersVisible ? "" : " is-concealed"}`}
                    style={{
                      left: `${left}%`,
                      transitionDelay: markersVisible
                        ? `${index * 28}ms`
                        : `${(chapters.length - 1 - index) * 24}ms`,
                    }}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (!markersVisible) return;
                      seekTo(chapter.time);
                      const video = videoRef.current;
                      if (video?.paused) void video.play();
                    }}
                    onMouseEnter={() => {
                      if (markersVisible) setHoverChapter(chapter.time);
                    }}
                    onMouseLeave={() => setHoverChapter(null)}
                    tabIndex={markersVisible ? 0 : -1}
                    aria-hidden={!markersVisible}
                    aria-label={`${formatShowcaseTime(chapter.time)} ${chapter.label}`}
                  >
                    <span className="product-showcase-marker-dot" aria-hidden="true" />
                    <span className="product-showcase-marker-stem" aria-hidden="true" />
                    <span className="product-showcase-marker-label">
                      <em>{formatShowcaseTime(chapter.time)}</em>
                      {chapter.label}
                    </span>
                  </button>
                );
              })
            : null}
        </div>
        {chapters.length ? (
          <button
            className={`product-showcase-markers-toggle${markersVisible ? "" : " is-hidden"}`}
            type="button"
            onClick={() => setMarkersVisible((value) => !value)}
            aria-pressed={markersVisible}
            aria-label={markersVisible ? "Hide markers" : "Show markers"}
            title={markersVisible ? "Hide markers" : "Show markers"}
          >
            {markersVisible ? <MapPin size={16} strokeWidth={2.3} /> : <MapPinOff size={16} strokeWidth={2.3} />}
          </button>
        ) : null}
        <div
          className={`product-showcase-volume${volumeOpen ? " is-open" : ""}`}
          onMouseEnter={openVolumePicker}
          onMouseLeave={scheduleCloseVolumePicker}
        >
          <button
            className="product-showcase-volume-toggle"
            type="button"
            onClick={toggleMute}
            aria-label={displayVolume <= 0 ? "Unmute" : "Mute"}
          >
            {displayVolume <= 0 ? <VolumeX size={16} strokeWidth={2.3} /> : <Volume2 size={16} strokeWidth={2.3} />}
          </button>
          <label className="product-showcase-volume-slider">
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={displayVolume}
              onChange={(event) => setVolumeLevel(Number(event.target.value))}
              onFocus={openVolumePicker}
              aria-label="Volume"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(displayVolume * 100)}
              tabIndex={volumeOpen ? 0 : -1}
            />
          </label>
        </div>
        <button
          className="product-showcase-fullscreen"
          type="button"
          onClick={() => void toggleFullscreen()}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? <Minimize2 size={16} strokeWidth={2.3} /> : <Maximize2 size={16} strokeWidth={2.3} />}
        </button>
      </div>
      ) : null}
    </div>
  );
}

function ProductCheckout({ slug }) {
  const product = getCheckoutProduct(slug);
  const previewImages = product.secondaryImages || [];
  const thumbnailImages = useMemo(() => {
    const visible = previewImages.filter((image) => !image.lightboxOnly);
    return visible.slice(0, 3);
  }, [previewImages]);
  const morePreviewCount = Math.max(0, previewImages.length - thumbnailImages.length);
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [previewIndex, setPreviewIndex] = useState(null);
  const [notice, setNotice] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const komerzaEnabled = hasKomerzaProduct(product.slug);

  useEffect(() => {
    setSelectedVariant(product.variants[0]);
    setActiveImageIndex(0);
    setPreviewIndex(null);
    setCheckoutOpen(false);
  }, [product.slug]);

  const showcaseConfig = productShowcaseBySlug[product.slug] || null;

  useEffect(() => {
    if (!showcaseConfig) return undefined;

    function scrollToShowcase() {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash !== "showcase") return;
      window.requestAnimationFrame(() => {
        document.getElementById("showcase")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    scrollToShowcase();
    window.addEventListener("hashchange", scrollToShowcase);
    return () => window.removeEventListener("hashchange", scrollToShowcase);
  }, [product.slug, showcaseConfig]);

  function showNotice(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 2200);
  }

  function handleBuyNow() {
    if (!komerzaEnabled) {
      showNotice("Online checkout is not available for this product yet.");
      return;
    }

    if (!isKomerzaConfigured()) {
      showNotice("Checkout is not configured yet. Contact support.");
      return;
    }

    setCheckoutOpen(true);
  }

  function getLightboxIndexFromThumbnail(thumbnailIndex) {
    const thumbnail = thumbnailImages[thumbnailIndex];
    if (!thumbnail) return 0;

    const lightboxIndex = previewImages.findIndex((image) => image.src === thumbnail.src);
    return lightboxIndex === -1 ? 0 : lightboxIndex;
  }

  function getThumbnailIndexFromLightbox(lightboxIndex) {
    const image = previewImages[lightboxIndex];
    if (!image || image.lightboxOnly) return null;

    const thumbnailIndex = thumbnailImages.findIndex((thumbnail) => thumbnail.src === image.src);
    return thumbnailIndex === -1 ? null : thumbnailIndex;
  }

  function addCurrentVariant({ goToCart = false } = {}) {
    const nextCart = addProductToCart(product, selectedVariant);
    const total = cartTotalQuantity(nextCart);

    showNotice(`${product.name} ${selectedVariant.label} added to cart. Cart: ${total} item${total === 1 ? "" : "s"}.`);

    if (goToCart) {
      window.location.assign("/cart");
    }
  }

  return (
    <main className="product-page">
      <section className="product-checkout-section" data-reveal-group data-reveal-base="70">
        <div className="container">
          <div className="product-checkout-grid">
            <div className="product-showcase" data-reveal>
              <div className="product-title-block">
                <h1>{product.name}</h1>
              </div>
              <div className="product-main-image">
                <img src={product.image} alt={product.name} />
              </div>
              {thumbnailImages.length ? (
                <div className="product-secondary-images">
                  {thumbnailImages.map((image, index) => {
                    const isLastVisible = index === thumbnailImages.length - 1 && morePreviewCount > 0;

                    return (
                      <button
                        type="button"
                        key={image.src}
                        className={`${activeImageIndex === index ? "active" : ""}${image.video ? " product-secondary-video-thumb" : ""}`.trim()}
                        onClick={() => {
                          setActiveImageIndex(index);
                          setPreviewIndex(getLightboxIndexFromThumbnail(index));
                        }}
                        aria-label={
                          isLastVisible ? `${image.alt}. ${morePreviewCount} more images` : image.alt
                        }
                      >
                        {image.video ? (
                          <video
                            src={`${image.video}#t=115`}
                            muted
                            playsInline
                            preload="metadata"
                            disablePictureInPicture
                            tabIndex={-1}
                            aria-hidden="true"
                            onLoadedMetadata={(event) => {
                              try {
                                event.currentTarget.currentTime = 115;
                              } catch {}
                            }}
                          />
                        ) : (
                          <img src={image.src} alt={image.alt} />
                        )}
                        {image.video ? (
                          <span className="product-secondary-play" aria-hidden="true">
                            <Play size={16} strokeWidth={2.6} fill="currentColor" />
                          </span>
                        ) : null}
                        {isLastVisible ? (
                          <span className="product-secondary-more" aria-hidden="true">
                            <Images size={12} strokeWidth={2.4} />
                            <span>+{morePreviewCount}</span>
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
              {previewImages.length ? (
                <ProductImageLightbox
                  images={previewImages}
                  index={previewIndex}
                  onIndexChange={(nextIndex) => {
                    setPreviewIndex(nextIndex);
                    const thumbnailIndex = getThumbnailIndexFromLightbox(nextIndex);
                    if (thumbnailIndex !== null) {
                      setActiveImageIndex(thumbnailIndex);
                    }
                  }}
                  onClose={() => setPreviewIndex(null)}
                />
              ) : null}
              <button
                className="product-showcase-button"
                type="button"
                onClick={() => {
                  const target = document.getElementById("showcase");
                  if (target) {
                    history.replaceState(null, "", "#showcase");
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                    return;
                  }
                  showNotice("Showcase preview will be available soon.");
                }}
              >
                <Monitor size={17} />
                Watch Showcase
              </button>
            </div>

            <aside className="product-purchase-panel" data-reveal data-reveal-group data-reveal-base="130">
              <div className="product-panel-head" data-reveal>
                <span>Variants</span>
              </div>
              <div className="product-variants" data-reveal-group data-reveal-base="180">
                {product.variants.map((variant) => (
                  <button
                    className={variant.label === selectedVariant.label ? "active" : ""}
                    type="button"
                    key={`${product.slug}-${variant.label}`}
                    onClick={() => setSelectedVariant(variant)}
                  >
                    <span>{variant.label}</span>
                    <strong>{variant.price}</strong>
                  </button>
                ))}
              </div>
              <div className="product-actions" data-reveal>
                <button
                  className="button button-secondary product-buy-now"
                  type="button"
                  onClick={handleBuyNow}
                  disabled={!komerzaEnabled}
                >
                  <ShoppingCart size={18} />
                  Buy Now
                </button>
                <button className="button product-cart-button" type="button" onClick={() => addCurrentVariant()}>
                  <ShoppingCart size={18} />
                  Add To Cart
                </button>
              </div>
              <div className="product-selected" data-reveal>
                <span>Selected duration</span>
                <strong>
                  {selectedVariant.label} / {selectedVariant.price}
                </strong>
              </div>
              <ProductPaymentMethods />
              {product.slug === "permanent-spoofer" ? (
                <>
                  <div className="loader-note product-spoofer-announcement" data-reveal>
                    <p>
                      This is a Permanent HWID Spoofer, meaning your hardware serials will be changed permanently and will
                      not revert.
                    </p>
                  </div>
                  <Link className="product-spoofer-compatibility-link" href="#product-features" data-reveal>
                    Before Purchase, check compatibility
                    <CircleArrowDown size={16} />
                  </Link>
                </>
              ) : null}
              {notice ? <div className="product-notice">{notice}</div> : null}
            </aside>
          </div>
        </div>
      </section>

      <ProductCheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        product={product}
        variant={selectedVariant}
        showGatewayPicker
      />

      <section className="product-info-section" data-reveal-group data-reveal-base="80">
        <div className="container">
          <div className="product-requirements" data-reveal-group data-reveal-base="140">
            <div className="product-section-title" data-reveal>
              <span>Requirements</span>
              <h2>Everything you need before purchase.</h2>
            </div>
            <div className="requirement-grid">
              {(product.requirements || productRequirements).map((requirement) => {
                const Icon = requirement.icon;

                return (
                    <div className="requirement-card" key={requirement.label} data-reveal>
                    <div>
                      <Icon size={24} />
                    </div>
                    <span>{requirement.label}</span>
                    <strong>{requirement.value}</strong>
                  </div>
                );
              })}
            </div>
            {product.slug === "permanent-spoofer" ? <HwidSpooferPlanComparison /> : null}
          </div>
        </div>
      </section>

      <section className="product-features-section" id="product-features" data-reveal-group data-reveal-base="80">
        <div className="container">
          <div className="product-section-title" data-reveal>
            <span>Features</span>
            <h2>Transparent modules, simple configuration.</h2>
          </div>
          <div className="product-feature-grid" data-reveal-group data-reveal-base="150">
            {(product.features || productFeatures).map((section, sectionIndex) => (
              <article className="product-feature-card" key={`${section.title || "section"}-${sectionIndex}`} data-reveal>
                <h3>{section.title}</h3>
                {section.groups?.length ? (
                  section.groups.map((group, groupIndex) => (
                    <div className="product-feature-group" key={`${group.title || "group"}-${groupIndex}`}>
                      {group.title ? <h4 className="product-feature-group-title">{group.title}</h4> : null}
                      <ul>
                        {group.items.map((item, itemIndex) => (
                          <li key={`${itemIndex}-${item}`}>
                            <Check size={16} />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                ) : (
                  <ul>
                    {section.items.map((item, itemIndex) => (
                      <li key={`${itemIndex}-${item}`}>
                        <Check size={16} />
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
            {product.slug === "permanent-spoofer" ? (
              <>
                <HwidSpooferCompatibilityChecker />
                <HwidSpooferModuleInfoCards />
              </>
            ) : null}
          </div>
          {showcaseConfig ? (
            <div className="product-showcase-wrap product-features-video" id="showcase">
              {showcaseConfig.legacyBranding ? <ProductShowcaseLegacyNotice /> : null}
              <ProductShowcaseVideo
                className="product-showcase-video-embed"
                src={showcaseConfig.src || ""}
                streamableId={showcaseConfig.streamableId || ""}
                chapters={showcaseConfig.chapters || []}
              />
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}

function CartContent() {
  const [items, setItems] = useCartItems();
  const [promoCode, setPromoCode] = useState("");
  const [status, setStatus] = useState("");
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  useEffect(() => {
    setCheckoutEmail(readCheckoutEmail());
    setPromoCode(readCheckoutCoupon());
  }, []);

  const totals = useMemo(() => {
    const subtotal = cartSubtotal(items);
    const currency = items[0]?.currency || "USD";

    return {
      count: cartTotalQuantity(items),
      subtotal,
      currency,
    };
  }, [items]);

  function updateQuantity(id, delta) {
    const nextItems = items
      .map((item) => (item.id === id ? { ...item, quantity: item.quantity + delta } : item))
      .filter((item) => item.quantity > 0);

    setItems(nextItems);
  }

  function removeItem(id) {
    setItems(items.filter((item) => item.id !== id));
  }

  function clearCart() {
    setItems([]);
    setStatus("Cart cleared.");
  }

  function applyPromo(event) {
    event.preventDefault();

    if (!promoCode.trim()) {
      setStatus("Type discount code first.");
      return;
    }

    try {
      validateKomerzaCoupon(promoCode);
      setStatus("Discount code will be applied at checkout.");
    } catch (error) {
      setStatus(error?.message || "Discount code is not valid.");
    }
  }

  async function continueCheckout() {
    if (!items.length) {
      setStatus("Your cart is empty.");
      return;
    }

    if (!isKomerzaConfigured()) {
      setStatus("Checkout is not configured yet. Contact support.");
      return;
    }

    setIsCheckingOut(true);
    setStatus("Preparing secure checkout...");

    try {
      try {
        window.sessionStorage.setItem(CHECKOUT_EMAIL_KEY, String(checkoutEmail || "").trim());
      } catch {
        // Ignore storage errors and keep checkout usable.
      }

      await startKomerzaCheckout({
        items: items.map((item) => ({
          slug: item.slug,
          name: item.name,
          variant: item.variant,
          quantity: item.quantity,
        })),
        email: checkoutEmail,
        couponCode: promoCode,
      });
    } catch (error) {
      setStatus(error?.message || "Checkout failed. Please try again.");
      setIsCheckingOut(false);
    }
  }

  return (
    <main className="cart-page">
      <section className="cart-section" data-reveal-group data-reveal-base="70">
        <div className="container">
          <div className="cart-layout">
            <div className="cart-panel" data-reveal>
              <div className="cart-head">
                <div>
                  <span>Your Cart</span>
                  <h1>
                    Cart <small>({totals.count} product{totals.count === 1 ? "" : "s"})</small>
                  </h1>
                </div>
                {items.length ? (
                  <button className="cart-clear" type="button" onClick={clearCart}>
                    <Trash2 size={15} />
                    Clear cart
                  </button>
                ) : null}
              </div>

              <div className="cart-table-head">
                <span>Product</span>
                <span>Count</span>
                <span>Price</span>
              </div>

              {items.length ? (
                <div className="cart-list" data-reveal-group data-reveal-base="130">
                  {items.map((item) => (
                    <article className="cart-row" key={item.id}>
                      <Link className="cart-product" href={`/product/${item.slug}`}>
                        <span className="cart-product-image">
                          <img src={item.image} alt="" />
                        </span>
                        <span>
                          <strong>{item.name}</strong>
                          <small>{item.variant}</small>
                        </span>
                      </Link>

                      <div className="cart-quantity">
                        <button type="button" onClick={() => updateQuantity(item.id, -1)} aria-label={`Decrease ${item.name}`}>
                          <Minus size={16} />
                        </button>
                        <span>{item.quantity}</span>
                        <button type="button" onClick={() => updateQuantity(item.id, 1)} aria-label={`Increase ${item.name}`}>
                          <Plus size={16} />
                        </button>
                      </div>

                      <div className="cart-price">
                        <strong>{formatCartMoney(item.priceValue * item.quantity, item.currency)}</strong>
                        <button type="button" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`}>
                          <X size={15} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="cart-empty" data-reveal>
                  <ShoppingCart size={34} />
                  <h2>Your cart is empty</h2>
                  <p>Select a game and add a product to see it here.</p>
                  <Link className="button button-secondary" href="/#games">
                    Select game
                  </Link>
                </div>
              )}
            </div>

            <aside className="cart-summary-card" data-reveal>
              <div className="cart-promo cart-checkout-email">
                <label htmlFor="cart-checkout-email">Email for delivery</label>
                <div>
                  <input
                    id="cart-checkout-email"
                    type="email"
                    value={checkoutEmail}
                    onChange={(event) => setCheckoutEmail(event.target.value)}
                    placeholder="your@email.com"
                    autoComplete="email"
                  />
                </div>
              </div>

              <form className="cart-promo" onSubmit={applyPromo}>
                <label htmlFor="promo-code">Discount code</label>
                <div>
                  <input
                    id="promo-code"
                    value={promoCode}
                    onChange={(event) => setPromoCode(event.target.value)}
                    placeholder="Enter coupon code"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={KOMERZA_COUPON_MAX_LENGTH}
                  />
                  <button type="submit">Apply</button>
                </div>
              </form>

              <div className="cart-summary-lines">
                <div>
                  <span>Subtotal</span>
                  <strong>{formatCartMoney(totals.subtotal, totals.currency)}</strong>
                </div>
                {promoCode.trim() ? (
                  <div className="cart-summary-note">
                    <span>Discount code</span>
                    <strong>{promoCode.trim()}</strong>
                  </div>
                ) : null}
                <div className="cart-total">
                  <span>Total</span>
                  <strong>{formatCartMoney(totals.subtotal, totals.currency)}</strong>
                </div>
              </div>

              <button
                className="button button-secondary cart-checkout-button"
                type="button"
                onClick={continueCheckout}
                disabled={!items.length || isCheckingOut}
              >
                {isCheckingOut ? "Processing..." : "Continue to checkout"}
              </button>

              {status ? <p className="cart-status">{status}</p> : null}
            </aside>
          </div>

        </div>
      </section>
    </main>
  );
}

function LoaderDottedBackdrop({ wide = false, className = "" }) {
  return (
    <div
      className={`${resellStyles.dotField}${wide ? ` ${resellStyles.dotFieldWide}` : ""}${className ? ` ${className}` : ""}`}
      aria-hidden="true"
    />
  );
}

function SimpleHeader({
  title,
  subtitle,
  linkText,
  linkTarget = "[data-scroll-target]",
  className = "",
  brandLogo,
  brandAutoLogo = true,
  brandLogoPlaceholder = false,
  backdrop = false,
}) {
  const showBrandMark = Boolean(brandLogo) || brandLogoPlaceholder;
  return (
    <header className={`simple-header ${showBrandMark ? "simple-header--branded" : ""} ${className}`}>
      {backdrop ? <LoaderDottedBackdrop className="loader-header-dots" /> : null}
      <div className="container">
        <div className="simple-header-inner fade-up">
          {brandLogo ? (
            <div className={`simple-header-brand-logo${brandAutoLogo ? "" : " simple-header-brand-logo--fixed"}`}>
              <img src={brandLogo} alt="" />
            </div>
          ) : brandLogoPlaceholder ? (
            <div className="simple-header-brand-logo simple-header-brand-logo--placeholder" aria-hidden="true">
              <Images size={22} strokeWidth={1.8} />
              <span>LOGO</span>
            </div>
          ) : null}
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
          {linkText ? (
            <button
              type="button"
              className="down-link"
              onClick={() => document.querySelector(linkTarget)?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              {linkText} <CircleArrowDown size={22} />
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function FloatingInput({ label, value, onChange, type = "text", inputMode }) {
  return (
    <label className={`floating-input ${value ? "has-value" : ""}`}>
      <span>{label}</span>
      <input value={value} type={type} inputMode={inputMode} onChange={(event) => onChange(event.target.value)} required />
    </label>
  );
}

function VoucherForm() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [checked, setChecked] = useState(false);
  const [sent, setSent] = useState(false);

  return (
    <form
      className="voucher-form"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(true);
      }}
    >
      <div className="voucher-row">
        <div className="mc-head">
          <img src="/images/phantom.png" alt="" />
        </div>
        <FloatingInput label="EMAIL" value={email} onChange={setEmail} type="email" />
      </div>
      <div className="voucher-row">
        <FloatingInput label="VOUCHER CODE" value={code} onChange={setCode} />
        <button className="send-button" type="submit" aria-label="Send">
          <span>Send</span>
          <Send size={24} />
        </button>
      </div>
      <label className="checkbox-line">
        <input checked={checked} onChange={(event) => setChecked(event.target.checked)} type="checkbox" required />
        <span className="fake-check">{checked ? <Check size={16} /> : null}</span>
        <span>I checked that the entered details are correct.</span>
      </label>
      {sent ? <div className="form-message">Voucher request submitted.</div> : null}
    </form>
  );
}

function Faq({ items }) {
  const faqItems = items || [
    {
      q: "Where can I get a voucher?",
      a: "Vouchers are distributed during promotions, giveaways, and customer reward campaigns.",
    },
    {
      q: "Can I use a voucher on another account?",
      a: "Yes. Enter the email address that should receive the voucher balance or discount.",
    },
    {
      q: "What should I do if a voucher does not work?",
      a: "Check that the code was typed correctly, then contact support with the voucher code and your email.",
    },
  ];
  const [open, setOpen] = useState(0);

  return (
    <div className="faq">
      {faqItems.map((item, index) => (
        <div className="faq-item" key={item.q}>
          <button type="button" onClick={() => setOpen(open === index ? -1 : index)}>
            <span>{item.q}</span>
            <ChevronDown className={open === index ? "is-open" : ""} size={22} />
          </button>
          <div className={`faq-panel ${open === index ? "is-open" : ""}`}>
            <p>{item.a}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

const REVIEWS_ROWS = 7;

function getReviewColumns(width) {
  if (width <= 767) return 1;
  if (width <= 1120) return 2;
  return 4;
}

function getPaginationItems(page, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set([1, totalPages, page - 1, page, page + 1]);

  if (page <= 3) {
    pages.add(1);
    pages.add(2);
    pages.add(3);
  }

  if (page >= totalPages - 2) {
    pages.add(totalPages - 2);
    pages.add(totalPages - 1);
    pages.add(totalPages);
  }

  const sorted = Array.from(pages)
    .filter((pageNumber) => pageNumber >= 1 && pageNumber <= totalPages)
    .sort((a, b) => a - b);

  const items = [];

  sorted.forEach((pageNumber, index) => {
    const previous = sorted[index - 1];

    if (previous && pageNumber - previous === 2) {
      items.push(previous + 1);
    } else if (previous && pageNumber - previous > 2) {
      items.push("ellipsis");
    }

    items.push(pageNumber);
  });

  return items;
}

function ReviewsPagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) {
    return null;
  }

  const items = getPaginationItems(page, totalPages);

  return (
    <nav className="reviews-pagination" data-reveal-group data-reveal-base="40" data-reveal-step="30" aria-label="Reviews pagination">
      <button
        type="button"
        className="reviews-pagination-arrow"
        disabled={page === 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft size={18} strokeWidth={2.4} />
      </button>
      {items.map((item, index) =>
        item === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="reviews-pagination-ellipsis" aria-hidden="true">
            ...
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={`reviews-pagination-page${item === page ? " active" : ""}`}
            onClick={() => onPageChange(item)}
            aria-current={item === page ? "page" : undefined}
          >
            {item}
          </button>
        )
      )}
      <button
        type="button"
        className="reviews-pagination-arrow"
        disabled={page === totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight size={18} strokeWidth={2.4} />
      </button>
    </nav>
  );
}

function ReviewCard({ review }) {
  return (
    <article className="review-card review-card-reveal">
      <div className="review-card-head">
        <div className="review-card-user">
          <img className="review-card-avatar" src={review.avatarUrl} alt="" loading="lazy" />
          <div className="review-card-meta">
            <strong>{review.username}</strong>
            <time dateTime={review.date}>{review.date}</time>
          </div>
        </div>
        <div className="review-card-stars" aria-label={`${review.rating} out of 5 stars`}>
          {Array.from({ length: 5 }, (_, index) => (
            <Star
              key={index}
              size={14}
              strokeWidth={2}
              className={index < review.rating ? "is-filled" : ""}
              fill={index < review.rating ? "currentColor" : "none"}
            />
          ))}
        </div>
      </div>
      <p className="review-card-text">{review.text}</p>
    </article>
  );
}

function ReviewsContent({ reviews: initialReviews = [], onReviewsMetaChange }) {
  const [reviews, setReviews] = useState(initialReviews);
  const [loading, setLoading] = useState(!initialReviews.length);
  const [page, setPage] = useState(1);
  const [columns, setColumns] = useState(4);
  const reviewsSectionRef = useRef(null);

  useEffect(() => {
    onReviewsMetaChange?.({
      totalVouches: reviews.length,
      averageRating: computeAverageRating(reviews),
    });
  }, [reviews, onReviewsMetaChange]);

  useEffect(() => {
    if (initialReviews.length) {
      setReviews(initialReviews);
      setLoading(false);
      return;
    }

    let cancelled = false;

    fetch("/api/reviews")
      .then((response) => response.json())
      .then((payload) => {
        if (!cancelled && Array.isArray(payload?.reviews)) {
          setReviews(payload.reviews);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialReviews]);

  useEffect(() => {
    function updateColumns() {
      setColumns(getReviewColumns(window.innerWidth));
    }

    updateColumns();
    window.addEventListener("resize", updateColumns);
    return () => window.removeEventListener("resize", updateColumns);
  }, []);

  const pageSize = REVIEWS_ROWS * columns;
  const totalPages = Math.max(1, Math.ceil(reviews.length / pageSize));

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const paginatedReviews = useMemo(() => {
    const start = (page - 1) * pageSize;
    return reviews.slice(start, start + pageSize);
  }, [reviews, page, pageSize]);

  const handlePageChange = useCallback((nextPage) => {
    setPage(nextPage);
  }, []);

  useLayoutEffect(() => {
    if (loading || !paginatedReviews.length) {
      return;
    }

    const section = reviewsSectionRef.current;
    if (!section) {
      return;
    }

    const cards = Array.from(section.querySelectorAll(".review-card-reveal"));
    const paginationItems = Array.from(
      section.querySelectorAll(".reviews-pagination-arrow, .reviews-pagination-page, .reviews-pagination-ellipsis"),
    );

    const hiddenTransform = "translate3d(0, 34px, 0)";
    const transitionValue = "opacity 0.74s ease, transform 0.74s cubic-bezier(0.22, 0.95, 0.3, 1)";

    const forceHidden = (node) => {
      node.classList.remove("is-visible");
      node.style.opacity = "0";
      node.style.transform = hiddenTransform;
      node.style.transition = transitionValue;
    };

    const reveal = (node, delayMs) => {
      node.style.transitionDelay = `${delayMs}ms`;
      node.style.opacity = "1";
      node.style.transform = "translate3d(0, 0, 0)";
      node.classList.add("is-visible");
    };

    cards.forEach(forceHidden);
    paginationItems.forEach(forceHidden);

    const timers = [];

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        cards.forEach((card, index) => {
          reveal(card, Math.min(70 + index * 45, 720));
        });
        paginationItems.forEach((item, index) => {
          reveal(item, Math.min(40 + index * 30, 720));
        });

        const cleanup = window.setTimeout(() => {
          [...cards, ...paginationItems].forEach((node) => {
            node.style.opacity = "";
            node.style.transform = "";
            node.style.transition = "";
            node.style.transitionDelay = "";
          });
        }, 2000);
        timers.push(cleanup);
      });
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [loading, page, paginatedReviews]);

  return (
    <section className="section reviews-section" data-scroll-target ref={reviewsSectionRef}>
      <div className="container">
        {loading ? (
          <p className="reviews-empty">Loading reviews...</p>
        ) : reviews.length ? (
          <>
            <ReviewsPagination key={`reviews-pagination-top-${page}`} page={page} totalPages={totalPages} onPageChange={handlePageChange} />
            <div className="reviews-grid" data-reveal-group data-reveal-base="70" data-reveal-step="45">
              {paginatedReviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
            <ReviewsPagination key={`reviews-pagination-bottom-${page}`} page={page} totalPages={totalPages} onPageChange={handlePageChange} />
          </>
        ) : (
          <p className="reviews-empty">Reviews are temporarily unavailable. Please try again later.</p>
        )}
      </div>
    </section>
  );
}

function VoucherContent() {
  return (
    <section className="section voucher-section fade-up" data-scroll-target>
      <div className="container voucher-grid">
        <VoucherForm />
        <Faq />
      </div>
    </section>
  );
}

function RulesContent() {
  const [active, setActive] = useState(siteData.pomoc.terms[0]?.slug || "regulamin");
  const selected = siteData.pomoc.terms.find((term) => term.slug === active) || siteData.pomoc.terms[0];

  return (
    <section className="section rules-section fade-up" data-scroll-target>
      <div className="container">
        <div className="rules-intro">
          <div>
            <h2>What do you want to know?</h2>
            <p>
              The information below is current as of 02.07.2026. Any updates to the rules will be announced on our
              Discord.
            </p>
          </div>
          <div className="rules-tabs">
            {siteData.pomoc.terms.map((term) => (
              <button
                className={term.slug === active ? "active" : ""}
                type="button"
                key={term.slug}
                onClick={() => setActive(term.slug)}
              >
                {term.title}
              </button>
            ))}
          </div>
        </div>
        <div className="rules-note">
          Remember that you accepted the phantom-cheats.com rules when you created an account in the service.
        </div>
        <article id={selected.slug} className="terms-content" dangerouslySetInnerHTML={{ __html: selected.content }} />
      </div>
    </section>
  );
}

function LoaderCard({ item, displayMeta, subscriptionBadge = null, brandSlug = "", brandName = "", locked = false, onNavigate, loading = false }) {
  const previewCount = item.featurePreviewCount || 3;
  const visibleModules = item.modules.slice(0, previewCount);
  const hiddenModulesCount = Math.max(0, item.modules.length - visibleModules.length);
  const status = displayMeta?.status || "Undetected";
  const lastUpdate = displayMeta?.lastUpdate || item.updated || "-";

  const inner = (
    <>
      <div className="loader-card-media">
        <img
          src={brandSlug ? getResellerProductImage(item.slug) : item.image}
          alt={item.name}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          onError={brandSlug ? (event) => {
            if (event.currentTarget.src !== item.image) event.currentTarget.src = item.image;
          } : undefined}
        />
        {subscriptionBadge === "active" ? (
          <span className="loader-card-active-badge">ACTIVE</span>
        ) : subscriptionBadge === "banned" ? (
          <span className="loader-card-banned-badge">BANNED</span>
        ) : subscriptionBadge === "redeemed" ? (
          <span className="loader-card-redeemed-badge">REDEEMED</span>
        ) : (
          <span className="loader-card-inactive-badge">INACTIVE</span>
        )}
      </div>
      <div className="loader-card-body">
        <h3>{item.name}</h3>
        <p className="loader-card-description">{applyBrandName(item.description, brandName)}</p>
        <div className="loader-card-spacer" />
        <div className="loader-card-info">
          <div className="loader-card-feature-label">
            <Tags size={14} />
            <span>Features</span>
          </div>
          <div className="loader-card-feature-list">
            {visibleModules.map((module) => (
              <span key={`${item.slug}-${module}`}>{module}</span>
            ))}
            {hiddenModulesCount > 0 ? <strong>+ {hiddenModulesCount} more</strong> : null}
          </div>
          <div className="loader-card-update">
            <CalendarDays size={14} />
            <span>
              Last Update:{" "}
              {loading ? (
                <span className="skeleton-block skeleton-loader-inline skeleton-loader-update-value" aria-hidden="true" />
              ) : (
                lastUpdate
              )}
            </span>
          </div>
          <div className="loader-card-status">
            <ShieldCheck size={14} />
            <span>
              Current Status:{" "}
              {loading ? (
                <span className="skeleton-block skeleton-loader-inline skeleton-loader-status-value" aria-hidden="true" />
              ) : (
                <strong className={`loader-product-status ${getLoaderProductStatusClass(status)}`}>{status}</strong>
              )}
            </span>
          </div>
        </div>
        <div className="loader-card-action-row">
          <div className={`checkout-pay-button loader-card-action${loading ? " loader-card-action--loading" : ""}`}>
            <span className="checkout-pay-points" aria-hidden="true">
              {Array.from({ length: 10 }, (_, index) => (
                <i className="checkout-pay-point" key={index} />
              ))}
            </span>
            <span className="checkout-pay-inner">
              {loading ? (
                <span className="skeleton-block skeleton-loader-action-inline" aria-hidden="true" />
              ) : subscriptionBadge === "active" ? (
                <>
                  <Rocket className="checkout-pay-icon" size={18} strokeWidth={2.5} aria-hidden="true" />
                  LAUNCH
                </>
              ) : (
                <>
                  <Search className="checkout-pay-icon" size={18} strokeWidth={2.5} aria-hidden="true" />
                  DETAILS
                </>
              )}
            </span>
          </div>
          {subscriptionBadge !== "active" ? (
            <span
              className="loader-card-product-link"
              role="button"
              tabIndex={locked ? -1 : 0}
              aria-label={`Open ${item.name} product page`}
              aria-disabled={locked ? "true" : undefined}
              onClick={(event) => {
                event.stopPropagation();
                event.preventDefault();
                if (locked) return;
                window.location.href = productHref(item);
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.stopPropagation();
                event.preventDefault();
                if (locked) return;
                window.location.href = productHref(item);
              }}
            >
              <ShoppingCart size={18} strokeWidth={2.4} aria-hidden="true" />
            </span>
          ) : null}
        </div>
      </div>
    </>
  );

  if (locked) {
    return (
      <div className="loader-card loader-card--locked" aria-disabled="true">
        {inner}
      </div>
    );
  }

  if (onNavigate) {
    return (
      <button
        type="button"
        className="loader-card"
        onClick={() => onNavigate(item.slug)}
      >
        {inner}
      </button>
    );
  }

  return (
    <Link className="loader-card" href={loaderHref(item, brandSlug)}>
      {inner}
    </Link>
  );
}

// Game filters for the /loader product grid. "slugs" lists the products each filter shows; "iconSlug" picks its icon.
const LOADER_GAME_FILTERS = [
  { key: "all", label: "All products", iconSlug: null, slugs: null },
  { key: "fortnite", label: "Fortnite", iconSlug: "fortnite-private", slugs: ["fortnite-private"] },
  { key: "call-of-duty", label: "Call of Duty", iconSlug: "call-of-duty", slugs: ["call-of-duty"] },
  { key: "apex-legends", label: "Apex Legends", iconSlug: "apex-legends", slugs: ["apex-legends"] },
  { key: "rob-run", label: "Rob Run", iconSlug: "rob-run", slugs: ["rob-run"] },
  { key: "spoofers", label: "HWID Spoofers", iconSlug: "permanent-spoofer", slugs: ["permanent-spoofer", "temporary-spoofer"] },
];

function matchesGameFilter(filters, activeKey, slug) {
  const filter = filters.find((entry) => entry.key === activeKey) || filters[0];
  return !filter.slugs || filter.slugs.includes(slug);
}

function GameFilterBadges({ filters, active, onChange }) {
  return (
    <div className="loader-game-filters" role="group" aria-label="Filter products by game">
      {filters.map((entry) => {
        const icon = entry.iconSlug ? RECENT_CHANGES_PRODUCT_ICONS[entry.iconSlug] : null;
        const isActive = entry.key === active;
        return (
          <button
            key={entry.key}
            type="button"
            className={`loader-game-filter${isActive ? " is-active" : ""}`}
            aria-pressed={isActive}
            onClick={() => onChange(entry.key)}
          >
            {icon?.image ? <img src={icon.image} alt="" aria-hidden="true" /> : null}
            <span>{entry.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function GlNavbarTabs({ filters, active, onChange, productCounts }) {
  return (
    <div className="gl-navbar-tabs" role="tablist" aria-label="Filter products by game">
      {filters.map((entry) => {
        const icon = entry.iconSlug ? RECENT_CHANGES_PRODUCT_ICONS[entry.iconSlug] : null;
        const isActive = entry.key === active;
        const count = productCounts?.[entry.key];
        return (
          <button
            key={entry.key}
            type="button"
            role="tab"
            className={`gl-tab${isActive ? " is-active" : ""}`}
            aria-selected={isActive}
            onClick={() => onChange(entry.key)}
          >
            {icon?.image ? <img src={icon.image} alt="" aria-hidden="true" /> : null}
            <span>{entry.label}</span>
            {count != null ? <span className="gl-tab-count">{count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

function LoaderContent({ brandSlug = "", brandName = "", brandProductSlugs = null, onNavigate, onReady }) {
  const [gameFilter, setGameFilter] = useState("all");

  const { user, ready: authReady } = useAuthUser();
  const [displayMetaBySlug, setDisplayMetaBySlug] = useState(() => getStaticLoaderDisplayMetaMap(loaderProducts));
  const displayMetaRef = useRef(displayMetaBySlug);
  const [metaReady, setMetaReady] = useState(false);
  const [productBadges, setProductBadges] = useState(() =>
    Object.fromEntries(loaderProducts.map((item) => [item.slug, "inactive"])),
  );
  const [badgesReady, setBadgesReady] = useState(false);

  useEffect(() => {
    displayMetaRef.current = displayMetaBySlug;
  }, [displayMetaBySlug]);

  const refreshProductBadges = useCallback(async () => {
    if (!user) {
      setProductBadges(Object.fromEntries(loaderProducts.map((item) => [item.slug, "inactive"])));
      setBadgesReady(true);
      return;
    }

    const nextBadges = await Promise.all(
      loaderProducts.map(async (item) => {
        const appId = getLoaderAppId(item.slug);
        if (!appId) return [item.slug, "inactive"];

        const displayMeta = displayMetaRef.current[item.slug];
        const completed = loadCompletedRedeem(item.slug, appId);
        const profile = completed?.profile || extractDiscordProfile(user);
        const hasStoredKey = Boolean(completed?.licenseKey);

        if (!hasStoredKey && !profile?.authUserId) {
          return [item.slug, "inactive"];
        }

        const result = await syncLinkedLicense(supabase, {
          appId,
          licenseKey: completed?.licenseKey || null,
          profile,
        });

        if (result.keyMissing && hasStoredKey) {
          clearCompletedRedeem(item.slug, appId);
        }

        return [
          item.slug,
          resolveLoaderProductBadge({
            result,
            completed,
            displayMeta,
          }),
        ];
      }),
    );

    setProductBadges(Object.fromEntries(nextBadges));
    setBadgesReady(true);
  }, [user]);

  useEffect(() => {
    if (!authReady || !brandSlug) return; // product cards (and their badges) exist on branded pages only
    void refreshProductBadges();
  }, [authReady, brandSlug, refreshProductBadges, user?.id, displayMetaBySlug]);

  useEffect(() => {
    if (metaReady && authReady) onReady?.();
  }, [metaReady, authReady, onReady]);

  useEffect(() => {
    const onStorage = (event) => {
      if (!event.key || event.key.includes("loader_completed_redeem")) {
        void refreshProductBadges();
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshProductBadges]);

  useEffect(() => {
    if (!authReady || !user || !brandSlug) return undefined;

    const timerId = window.setInterval(() => {
      void refreshProductBadges();
    }, 8000);

    return () => window.clearInterval(timerId);
  }, [authReady, brandSlug, refreshProductBadges, user?.id]);

  useEffect(() => {
    let cancelled = false;

    async function loadMeta() {
      const nextMeta = await refreshLoaderDisplayMetaMap(loaderProducts);
      if (!cancelled) {
        setDisplayMetaBySlug(nextMeta);
        setMetaReady(true);
      }
    }

    setDisplayMetaBySlug(getInitialLoaderDisplayMetaMap(loaderProducts));
    void loadMeta();

    const timerId = window.setInterval(() => {
      void loadMeta();
    }, 12000);

    return () => {
      cancelled = true;
      window.clearInterval(timerId);
    };
  }, []);

  useEffect(() => {
    function scrollToHashTarget() {
      const hash = window.location.hash.replace(/^#/, "");
      if (hash !== "instruction") return;
      window.requestAnimationFrame(() => {
        document.getElementById("instruction")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    scrollToHashTarget();
    window.addEventListener("hashchange", scrollToHashTarget);
    return () => window.removeEventListener("hashchange", scrollToHashTarget);
  }, []);

  return (
    <section className={`section loader-section fade-up${brandSlug ? " loader-section--branded" : ""}`} data-scroll-target>
      {brandSlug ? null : <LoaderDottedBackdrop wide />}
      <div className="container">
        {brandSlug ? null : (
          <div className="loader-hub">
            <LoaderHubHero />
            <LoaderHubContext.Provider value>
              <div className="loader-hub-grid">
                <LoaderRecentChanges />
                <LoaderCurrentStatus />
              </div>
            </LoaderHubContext.Provider>
          </div>
        )}
        {brandSlug ? null : (
          <div className="loader-intro">
            <button
              className="loader-note loader-guide-cta"
              type="button"
              onClick={() => {
                history.replaceState(null, "", "#instruction");
                document.getElementById("instruction")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <span>How Does it works? — Watch the video.</span>
              <span className="loader-guide-cta-icons" aria-hidden="true">
                <Camera size={16} strokeWidth={2.2} />
                <CircleArrowDown size={16} strokeWidth={2.2} />
              </span>
            </button>
          </div>
        )}

        {/* Main /loader is all-in-one (LoaderHubHero); product cards stay on branded loader pages only. */}
        {brandSlug ? (
        <div className="loader-grid">
          {loaderProducts.filter((item) => matchesGameFilter(LOADER_GAME_FILTERS, gameFilter, item.slug)).map((item) => {
            const locked = brandSlug && Array.isArray(brandProductSlugs)
              ? !brandProductSlugs.includes(item.slug)
              : false;
            const isLoading = !metaReady || !authReady || !badgesReady;
            if (isLoading) {
              return (
                <LoaderCardSkeleton
                  featurePreviewCount={item.featurePreviewCount || 3}
                  key={item.slug}
                />
              );
            }
            return (
              <LoaderCard
                item={item}
                displayMeta={displayMetaBySlug[item.slug]}
                subscriptionBadge={productBadges[item.slug] || "inactive"}
                brandSlug={brandSlug}
                brandName={brandName}
                locked={locked}
                onNavigate={onNavigate}
                key={item.slug}
              />
            );
          })}
        </div>
        ) : null}

        {brandSlug ? null : (
          <ProductShowcaseVideo
            id="instruction"
            src="/images/video/guide.mp4"
            poster="/images/video/thumbnail.png"
            chapters={loaderGuideChapters}
          />
        )}
      </div>
    </section>
  );
}

function SiteToastCard({ variant = "success", title, subtitle, icon: Icon, className = "", onClose, durationMs = 5000 }) {
  const closedRef = useRef(false);

  const finish = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    onClose();
  }, [onClose]);

  useEffect(() => {
    closedRef.current = false;
    const timer = window.setTimeout(finish, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, finish]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`site-toast is-${variant} ${className}`.trim()}
      style={{ "--toast-duration": `${durationMs}ms` }}
      role="status"
      aria-live="polite"
    >
      <div className="site-toast-content">
        <div className="site-toast-icon-wrap">
          <Icon className="site-toast-icon" aria-hidden="true" />
        </div>
        <div className="site-toast-message">
          <p className="site-toast-title">{title}</p>
          {subtitle ? <p className="site-toast-sub">{subtitle}</p> : null}
        </div>
        <button type="button" className="site-toast-close" onClick={finish} aria-label="Close">
          <X className="site-toast-close-icon" aria-hidden="true" />
        </button>
      </div>
      <span className="site-toast-progress" aria-hidden="true" onAnimationEnd={finish} />
    </div>,
    document.body,
  );
}

function AnimatedLaunchLetters({ text }) {
  return (
    <p className="loader-launch-letters">
      {Array.from(text).map((char, index) => (
        <span key={`${text}-${index}-${char}`} style={{ "--i": index }}>
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </p>
  );
}

function LoaderLaunchToast({ item, onClose }) {
  if (!item) return null;

  const subtitle = item.note ? `${item.copy} — ${item.note}` : item.copy;

  return (
    <SiteToastCard
      className="loader-launch-toast"
      variant={item.ok ? "success" : "error"}
      title={item.title}
      subtitle={subtitle}
      icon={item.ok ? CircleCheck : CircleX}
      durationMs={item.ok ? 3200 : 5200}
      onClose={onClose}
    />
  );
}

function LoaderDetailContent({
  slug,
  brandSlug = "",
  brandName = "",
  brandProductSlugs = null,
  removeLoaderFaq = false,
  removeGuides = false,
  onBack,
  onReady,
  preview = false,
}) {
  const product = getLoaderProduct(slug);
  const previewImages = useMemo(() => getProductPreviewImages(slug), [slug]);
  const lightboxImages = useMemo(() => getProductLightboxImages(slug), [slug]);
  const [changelog, setChangelog] = useState([]);
  const [changelogReady, setChangelogReady] = useState(false);
  const previewExtraCount = Math.max(0, (lightboxImages?.length || 0) - (previewImages?.length || 0));
  const appId = getLoaderAppId(slug);
  const { user, ready: authReady } = useAuthUser();
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(null);
  const [visibleLogs, setVisibleLogs] = useState(3);
  const [redeemState, setRedeemState] = useState(null);
  const [licenseRecord, setLicenseRecord] = useState(null);
  const [subscriptionMode, setSubscriptionMode] = useState("empty");
  const [subscriptionMetrics, setSubscriptionMetrics] = useState(null);
  const [launchBusy, setLaunchBusy] = useState(false);
  const [launchAnim, setLaunchAnim] = useState("idle");
  const [launchToast, setLaunchToast] = useState(null);
  const [appFrozen, setAppFrozen] = useState(false);
  const [appFreezeReady, setAppFreezeReady] = useState(false);
  const [redeemBootstrapReady, setRedeemBootstrapReady] = useState(false);
  const [subscriptionRefreshReady, setSubscriptionRefreshReady] = useState(false);
  const [loaderDisplayMeta, setLoaderDisplayMeta] = useState(null);
  const [loaderMetaReady, setLoaderMetaReady] = useState(false);
  const [downloadAccess, setDownloadAccess] = useState({
    downloadUrl: "",
    fileName: "",
    fileMeta: "No file uploaded yet.",
    fileSha: "",
  });
  const [downloadAccessReady, setDownloadAccessReady] = useState(false);
  const downloadUrlRef = useRef("");
  const subscriptionPollRef = useRef(null);
  const bannedMetricsSnapshotRef = useRef(null);

  const brandLocked =
    brandSlug && Array.isArray(brandProductSlugs) ? !brandProductSlugs.includes(slug) : false;

  useEffect(() => {
    if (brandLocked) onReady?.();
  }, [brandLocked, onReady]);

  const hasRedeemedKey = Boolean(redeemState?.licenseKey);
  const isLaunchBanned = hasRedeemedKey && subscriptionMode === "banned";
  const isLaunchFrozen = appFrozen || (hasRedeemedKey && subscriptionMode === "frozen");
  const launchActionReady =
    loaderMetaReady && appFreezeReady && authReady && redeemBootstrapReady && subscriptionRefreshReady;
  const isSubscriptionFrozen = hasRedeemedKey && isLaunchFrozen;
  // Free time bar and HOW TO LAUNCH card: active or frozen licenses, and any redeemed key that is not banned/expired.
  const showRedeemedPerks =
    subscriptionMode === "active" ||
    subscriptionMode === "frozen" ||
    (hasRedeemedKey && subscriptionMode === "pending");
  const displayVersion = loaderDisplayMeta?.version || product.version;
  const displayLastUpdate = loaderDisplayMeta?.lastUpdate || formatLoaderAppDate(product.updated);
  const displayStatus = loaderDisplayMeta?.status || "Undetected";
  const productGuideHref = getProductGuideHref(slug);

  function getProductStatusClass(status) {
    return getLoaderProductStatusClass(status);
  }

  useEffect(() => {
    setPreviewIndex(null);
    setVisibleLogs(3);
  }, [slug]);

  useEffect(() => {
    let cancelled = false;
    setChangelogReady(false);
    setVisibleLogs(3);

    if (!appId) {
      setChangelog([]);
      setChangelogReady(true);
      return undefined;
    }

    void fetchLoaderChangelogs(appId).then((entries) => {
      if (cancelled) return;
      setChangelog(entries);
      setChangelogReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [appId, slug]);

  function openPreviewLightbox(thumbnailIndex) {
    const thumbnail = previewImages[thumbnailIndex];
    if (!thumbnail) return;

    const lightboxIndex = lightboxImages.findIndex((image) => image.src === thumbnail.src);
    setPreviewIndex(lightboxIndex === -1 ? thumbnailIndex : lightboxIndex);
  }

  useEffect(() => {
    if (!appId) {
      setLoaderDisplayMeta(null);
      setLoaderMetaReady(true);
      return undefined;
    }

    let cancelled = false;
    setLoaderMetaReady(false);
    void fetchLoaderDisplayMeta(supabase, appId, product, { preferApi: true }).then((meta) => {
      if (cancelled) return;
      setLoaderDisplayMeta(meta);
      setLoaderMetaReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [appId, slug]);

  useEffect(() => {
    if (!appId) {
      setAppFrozen(false);
      setAppFreezeReady(true);
      return undefined;
    }

    let cancelled = false;
    setAppFreezeReady(false);

    const refreshAppFrozen = () => {
      void checkApplicationFrozen(supabase, appId).then((frozen) => {
        if (!cancelled) {
          setAppFrozen(frozen);
          setAppFreezeReady(true);
        }
      });
    };

    refreshAppFrozen();
    const timerId = window.setInterval(refreshAppFrozen, 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timerId);
    };
  }, [appId]);

  useEffect(() => {
    if (loaderMetaReady && appFreezeReady) onReady?.();
  }, [loaderMetaReady, appFreezeReady, onReady]);

  const detachSubscriptionUi = useCallback(() => {
    setRedeemState(null);
    setLicenseRecord(null);
    setSubscriptionMode("empty");
    setSubscriptionMetrics(null);
    setRedeemOpen(false);
    setDownloadOpen(false);
    setDownloadAccessReady(false);

    if (subscriptionPollRef.current) {
      window.clearInterval(subscriptionPollRef.current);
      subscriptionPollRef.current = null;
    }

    if (downloadUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(downloadUrlRef.current);
    }
    downloadUrlRef.current = "";

    setDownloadAccess({ downloadUrl: "", fileName: "", fileMeta: "No file uploaded yet.", fileSha: "" });
  }, []);

  const applyDownloadAccess = useCallback((result, { ready = true } = {}) => {
    if (
      downloadUrlRef.current?.startsWith("blob:") &&
      downloadUrlRef.current !== result.downloadUrl
    ) {
      URL.revokeObjectURL(downloadUrlRef.current);
    }

    downloadUrlRef.current = result.downloadUrl || "";
    setDownloadAccess(result);
    setDownloadAccessReady(ready);
  }, []);

  useEffect(() => {
    if (!appId) {
      setDownloadAccessReady(false);
      return;
    }

    const cached = getCachedLoaderDownloadAccess(appId);
    if (cached.fileName || cached.downloadUrl) {
      applyDownloadAccess(cached, { ready: true });
    }
  }, [appId, applyDownloadAccess]);

  useEffect(() => {
    if (!authReady || !user || !appId || hasRedeemedKey) return undefined;

    const profile = extractDiscordProfile(user);
    if (!profile?.authUserId) return undefined;

    let cancelled = false;

    void resolveLoaderDownloadAccess(supabase, appId, profile).then((result) => {
      if (result.downloadUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(result.downloadUrl);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [appId, applyDownloadAccess, authReady, hasRedeemedKey, user?.id]);

  useEffect(() => {
    if (!authReady) {
      setRedeemBootstrapReady(false);
      return undefined;
    }

    if (!user) {
      detachSubscriptionUi();
      setRedeemBootstrapReady(true);
      return undefined;
    }

    if (!appId) {
      setRedeemBootstrapReady(true);
      return undefined;
    }

    let cancelled = false;
    setRedeemBootstrapReady(false);

    void resolveRestoredSubscriptionSession(supabase, {
      appId,
      productSlug: slug,
      authUser: user,
    })
      .then((result) => {
        if (cancelled) return;

        if (result.clearStorage) {
          clearCompletedRedeem(slug, appId);
        }

        if (result.redeemState) {
          saveCompletedRedeem(result.redeemState, slug, appId);
          setRedeemState(result.redeemState);
          return;
        }

        setRedeemState(null);
      })
      .finally(() => {
        if (!cancelled) setRedeemBootstrapReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [appId, authReady, detachSubscriptionUi, slug, user?.id]);

  const handleRedeemCompleted = useCallback((payload) => {
    setRedeemState(payload?.licenseKey ? { licenseKey: payload.licenseKey, profile: payload.profile } : null);
    if (payload?.licenseKey && appId) {
      void checkApplicationFrozen(supabase, appId).then((frozen) => setAppFrozen(frozen));
    }
  }, [appId]);

  const handleOpenDownloadFromRedeem = useCallback((access) => {
    if (!access?.downloadUrl) return;

    if (
      downloadUrlRef.current?.startsWith("blob:") &&
      downloadUrlRef.current !== access.downloadUrl
    ) {
      URL.revokeObjectURL(downloadUrlRef.current);
    }

    downloadUrlRef.current = access.downloadUrl;
    applyDownloadAccess({
      downloadUrl: access.downloadUrl,
      fileName: access.fileName || "",
      fileMeta: access.fileMeta || "No file uploaded yet.",
      fileSha: access.fileSha || "",
    });
    setRedeemOpen(false);
    setDownloadOpen(true);
  }, [applyDownloadAccess]);

  const clearSubscriptionSession = useCallback(() => {
    clearCompletedRedeem(slug, appId);
    bannedMetricsSnapshotRef.current = null;
    setRedeemState(null);
    setLicenseRecord(null);
    setSubscriptionMode("empty");
    setSubscriptionMetrics(null);
    setRedeemOpen(false);
    setDownloadOpen(false);

    if (subscriptionPollRef.current) {
      window.clearInterval(subscriptionPollRef.current);
      subscriptionPollRef.current = null;
    }

    if (downloadUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(downloadUrlRef.current);
    }
    downloadUrlRef.current = "";

    setDownloadAccess({ downloadUrl: "", fileName: "", fileMeta: "No file uploaded yet.", fileSha: "" });
    setDownloadAccessReady(false);
  }, [appId, slug]);

  const refreshSubscription = useCallback(async () => {
    if (!appId || !redeemState?.licenseKey) {
      setLicenseRecord(null);
      setSubscriptionMode("empty");
      setSubscriptionMetrics(null);
      return;
    }

    const result = await syncLinkedLicense(supabase, {
      appId,
      licenseKey: redeemState.licenseKey,
      profile: redeemState.profile,
    });

    if (result.keyMissing || result.mode === "expired") {
      clearSubscriptionSession();
      return;
    }

    setLicenseRecord(result.license);
    setSubscriptionMode(result.mode);
    if ((result.mode === "active" || result.mode === "frozen" || result.mode === "banned") && result.license) {
      setSubscriptionMetrics(syncSubscriptionMetrics(result.license, result.mode, bannedMetricsSnapshotRef));
    } else {
      bannedMetricsSnapshotRef.current = null;
      setSubscriptionMetrics(null);
    }
  }, [appId, clearSubscriptionSession, redeemState]);

  useEffect(() => {
    if (!authReady || !redeemBootstrapReady) {
      setSubscriptionRefreshReady(false);
      return undefined;
    }

    if (!hasRedeemedKey) {
      setSubscriptionRefreshReady(true);
      return undefined;
    }

    let cancelled = false;
    setSubscriptionRefreshReady(false);

    void refreshSubscription().finally(() => {
      if (!cancelled) setSubscriptionRefreshReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [authReady, redeemBootstrapReady, hasRedeemedKey, redeemState?.licenseKey, refreshSubscription]);

  useEffect(() => {
    void refreshSubscription();

    if (subscriptionPollRef.current) {
      window.clearInterval(subscriptionPollRef.current);
      subscriptionPollRef.current = null;
    }

    if (!redeemState?.licenseKey || !appId) return undefined;

    const pollMs = subscriptionMode === "pending" ? 2000 : 8000;
    subscriptionPollRef.current = window.setInterval(() => {
      void refreshSubscription();
    }, pollMs);

    return () => {
      if (subscriptionPollRef.current) {
        window.clearInterval(subscriptionPollRef.current);
        subscriptionPollRef.current = null;
      }
    };
  }, [appId, redeemState?.licenseKey, redeemState?.profile, refreshSubscription, subscriptionMode]);

  useEffect(() => {
    if (
      (subscriptionMode !== "active" && subscriptionMode !== "frozen" && subscriptionMode !== "banned") ||
      !licenseRecord
    ) {
      return undefined;
    }

    if (subscriptionMode === "frozen" || subscriptionMode === "banned") {
      setSubscriptionMetrics(syncSubscriptionMetrics(licenseRecord, subscriptionMode, bannedMetricsSnapshotRef));
      return undefined;
    }

    const tick = () => {
      if (isExpiredLinkedLicense(licenseRecord)) {
        clearSubscriptionSession();
        return;
      }

      setSubscriptionMetrics(computeSubscriptionMetrics(licenseRecord));
    };
    tick();
    const timerId = window.setInterval(tick, 1000);
    return () => window.clearInterval(timerId);
  }, [clearSubscriptionSession, licenseRecord, subscriptionMode]);

  useEffect(() => {
    if (!authReady || !appId) return undefined;

    if (!hasRedeemedKey) {
      if (downloadUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(downloadUrlRef.current);
      }
      downloadUrlRef.current = "";
      setDownloadAccess({ downloadUrl: "", fileName: "", fileMeta: "No file uploaded yet.", fileSha: "" });
      setDownloadAccessReady(false);
      return undefined;
    }

    const profile = redeemState?.profile || (user ? extractDiscordProfile(user) : null);
    if (!profile?.authUserId) return undefined;

    const cached = getCachedLoaderDownloadAccess(appId);
    if (cached.fileName || cached.downloadUrl) {
      applyDownloadAccess(cached, { ready: true });
    } else {
      setDownloadAccessReady(false);
    }

    let cancelled = false;

    void resolveLoaderDownloadAccess(supabase, appId, profile).then((result) => {
      if (cancelled) {
        if (result.downloadUrl?.startsWith("blob:")) URL.revokeObjectURL(result.downloadUrl);
        return;
      }

      applyDownloadAccess(result, { ready: true });
    });

    return () => {
      cancelled = true;
    };
  }, [appId, applyDownloadAccess, authReady, hasRedeemedKey, redeemState?.profile, user?.id]);

  useEffect(
    () => () => {
      if (downloadUrlRef.current?.startsWith("blob:")) URL.revokeObjectURL(downloadUrlRef.current);
    },
    [],
  );

  const isSpooferDownloadMode = slug === "permanent-spoofer" || slug === "temporary-spoofer";

  const performLaunch = useCallback(async () => {
    if (launchBusy) return;
    if (isLaunchBanned) {
      setLaunchToast({ ok: false, message: "Your license has been banned. Launch is unavailable." });
      return;
    }
    if (isLaunchFrozen) {
      setLaunchToast({ ok: false, message: "This service is currently frozen. Launch is unavailable." });
      return;
    }

    // Spoofer products skip the redeem + connect-loader protocol handoff and
    // just download the newest uploaded Loader.exe. The browser's
    // "Open after download" prompt handles the actual launch — nothing to
    // execute server-side. An iframe, not a navigation, so the current page
    // stays mounted and the UI thread doesn't flash through a 307 round-trip.
    if (isSpooferDownloadMode) {
      setLaunchBusy(true);
      setLaunchAnim("busy");
      try {
        // The loader download needs a Discord session with an Active or redeemed license
        // (same rules as /loader): ask for a short-lived signed URL, then download that.
        const token = await getSiteAccessToken();
        if (!token) throw new Error("Sign in with Discord to download the loader.");
        const response = await fetch("/api/loader-access", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ action: "download" }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.url) throw new Error(result?.error || "Could not start the loader download.");

        const iframe = document.createElement("iframe");
        iframe.style.display = "none";
        iframe.src = result.url;
        document.body.appendChild(iframe);
        window.setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 30000);
        setLaunchAnim("launched");
        setLaunchToast({ ok: true, message: "Loader download started. Open it when the browser prompts." });
        window.setTimeout(() => setLaunchAnim("idle"), 3200);
      } catch (error) {
        setLaunchToast({ ok: false, message: error?.message || "Could not start the loader download." });
        setLaunchAnim("idle");
      } finally {
        setLaunchBusy(false);
      }
      return;
    }

    if (!hasRedeemedKey) {
      setRedeemOpen(true);
      return;
    }

    setLaunchBusy(true);
    setLaunchAnim("launching");
    const startedAt = Date.now();
    const resultPromise = triggerLocalLoaderLaunch(redeemState.licenseKey);

    const remainingTakeoffMs = Math.max(0, 850 - (Date.now() - startedAt));
    if (remainingTakeoffMs) {
      await new Promise((resolve) => {
        window.setTimeout(resolve, remainingTakeoffMs);
      });
    }

    setLaunchAnim("busy");
    const result = await resultPromise;
    setLaunchBusy(false);
    setLaunchToast(result);
    if (result.ok) {
      setLaunchAnim("launched");
      window.setTimeout(() => {
        setLaunchAnim("idle");
      }, 3200);
      window.setTimeout(() => void refreshSubscription(), 400);
      window.setTimeout(() => void refreshSubscription(), 1600);
      window.setTimeout(() => void refreshSubscription(), 3200);
    } else {
      setLaunchAnim("idle");
    }
  }, [appId, hasRedeemedKey, isLaunchBanned, isLaunchFrozen, isSpooferDownloadMode, launchBusy, redeemState?.licenseKey, refreshSubscription, slug]);

  const handleLaunchClick = useCallback(() => performLaunch(), [performLaunch]);

  // Make feature groups similar to product page
  const loaderFeatureSections =
    loaderFeatureSectionsBySlug[slug]?.() ??
    [
      {
        title: "Core",
        items: product.modules.slice(0, 3),
      },
      {
        title: "Visuals",
        items: product.modules.slice(3, 6),
      },
      {
        title: "Extra",
        items: product.modules.slice(6),
      },
    ];

  const loaderFeaturesSection = (
    <div className={`loader-features-below-hero${slug === "permanent-spoofer" ? " loader-features-below-hero--stacked" : ""}`}>
      <div
        className={
          slug === "permanent-spoofer"
            ? "loader-feature-grid loader-feature-grid--stacked"
            : "product-feature-grid loader-feature-grid"
        }
      >
        {loaderFeatureSections.map((section, sectionIndex) => (
          <article
            className="product-feature-card loader-feature-card"
            key={`${section.title || "section"}-${sectionIndex}`}
          >
            <h3>{section.title}</h3>
            {section.groups?.length ? (
              section.groups.map((group, groupIndex) => (
                <div className="product-feature-group" key={`${group.title || "group"}-${groupIndex}`}>
                  {group.title ? <h4 className="product-feature-group-title">{group.title}</h4> : null}
                  <ul>
                    {group.items.map((item, itemIndex) => (
                      <li key={`${itemIndex}-${item}`}>
                        <Check size={16} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            ) : (
              <ul>
                {section.items.map((item, itemIndex) => (
                  <li key={`${itemIndex}-${item}`}>
                    <Check size={16} />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
      {brandSlug ? null : (
        <Link className="button button-logout full loader-features-details-button" href={`${productHref({ slug })}#product-features`}>
          Browse all Features & Details
          <ArrowRight size={16} strokeWidth={2.4} />
        </Link>
      )}
    </div>
  );

  if (brandLocked) {
    return (
      <section className="section loader-section fade-up loader-section--branded" data-scroll-target>
        <div className="container">
          <div className="loader-detail-locked">
            <div className="loader-detail-locked-card">
              <span className="loader-detail-locked-icon" aria-hidden="true">
                <Lock size={28} strokeWidth={2.2} />
              </span>
              <h2>This product is not available</h2>
              <p>
                This product is not part of {brandName || "this brand"}&apos;s offering.
              </p>
              <Link className="button loader-detail-locked-back" href={`/loader?${brandSlug}`}>
                <ArrowLeft size={16} strokeWidth={2.4} />
                Back to Remote Loader
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`section loader-section fade-up${brandSlug ? " loader-section--branded" : ""}`} data-scroll-target>
      <div className="container">
        {onBack ? (
          <button type="button" className="loader-preview-back" onClick={onBack}>
            <ArrowLeft size={16} strokeWidth={2.4} />
            Back to Remote Loader
          </button>
        ) : null}
        {slug === "rob-run" ? (
          <div className="loader-detail-announce loader-detail-announce--warning" role="status">
            <span className="loader-detail-announce-icon" aria-hidden="true">
              <AlertTriangle size={18} strokeWidth={2.4} />
            </span>
            <p>
              Because of the recent anti-cheat updates, we are also planning updates regarding the km layer of the cheat, which will be added soon!
            </p>
          </div>
        ) : null}
        <div className="loader-detail-layout">
          <div className="loader-detail-left-column">
            <article className="loader-detail-hero">
              <div className="loader-detail-visual">
                <img
                  src={brandSlug ? getResellerProductImage(slug) : product.image}
                  alt={product.name}
                  onError={brandSlug ? (event) => {
                    if (event.currentTarget.src !== product.image) event.currentTarget.src = product.image;
                  } : undefined}
                />
              </div>
              <div className="loader-detail-hero-body">
                <div className="loader-detail-copy">
                  <h2>{product.name}</h2>
                  <p>{applyBrandName(product.description, brandName)}</p>
                </div>
                <div className="loader-detail-meta-strip">
                  <div className="loader-detail-meta-item">
                    <div className="loader-detail-meta-icon">
                      <ShieldCheck size={24} />
                    </div>
                    <div>
                      {!loaderMetaReady ? (
                        <>
                          <SkeletonBlock className="skeleton-meta-label" />
                          <SkeletonBlock className="skeleton-meta-value" />
                        </>
                      ) : (
                        <>
                          <small>STATUS</small>
                          <strong className={`loader-product-status ${getProductStatusClass(displayStatus)}`}>
                            {displayStatus}
                          </strong>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="loader-detail-meta-item">
                    <div className="loader-detail-meta-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M8 2v4"></path>
                        <path d="M16 2v4"></path>
                        <rect width="18" height="18" x="3" y="4" rx="2"></rect>
                        <path d="M3 10h18"></path>
                      </svg>
                    </div>
                    <div>
                      {!loaderMetaReady ? (
                        <>
                          <SkeletonBlock className="skeleton-meta-label" />
                          <SkeletonBlock className="skeleton-meta-value" />
                        </>
                      ) : (
                        <>
                          <small>LAST UPDATE</small>
                          <strong>{displayLastUpdate}</strong>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="loader-detail-meta-item">
                    <div className="loader-detail-meta-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                      </svg>
                    </div>
                    <div>
                      {!loaderMetaReady ? (
                        <>
                          <SkeletonBlock className="skeleton-meta-label" />
                          <SkeletonBlock className="skeleton-meta-value" />
                        </>
                      ) : (
                        <>
                          <small>VERSION</small>
                          <strong>{displayVersion}</strong>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="loader-detail-actions loader-launch-actions">
                  {!launchActionReady ? (
                    <SkeletonBlock className="skeleton-loader-launch-button" />
                  ) : (
                    <>
                      <button
                        className={`button loader-launch-button${
                          (hasRedeemedKey || isSpooferDownloadMode) && !isLaunchBanned && !isLaunchFrozen
                            ? ` loader-launch-button--animated is-${launchAnim}`
                            : ""
                        }`}
                        type="button"
                        disabled={
                          preview ||
                          launchBusy ||
                          isLaunchBanned ||
                          isLaunchFrozen ||
                          launchAnim === "launched" ||
                          launchAnim === "busy" ||
                          launchAnim === "launching"
                        }
                        onClick={() => void handleLaunchClick()}
                      >
                        {isLaunchBanned ? (
                          <>
                            <ShieldX size={18} />
                            BANNED
                          </>
                        ) : isLaunchFrozen ? (
                          <>
                            <Snowflake size={18} />
                            FROZEN
                          </>
                        ) : !hasRedeemedKey && !isSpooferDownloadMode ? (
                          <>
                            <TicketPercent size={18} />
                            Redeem License
                          </>
                        ) : (
                          <>
                            <span
                              className="loader-launch-state loader-launch-state--default"
                              aria-hidden={launchAnim !== "idle" && launchAnim !== "launching"}
                            >
                              <span className="loader-launch-icon">
                                <Rocket size={18} strokeWidth={2.2} />
                              </span>
                              <AnimatedLaunchLetters text="Launch" />
                            </span>
                            <span
                              className="loader-launch-state loader-launch-state--busy"
                              aria-hidden={launchAnim !== "busy"}
                            >
                              <Loader2 size={18} className="loader-launch-spinner" />
                              <AnimatedLaunchLetters text="Launching..." />
                            </span>
                            <span
                              className="loader-launch-state loader-launch-state--sent"
                              aria-hidden={launchAnim !== "launched"}
                            >
                              <span className="loader-launch-icon loader-launch-icon--check">
                                <Check size={18} strokeWidth={2.6} />
                              </span>
                              <AnimatedLaunchLetters text="Launched" />
                            </span>
                          </>
                        )}
                      </button>
                      {hasRedeemedKey && !isLaunchBanned && !isLaunchFrozen ? (
                        <button
                          className="button loader-launch-button loader-launch-button--compact"
                          type="button"
                          aria-label="Download loader"
                          onClick={() => setDownloadOpen(true)}
                        >
                          <CircleArrowDown size={20} />
                        </button>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            </article>

            {showRedeemedPerks ? (
              <Link className="loader-howto-card" href={LOADER_INSTALLATION_GUIDE_HREF}>
                <span className="loader-howto-card-icon" aria-hidden="true">
                  <Camera size={18} strokeWidth={2.2} />
                </span>
                <span className="loader-howto-card-text">
                  <strong>HOW TO LAUNCH?</strong>
                  <small>Watch our 1 minute guide.</small>
                </span>
                <ArrowRight size={16} strokeWidth={2.4} />
              </Link>
            ) : null}

            {loaderFeaturesSection}
          </div>

          <aside className="loader-detail-stack">
            <div className="loader-side-card">
              <div className="loader-subscription-header">
                <div className="loader-subscription-header-inner">
                  <div className="loader-subscription-header-left">
                    <div className="loader-subscription-header-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <line x1="19" x2="19" y1="8" y2="14"></line>
                        <line x1="22" x2="16" y1="11" y2="11"></line>
                      </svg>
                    </div>
                    <h2>Subscription</h2>
                  </div>
                </div>
              </div>
              <div className="loader-subscription-body">
                {!loaderMetaReady ? (
                  <div className="loader-subscription-empty">
                    <div className="loader-subscription-empty-icon">
                      <SkeletonBlock className="skeleton-subscription-icon" />
                    </div>
                    <div>
                      <SkeletonBlock className="skeleton-subscription-title" />
                      <SkeletonBlock className="skeleton-subscription-text" />
                    </div>
                  </div>
                ) : (subscriptionMode === "active" || subscriptionMode === "frozen" || subscriptionMode === "banned") &&
                  subscriptionMetrics ? (
                  <div
                    className={`loader-subscription-live${
                      subscriptionMode === "frozen" || subscriptionMode === "banned"
                        ? " loader-subscription-live--frozen"
                        : ""
                    }`}
                  >
                    <div className="loader-subscription-live-head">
                      <span className="loader-subscription-live-dot" />
                      <span className="loader-subscription-live-label">{subscriptionMetrics.statusLabel}</span>
                    </div>
                    <div className="loader-subscription-live-row">
                      <span>Time Left</span>
                      <strong>{subscriptionMetrics.timeLeft}</strong>
                    </div>
                    <div className="loader-subscription-progress-track">
                      <div
                        className="loader-subscription-progress-fill"
                        style={{
                          "--subscription-progress-scale": (
                            subscriptionMetrics.progressPercent / 100
                          ).toFixed(4),
                        }}
                      />
                    </div>
                    <div className="loader-subscription-live-row loader-subscription-live-row--expiry">
                      <span>Expiry Date</span>
                      <span className="loader-subscription-expiry-value">{subscriptionMetrics.expiryDate}</span>
                    </div>
                    {subscriptionMode === "frozen" ? (
                      <p className="loader-subscription-frozen-note">
                        Subscription time is paused while this service is frozen by the administrator.
                      </p>
                    ) : subscriptionMode === "banned" ? (
                      <p className="loader-subscription-frozen-note">
                        Your license has been revoked. Subscription time is frozen.
                      </p>
                    ) : null}
                  </div>
                ) : redeemState?.licenseKey ? (
                  isSubscriptionFrozen ? (
                    <div className="loader-subscription-live loader-subscription-live--frozen">
                      <div className="loader-subscription-live-head">
                        <span className="loader-subscription-live-dot" />
                        <span className="loader-subscription-live-label">Freezed</span>
                      </div>
                      <div className="loader-subscription-live-row">
                        <span>License Key</span>
                        <strong>{redeemState.licenseKey}</strong>
                      </div>
                      <div className="loader-subscription-live-row">
                        <span>Status</span>
                        <strong>Freezed</strong>
                      </div>
                      <p className="loader-subscription-frozen-note">
                        This application is currently frozen. Launch and subscription time are temporarily unavailable.
                      </p>
                    </div>
                  ) : (
                  <div className="loader-subscription-active">
                    <div className="loader-subscription-active-row">
                      <span>License Key</span>
                      <strong>{redeemState.licenseKey}</strong>
                    </div>
                    <div className="loader-subscription-active-row">
                      <span>Status</span>
                      <strong>
                        {subscriptionMode === "expired"
                          ? "Expired"
                          : subscriptionMode === "pending"
                            ? "Not Activated"
                            : "INACTIVE"}
                      </strong>
                    </div>
                    <div className="loader-subscription-active-separator" />
                    <p className="loader-subscription-active-note">
                      Time starts when the key is activated in the loader.
                    </p>
                  </div>
                  )
                ) : (
                  <div className="loader-subscription-empty">
                    <div className="loader-subscription-empty-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <line x1="19" x2="19" y1="8" y2="14"></line>
                        <line x1="22" x2="16" y1="11" y2="11"></line>
                      </svg>
                    </div>
                    <div>
                      <h3>No active subscription</h3>
                      <p>You don't have a subscription for this software</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            {showRedeemedPerks ? (
              Number(licenseRecord?.discord_extension_ms || 0) > 0 ? (
                <div className="loader-free-time-bar" role="note">
                  <p className="loader-free-time-bar-extended">
                    <Check size={16} className="loader-free-time-bar-check" aria-hidden="true" />
                    <span>This license was successfully extended (+{Math.round(Number(licenseRecord.discord_extension_ms) / 3600000)}h)</span>
                  </p>
                </div>
              ) : (
                <div className="loader-free-time-bar" role="note">
                  <div className="loader-free-time-bar-head">
                    <span className="loader-free-time-bar-badge">FREE</span>
                    <strong>Get free time for your license!</strong>
                  </div>
                  <p>
                    <a
                      className="loader-free-time-bar-link"
                      href={DISCORD_INVITE_URL}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Join our Discord
                    </a>
                    , leave an honest review with a screenshot and redeem your key to get free time.
                    It is fully automatic, and each license can be extended once.
                  </p>
                </div>
              )
            ) : null}
            <div className="loader-side-card loader-actions-card">
              <div className="loader-actions-header">
                <div className="loader-actions-header-inner">
                  <div className="loader-actions-header-left">
                    <div className="loader-actions-header-icon">
                      <Zap size={20} />
                    </div>
                    <h2>Actions</h2>
                  </div>
                </div>
              </div>
              <div className="loader-actions-body">
                {!removeLoaderFaq ? (
                  <Link className="loader-actions-item" href={LOADER_INSTALLATION_GUIDE_HREF}>
                    <span className="loader-actions-item-icon">
                      <Play size={18} />
                    </span>
                    <span className="loader-actions-item-text">
                      <strong>How to launch loader</strong>
                      <small>Watch the setup video guide.</small>
                    </span>
                    <ArrowRight size={16} strokeWidth={2.4} />
                  </Link>
                ) : null}
                {!removeGuides ? (
                  <Link className="loader-actions-item" href={productGuideHref}>
                    <span className="loader-actions-item-icon">
                      <Info size={18} />
                    </span>
                    <span className="loader-actions-item-text">
                      <strong>Initialization guide</strong>
                      <small>Read the help &amp; init docs.</small>
                    </span>
                    <ArrowRight size={16} strokeWidth={2.4} />
                  </Link>
                ) : null}
                <a className="loader-actions-item" href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">
                  <span className="loader-actions-item-icon">
                    <Headphones size={18} />
                  </span>
                  <span className="loader-actions-item-text">
                    <strong>Contact support</strong>
                    <small>Reach our team on Discord.</small>
                  </span>
                  <ArrowRight size={16} strokeWidth={2.4} />
                </a>
              </div>
            </div>
            <div className="loader-side-card loader-changelog-card">
              <div className="loader-changelog-header">
                <div className="loader-changelog-header-inner">
                  <div className="loader-changelog-header-left">
                    <div className="loader-changelog-header-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                        <path d="M3 3v5h5"></path>
                        <path d="M12 7v5l4 2"></path>
                      </svg>
                    </div>
                    <h2>Changelog</h2>
                  </div>
                </div>
              </div>
              <div className="loader-changelog-body">
                {!changelogReady ? (
                  <div className="loader-subscription-empty">
                    <div>
                      <h3>Loading changelog…</h3>
                      <p>Fetching the latest release notes.</p>
                    </div>
                  </div>
                ) : changelog.length ? (
                  <>
                    <ol className="loader-changelog-list">
                      {changelog.slice(0, visibleLogs).map((entry, entryIndex) => (
                        <li className="loader-changelog-entry" key={`${entry.version}-${entry.date}-${entryIndex}`}>
                          <div className="loader-changelog-entry-head">
                            <strong className="loader-changelog-version">{entry.version}</strong>
                            <span className="loader-changelog-date">{entry.date}</span>
                            {entryIndex === 0 ? <span className="loader-changelog-badge">NEW</span> : null}
                          </div>
                          <ul className="loader-changelog-notes">
                            {entry.notes.map((note, noteIndex) => (
                              <li key={`${entry.version}-${noteIndex}`}>
                                <Check size={14} />
                                <span>{note}</span>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ol>
                    {visibleLogs < changelog.length ? (
                      <button
                        type="button"
                        className="loader-changelog-more"
                        onClick={() => setVisibleLogs((count) => count + 3)}
                      >
                        <span>
                          <ChevronRight size={16} strokeWidth={2.4} />
                          Load older changelogs
                        </span>
                      </button>
                    ) : (
                      <p className="loader-changelog-end">You've reached the oldest release.</p>
                    )}
                  </>
                ) : (
                  <div className="loader-subscription-empty">
                    <div className="loader-subscription-empty-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                        <path d="M3 3v5h5"></path>
                        <path d="M12 7v5l4 2"></path>
                      </svg>
                    </div>
                    <div>
                      <h3>No changelog yet</h3>
                      <p>Release notes will appear here once published.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            {brandSlug ? null : (
            <div className="loader-side-card loader-preview-card">
              <div className="loader-preview-header">
                <div className="loader-preview-header-inner">
                  <div className="loader-preview-header-left">
                    <div className="loader-preview-header-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                        <circle cx="8.5" cy="8.5" r="1.5"></circle>
                        <polyline points="21 15 16 10 5 21"></polyline>
                      </svg>
                    </div>
                    <h2>Preview</h2>
                  </div>
                </div>
              </div>
              <div className="loader-preview-body">
                <div className="loader-preview-grid">
                  {(previewImages || []).map((img, idx) => (
                    <button
                      type="button"
                      className={`loader-preview-image-shell${img.video ? " loader-preview-image-shell--video" : ""}`}
                      key={`preview-${img.src}`}
                      disabled={!loaderMetaReady}
                      onClick={() => openPreviewLightbox(idx)}
                      aria-label={img.alt}
                    >
                      {img.video ? (
                        <video
                          src={`${img.video}#t=115`}
                          muted
                          playsInline
                          preload="metadata"
                          disablePictureInPicture
                          tabIndex={-1}
                          aria-hidden="true"
                          className={`loader-preview-image${loaderMetaReady ? "" : " loader-preview-image--ghost"}`}
                          onLoadedMetadata={(event) => {
                            try {
                              event.currentTarget.currentTime = 115;
                            } catch {}
                          }}
                        />
                      ) : (
                        <img
                          src={img.src}
                          alt={loaderMetaReady ? img.alt : ""}
                          className={`loader-preview-image${loaderMetaReady ? "" : " loader-preview-image--ghost"}`}
                          loading="lazy"
                          aria-hidden={!loaderMetaReady}
                        />
                      )}
                      {!loaderMetaReady ? <SkeletonBlock className="loader-preview-image-overlay" /> : null}
                      <span className="loader-preview-zoom" aria-hidden="true">
                        {img.video ? (
                          <Play size={22} strokeWidth={2.4} fill="currentColor" />
                        ) : (
                          <Search size={22} strokeWidth={2.2} />
                        )}
                      </span>
                    </button>
                  ))}
                  {previewExtraCount > 0 ? (() => {
                    const nextImage =
                      lightboxImages.find((image) => image.lightboxOnly) ||
                      lightboxImages[previewImages.length] ||
                      null;
                    return (
                      <button
                        type="button"
                        className="loader-preview-image-shell loader-preview-more"
                        disabled={!loaderMetaReady}
                        onClick={() => {
                          const firstHidden = lightboxImages.findIndex((image) => image.lightboxOnly);
                          setPreviewIndex(firstHidden === -1 ? previewImages.length : firstHidden);
                        }}
                        aria-label={`View ${previewExtraCount} more images`}
                      >
                        {nextImage ? (
                          <img
                            className="loader-preview-more-bg"
                            src={nextImage.src}
                            alt=""
                            loading="lazy"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span className="loader-preview-more-overlay">
                          <Images size={22} />
                          <span className="loader-preview-more-count">+{previewExtraCount}</span>
                        </span>
                      </button>
                    );
                  })() : null}
                </div>
              </div>
            </div>
            )}
          </aside>
        </div>
      </div>

      {brandSlug ? null : lightboxImages.length ? (
        <ProductImageLightbox
          images={lightboxImages}
          index={previewIndex}
          onIndexChange={setPreviewIndex}
          onClose={() => setPreviewIndex(null)}
        />
      ) : null}

      <LoaderRedeemModal
        open={redeemOpen}
        onOpenChange={setRedeemOpen}
        productSlug={slug}
        appId={appId}
        linkedLicenseKey={redeemState?.licenseKey || ""}
        onCompleted={handleRedeemCompleted}
        onOpenDownload={handleOpenDownloadFromRedeem}
      />

      <LoaderDownloadModal
        open={downloadOpen}
        onOpenChange={setDownloadOpen}
        loading={hasRedeemedKey && !downloadAccessReady}
        downloadUrl={downloadAccess.downloadUrl}
        fileName={downloadAccess.fileName}
        fileMeta={downloadAccess.fileMeta}
        fileSha={downloadAccess.fileSha}
      />

      <LoaderLaunchToast item={launchToast} onClose={() => setLaunchToast(null)} />
    </section>
  );
}

function NickPanel() {
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);

  return (
    <div className="account-panel">
      <div className="mc-head dark">
        <img src="/images/phantom.png" alt="" />
      </div>
      <div className="account-form">
        <FloatingInput label="EMAIL" value={email} onChange={setEmail} type="email" />
        <button className="button button-secondary" type="button" onClick={() => setSaved(true)}>
          {saved ? "Change" : "Save email"}
        </button>
      </div>
    </div>
  );
}

function ShopHeader({ activeServer, servers, setActiveIndex }) {
  return (
    <header className="shop-header">
      <div className="container">
        <div className="shop-top fade-up">
          <div>
            <h1>Products</h1>
            <p>Choose your phantom-cheats.com product and complete checkout.</p>
          </div>
          <NickPanel />
        </div>
        <div className="server-tabs">
          {servers.map((server, index) => (
            <button
              className={server.slug === activeServer.slug ? "active" : ""}
              key={server.slug}
              type="button"
              onClick={() => setActiveIndex(index)}
            >
              <span>Game</span>
              <strong>{server.name}</strong>
            </button>
          ))}
        </div>
        <div className="shop-current">
          <h2>
            Products <span>{activeServer.name}</span>
          </h2>
          <button type="button" className="down-link" onClick={() => document.querySelector("#products")?.scrollIntoView({ behavior: "smooth" })}>
            Scroll down <CircleArrowDown size={20} />
          </button>
        </div>
      </div>
    </header>
  );
}

function PackageCard({ item }) {
  const href = checkoutHrefForItem(item);

  return (
    <article className="package-card">
      {item.discount ? (
        <div className="discount-pill">
          <BadgePercent size={18} />
          <span>{item.discount}% OFF</span>
        </div>
      ) : null}
      {item.new ? <div className="new-pill">New</div> : null}
      {item.highlight ? <div className="highlight-pill">{item.highlight}</div> : null}
      <div className="package-image">
        <img src={item.image} alt={item.name} />
      </div>
      <div className="package-body">
        <h3>{item.name}</h3>
        {item.include?.length ? (
          <div className="include-list">
            <strong>Package includes:</strong>
            <div>
              {item.include.map((inc) => (
                <span key={`${item.slug}-${inc.id}`}>
                  <img src={inc.image} alt="" />
                  {inc.amount}
                </span>
              ))}
            </div>
          </div>
        ) : null}
        <PriceBlock oldPrice={item.minOldPrice} price={item.minPrice} />
        <Link className="button button-secondary full" href={href}>
          Buy now
        </Link>
      </div>
    </article>
  );
}

function ProductCard({ item }) {
  const href = checkoutHrefForItem(item);

  return (
    <article className="product-card">
      <div className="product-img">
        <img src={item.image} alt={item.name} />
      </div>
      <div className="product-content">
        <div className="product-heading">
          <h3>{item.name}</h3>
          {item.new ? <span>New</span> : item.highlight ? <span>{item.highlight}</span> : null}
          {item.discount ? <span>{item.discount}% off</span> : null}
        </div>
        <PriceBlock oldPrice={item.minOldPrice} price={item.minPrice} compact />
        <Link className="button button-secondary" href={href}>
          Buy now
        </Link>
      </div>
    </article>
  );
}

function PriceBlock({ oldPrice, price, compact = false }) {
  return (
    <div className={`price-block ${compact ? "compact" : ""}`}>
      {oldPrice ? (
        <div className="old-price">
          <span>Od</span>
          <strong>{money(oldPrice)}</strong>
          <small>zł</small>
        </div>
      ) : null}
      <div>
        {oldPrice ? <span>Teraz</span> : <span>Od</span>}
        <strong>{money(price)}</strong>
      </div>
    </div>
  );
}

function FeatureValue({ product, slug }) {
  const item = product.features?.find((feature) => feature.slug === slug);
  if (!item || item.boolValue === false) return <Minus size={18} />;
  if (item.type === "text" && item.textValue) return <span className="feature-text">{item.textValue}</span>;
  return <Check size={18} />;
}

function RankCard({ product, features }) {
  const href = checkoutHrefForItem(product);

  return (
    <article className={`rank-card rank-${product.name.toLowerCase()}`}>
      <div className="rank-image">
        <img src={product.image} alt={product.name} />
      </div>
      <div className="rank-head">
        <h3>{product.name}</h3>
        <PriceBlock price={product.minPrice} compact />
      </div>
      <ul>
        {featureSlugs.map((slug) => {
          const feature = features.find((entry) => entry.slug === slug);
          return (
            <li key={`${product.slug}-${slug}`}>
              <span>{feature?.name || slug}</span>
              <FeatureValue product={product} slug={slug} />
            </li>
          );
        })}
      </ul>
      <Link className="button button-secondary full" href={href}>
        Buy now
      </Link>
    </article>
  );
}

function Toast({ item, onClose }) {
  if (!item) return null;
  return (
    <SiteToastCard
      className="cart-toast"
      variant="success"
      title="Added to cart"
      subtitle={item.name}
      icon={ShoppingCart}
      durationMs={2400}
      onClose={onClose}
    />
  );
}

function ShopContent() {
  const servers = siteData.sklep.servers;
  const [activeIndex, setActiveIndex] = useState(0);
  const [toast, setToast] = useState(null);
  const activeServer = servers[activeIndex] || servers[0];
  const services = activeServer.products.filter((product) => product.range);
  const ranks = activeServer.products.filter((product) => !product.range && product.features?.length);
  const orderedRanks = [...ranks].sort((a, b) => (b.minPrice || 0) - (a.minPrice || 0));

  function buy(item) {
    setToast(item);
  }

  return (
    <>
      <ShopHeader activeServer={activeServer} servers={servers} setActiveIndex={setActiveIndex} />
      <main id="products" className="shop-main">
        <div className="container">
          {activeServer.packages?.length ? (
            <section className="shop-section fade-up" id={activeServer.slug}>
              <div className="package-grid">
                {activeServer.packages.map((item) => (
                  <PackageCard item={item} key={item.slug} />
                ))}
              </div>
            </section>
          ) : null}

          {services.length ? (
            <section className="shop-section fade-up">
              <h2>Extra services</h2>
              <div className="service-grid">
                {services.map((item) => (
                  <ProductCard item={item} key={item.slug} />
                ))}
              </div>
            </section>
          ) : null}

          {orderedRanks.length ? (
            <section className="shop-section ranks-section fade-up">
              <div className="section-title">
                <h2>Choose the right package</h2>
                <p>Compare features before checkout.</p>
              </div>
              <div className="features-legend">
                {siteData.sklep.features.map((feature) => (
                  <div key={feature.slug}>
                    <Star size={18} />
                    <strong>{feature.name}</strong>
                    <span>{feature.description}</span>
                  </div>
                ))}
              </div>
              <div className="rank-grid">
                {orderedRanks.map((product) => (
                  <RankCard product={product} features={siteData.sklep.features} key={product.slug} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <PurchasesSection />
      <Toast item={toast} onClose={() => setToast(null)} />
    </>
  );
}

function LoginContent() {
  const { user, ready } = useAuthUser();
  const isClient = useIsClient();

  async function handleDiscordLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: {
        redirectTo: `${window.location.origin}/login`,
      },
    });
    if (error) console.error("Error logging in with Discord:", error);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  const accountName =
    user?.user_metadata?.preferred_username ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email ||
    "Discord User";

  const accountAvatar = user?.user_metadata?.avatar_url || null;
  const guestFaqItems = LOGIN_GUEST_FAQ_ITEMS;
  const loggedInFaqItems = LOGIN_LOGGED_IN_FAQ_ITEMS;

  const showLoading = !isClient || (!ready && !user);

  if (showLoading) {
    return (
      <section className="section login-section fade-up">
        <div className="container">
          <div className="login-card">
            <div className="login-card-head">
              <h2>Checking login</h2>
              <p>We are checking your Discord session and account details.</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="section login-section fade-up">
        <div className="container">
          {user ? (
            <div className="login-success-layout">
              <Faq items={loggedInFaqItems} />
              <div className="login-layout-separator" aria-hidden="true" />
              <div className="login-card">
                <div className="login-card-head">
                  <h2>Successfully logged in</h2>
                  <p>Your Discord account is connected and ready to use.</p>
                </div>

                <div className="login-message">Your account has been linked successfully!</div>

                <div className="login-account">
                  {accountAvatar ? (
                    <img className="login-account-avatar" src={accountAvatar} alt={accountName} />
                  ) : (
                    <div className="login-account-avatar login-account-avatar-placeholder">
                      <DiscordIcon size={24} />
                    </div>
                  )}
                  <div className="login-account-copy">
                    <strong>{accountName}</strong>
                  </div>
                </div>

                <div className="login-account-grid login-account-grid--single">
                  <div className="login-account-item">
                    <small>ACCOUNT ID</small>
                    <strong className="login-account-id">{user.id}</strong>
                  </div>
                </div>

                <div className="login-actions">
                  <Link className="button button-secondary" href="/loader">
                    Loader
                    <ArrowRight size={16} strokeWidth={2.4} />
                  </Link>
                  <button className="button button-secondary button-logout" type="button" onClick={handleLogout}>
                    Logout
                    <LogOut size={16} strokeWidth={2.4} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="login-success-layout">
              <Faq items={guestFaqItems} />
              <div className="login-layout-separator" aria-hidden="true" />
              <div className="login-card">
                <div className="login-card-head">
                  <h2>Login using Discord</h2>
                  <p>Click the button below to login.</p>
                </div>

                <div className="login-card-spacer" />

                <button className="button login-discord-button full" type="button" onClick={handleDiscordLogin}>
                  <DiscordIcon size={15} />
                  Login With Discord
                </button>

                <div className="login-support">
                  <span>or</span>
                  <a className="button button-logout full" href={DISCORD_INVITE_URL}>
                    Contact support
                    <ArrowRight size={16} strokeWidth={2.4} />
                  </a>
                  <p>If you need help from our support team or have any questions.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function HomePage({ reviewCount = 0, averageRating = null }) {
  const [selectedGame, setSelectedGame] = useState(null);

  return (
    <PageChrome active="home">
      <HomeHero />
      <HeroStats reviewCount={reviewCount} averageRating={averageRating} />
      <ModesSection selectedGame={selectedGame} setSelectedGame={setSelectedGame} />
      {selectedGame ? null : <BestSellersSection />}
      {selectedGame ? null : <WhyChooseUsSection />}
      <PurchasesSection />
    </PageChrome>
  );
}

export function ReviewsPage({ reviews: initialReviews = [] }) {
  const [totalVouches, setTotalVouches] = useState(initialReviews.length);
  const [averageRating, setAverageRating] = useState(computeAverageRating(initialReviews));

  const handleReviewsMetaChange = useCallback(({ totalVouches: nextTotal, averageRating: nextAverage }) => {
    setTotalVouches(nextTotal);
    setAverageRating(nextAverage);
  }, []);

  const reviewsTitle =
    totalVouches > 0 && averageRating ? (
      <>
        Our Rating: <span className="reviews-vouch-highlight">{averageRating}</span> based on {" "}
        <span className="reviews-vouch-highlight">{totalVouches}</span> customer reviews.
      </>
    ) : (
      "Our Rating based on customer reviews."
    );

  return (
    <PageChrome active="reviews">
      <SimpleHeader title={reviewsTitle} linkText="See reviews" />
      <ReviewsContent reviews={initialReviews} onReviewsMetaChange={handleReviewsMetaChange} />
    </PageChrome>
  );
}

export function RulesPage() {
  return (
    <PageChrome active="terms">
      <SimpleHeader title="Terms & Conditions" linkText="read" />
      <RulesContent />
    </PageChrome>
  );
}

function useLoaderBrand(slug) {
  const [brand, setBrand] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!slug) {
      setBrand(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/loader-brand?slug=${encodeURIComponent(slug)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json().catch(() => null);
        return { ok: response.ok, status: response.status, result };
      })
      .then(({ ok, status, result }) => {
        if (cancelled) return;
        if (status === 403 && result?.blocked) {
          setBrand({ blocked: true });
          return;
        }
        if (ok && result?.brand) {
          setBrand({
            color: result.brand.color || "#9783d1",
            brandName: result.brand.brand_name || "",
            logo: result.brand.logo || "",
            discordLink: result.brand.discord_link || "",
            autoLogoSize: result.brand.auto_logo_size !== undefined ? Boolean(result.brand.auto_logo_size) : true,
            removeLoaderFaq: Boolean(result.brand.remove_loader_faq),
            removeGuides: Boolean(result.brand.remove_guides),
            productSlugs: Array.isArray(result.brand.product_slugs) ? result.brand.product_slugs : [],
            slug: result.brand.slug || "",
          });
        } else {
          setBrand(null);
        }
      })
      .catch(() => {
        if (!cancelled) setBrand(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    const root = document.documentElement;
    if (brand && !brand.blocked) {
      const vars = buildBrandColorVars(brand.color);
      if (vars) {
        Object.entries(vars).forEach(([key, value]) => {
          root.style.setProperty(key, value);
        });
      }
    }
    return () => {
      const vars = buildBrandColorVars("#9783d1");
      if (vars) {
        Object.keys(vars).forEach((key) => {
          root.style.removeProperty(key);
        });
      }
    };
  }, [brand]);

  useEffect(() => {
    if (!brand || brand.blocked) return undefined;

    const previousTitle = document.title;
    document.title = "Remote Loader";

    const logo = String(brand.logo || "").trim();
    const iconLinks = Array.from(
      document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'),
    );
    const previousIcons = iconLinks.map((link) => ({
      el: link,
      href: link.getAttribute("href"),
      type: link.getAttribute("type"),
    }));

    let createdIcon = null;
    if (logo) {
      if (iconLinks.length) {
        iconLinks.forEach((link) => {
          link.setAttribute("href", logo);
          if (logo.startsWith("data:image/")) {
            const mime = logo.slice(5, logo.indexOf(";")) || "image/png";
            link.setAttribute("type", mime);
          } else {
            link.removeAttribute("type");
          }
        });
      } else {
        createdIcon = document.createElement("link");
        createdIcon.setAttribute("rel", "icon");
        createdIcon.setAttribute("href", logo);
        if (logo.startsWith("data:image/")) {
          const mime = logo.slice(5, logo.indexOf(";")) || "image/png";
          createdIcon.setAttribute("type", mime);
        }
        document.head.appendChild(createdIcon);
      }
    }

    return () => {
      document.title = previousTitle;
      previousIcons.forEach(({ el, href, type }) => {
        if (href == null) el.removeAttribute("href");
        else el.setAttribute("href", href);
        if (type == null) el.removeAttribute("type");
        else el.setAttribute("type", type);
      });
      if (createdIcon?.parentNode) createdIcon.parentNode.removeChild(createdIcon);
    };
  }, [brand]);

  return { brand, loading };
}

function BrandedToolbar({ brand, backHref = "", onBack, preview = false, portalRef = null }) {
  const { user } = useAuthUser();
  const isClient = useIsClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleDiscordLogin = async () => {
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}${window.location.pathname}${window.location.search}`
        : undefined;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: redirectTo ? { redirectTo } : undefined,
    });
    if (error) console.error("Error logging in with Discord:", error);
  };

  const getDiscordAvatar = () => {
    if (!user) return null;
    return user.user_metadata?.avatar_url || null;
  };

  const getDiscordUsername = () => {
    if (!user) return null;
    return user.user_metadata?.full_name || user.user_metadata?.name || user.email;
  };

  return (
    <div className="branded-toolbar">
      <div className="container">
        <div className="branded-toolbar-row">
          {onBack ? (
            <button
              type="button"
              className="branded-toolbar-back"
              onClick={onBack}
              title="Back to Remote Loader"
              aria-label="Back to Remote Loader"
            >
              <ArrowLeft size={18} strokeWidth={2.2} />
            </button>
          ) : backHref ? (
            <Link className="branded-toolbar-back" href={backHref} title="Back to Remote Loader" aria-label="Back to Remote Loader">
              <ArrowLeft size={18} strokeWidth={2.2} />
            </Link>
          ) : null}
          {!isClient || preview ? (
            <button
              type="button"
              className="branded-toolbar-btn"
              onClick={preview ? undefined : handleDiscordLogin}
              disabled={preview}
              title={preview ? "Login is disabled in preview" : "Login with Discord"}
              aria-disabled={preview || undefined}
            >
              <DiscordIcon size={13} />
              <span>Login</span>
            </button>
          ) : user ? (
            <div className="branded-toolbar-user">
              {getDiscordAvatar() ? (
                <img src={getDiscordAvatar()} alt="User Avatar" className="branded-toolbar-avatar" />
              ) : (
                <div className="branded-toolbar-avatar branded-toolbar-avatar-placeholder" />
              )}
              <span className="branded-toolbar-username">{getDiscordUsername()}</span>
              <button
                type="button"
                className="branded-toolbar-logout"
                onClick={handleLogout}
                title="Logout"
                aria-label="Logout"
              >
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="branded-toolbar-btn"
              onClick={handleDiscordLogin}
              title="Login with Discord"
            >
              <DiscordIcon size={13} />
              <span>Login</span>
            </button>
          )}
          <SiteResponseMonitor preview={preview} portalRef={portalRef} />
          <a
            className="branded-toolbar-link"
            href={brand?.discordLink || DISCORD_INVITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Contact support on Discord"
          >
            <Headphones size={13} />
            <span>Support</span>
          </a>
        </div>
      </div>
    </div>
  );
}

function LoaderSplash({ brand, ready }) {
  const [hidden, setHidden] = useState(false);
  const hidingRef = useRef(false);

  useEffect(() => {
    if (!ready || hidingRef.current) return;
    hidingRef.current = true;
    const timer = window.setTimeout(() => setHidden(true), 420);
    return () => window.clearTimeout(timer);
  }, [ready]);

  // Never leave a full-screen blocker if ready stalls (mobile/network).
  useEffect(() => {
    if (hidden) return undefined;
    const failsafe = window.setTimeout(() => setHidden(true), 4500);
    return () => window.clearTimeout(failsafe);
  }, [hidden]);

  if (hidden) return null;

  return (
    <div className={`loader-splash${ready ? " loader-splash--leaving" : ""}`} aria-hidden="true">
      <div className="loader-splash-inner">
        {brand?.logo ? (
          <div className={`loader-splash-logo${brand.autoLogoSize === false ? " loader-splash-logo--fixed" : ""}`}>
            <img src={brand.logo} alt="" />
          </div>
        ) : (
          <div className="loader-splash-spinner" aria-hidden="true" />
        )}
        {brand?.brandName ? (
          <strong className="loader-splash-name">{brand.brandName}</strong>
        ) : null}
        <span className="loader-splash-loading">Loading</span>
      </div>
    </div>
  );
}

export function LoaderPreview({ brand }) {
  const [selectedSlug, setSelectedSlug] = useState(null);
  const portalRef = useRef(null);
  const brandColor = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(brand?.color || ""))
    ? brand.color
    : "#9783d1";
  const brandVars = { ...(buildBrandColorVars(brandColor) || {}), "--site-announce-height": "0px" };
  const previewBrandSlug = brand?.slug || "preview";
  const brandName = brand?.brandName || "";
  const brandLogo = brand?.logo || "";
  const autoLogo = brand?.autoLogoSize !== false;
  const productSlugs = Array.isArray(brand?.productSlugs) ? brand.productSlugs : null;
  const removeLoaderFaq = Boolean(brand?.removeLoaderFaq);
  const removeGuides = Boolean(brand?.removeGuides);

  return (
    <div className="loader-preview-root" style={brandVars} ref={portalRef}>
      <div className="branded-grid-bg branded-grid-bg--preview" aria-hidden="true" />
      <SimpleHeader
        title={selectedSlug ? `${getLoaderProduct(selectedSlug)?.name || "Product"} Loader` : "Remote Loader"}
        subtitle={selectedSlug ? "Dedicated product loader page with remote setup and launch flow." : "Choose product, redeem the license and start dominating lobbies!"}
        linkText={selectedSlug ? "Launch" : "LAUNCH PRODUCT"}
        brandLogo={brandLogo}
        brandAutoLogo={autoLogo}
        brandLogoPlaceholder={!brandLogo}
      />
      <BrandedToolbar
        brand={{ discordLink: brand?.discordLink || "" }}
        onBack={selectedSlug ? () => setSelectedSlug(null) : undefined}
        preview
        portalRef={portalRef}
      />
      <div className="loader-preview-view">
        {selectedSlug ? (
          <LoaderDetailContent
            slug={selectedSlug}
            brandSlug={previewBrandSlug}
            brandName={brandName}
            removeLoaderFaq={removeLoaderFaq}
            removeGuides={removeGuides}
            onReady={() => {}}
            preview
          />
        ) : (
          <LoaderContent
            brandSlug={previewBrandSlug}
            brandName={brandName}
            brandProductSlugs={productSlugs}
            onNavigate={(slug) => setSelectedSlug(slug)}
            onReady={() => {}}
          />
        )}
      </div>
    </div>
  );
}

function LoaderBlockedPage() {
  useEffect(() => {
    document.title = "Remote Loader";
  }, []);

  return (
    <div className="loader-blocked-page">
      <div className="loader-blocked-card">
        <Ban size={28} strokeWidth={2.2} />
        <h1>Loader unavailable</h1>
        <p>This custom loader page has been blocked.</p>
      </div>
    </div>
  );
}

// Inside the /loader hub the cards sit in fixed columns: always open, no collapse toggle.
const LoaderHubContext = createContext(false);
const noopToggle = () => {};

// Collapse state of one of the loader cards, remembered per visitor in the browser.
function useCollapsedCard(storageKey, defaultCollapsed = false) {
  const inHub = useContext(LoaderHubContext);
  const [stored, toggleStored, setStored] = useStoredCollapse(storageKey, defaultCollapsed);
  return inHub ? [false, noopToggle, noopToggle] : [stored, toggleStored, setStored];
}

function useStoredCollapse(storageKey, defaultCollapsed) {
  // Read the saved state up front, so a card that was closed does not animate shut on page load.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved === null ? defaultCollapsed : saved === "1";
    } catch {
      return defaultCollapsed;
    }
  });

  const toggle = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(storageKey, next ? "1" : "0");
      } catch {
        // Storage can be blocked; the toggle still works for this visit.
      }
      return next;
    });
  }, [storageKey]);

  return [collapsed, toggle, setCollapsed];
}

// Animates the card body open and closed by measuring its real height (px), then easing it to or from 0.
function CollapsibleBody({ collapsed, children }) {
  const wrapRef = useRef(null);
  const contentRef = useRef(null);
  const [height, setHeight] = useState(collapsed ? 0 : undefined); // undefined = auto
  const firstRun = useRef(true);

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return undefined;
    if (firstRun.current) {
      firstRun.current = false;
      setHeight(collapsed ? 0 : undefined);
      return undefined;
    }

    const full = content.scrollHeight;
    if (collapsed) {
      setHeight(full);
      const frame = requestAnimationFrame(() => setHeight(0));
      return () => cancelAnimationFrame(frame);
    }
    setHeight(0);
    // Force the browser to apply the 0px start before the target height, so the open transition always runs.
    const frame = requestAnimationFrame(() => {
      wrapRef.current?.getBoundingClientRect();
      setHeight(full);
    });
    // Once open, let the height follow the content again, so expanding a thread is not clipped.
    const settle = setTimeout(() => setHeight(undefined), 480);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [collapsed]);

  function handleTransitionEnd(event) {
    // Once an open animation finishes, let the height follow the content again.
    if (!collapsed && event.target === wrapRef.current && event.propertyName === "height") {
      setHeight(undefined);
    }
  }

  return (
    <div
      ref={wrapRef}
      className="loader-collapsible"
      style={height === undefined ? undefined : { height, overflow: "hidden" }}
      onTransitionEnd={handleTransitionEnd}
    >
      <div ref={contentRef} className="loader-collapsible-inner">
        {children}
      </div>
    </div>
  );
}

// Title bar that opens and closes its card. The chevron sits on the left.
function CardTitleToggle({ collapsed, onToggle, children }) {
  const inHub = useContext(LoaderHubContext);
  if (inHub) {
    // Same header as the hub's top cards: icon tile, title, optional chip on the right.
    const [icon, title, ...rest] = Children.toArray(children);
    return (
      <div className="lx-card-head">
        <div className="lx-card-icon">{icon}</div>
        <span className="lx-card-title">
          <strong>{title}</strong>
        </span>
        {rest}
      </div>
    );
  }
  return (
    <div
      className="loader-recent-changes-title loader-card-title-toggle"
      role="button"
      tabIndex={0}
      aria-expanded={!collapsed}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onToggle();
        }
      }}
    >
      {children}
      <ChevronDown size={12} strokeWidth={2.4} aria-hidden="true" className="loader-card-chevron" />
    </div>
  );
}

// Same icons as the /guide product list. KBM Aim Assist uses the Xbox icon.
const RECENT_CHANGES_PRODUCT_ICONS = {
  "fortnite-private": { image: "/images/guide-icons/fortnite.png" },
  "call-of-duty": { image: "/images/guide-icons/call-of-duty.png" },
  "apex-legends": { image: "/images/guide-icons/apex-legends.png" },
  "rob-run": { image: "/images/guide-icons/rob-run.png" },
  "kbm-aim-assist": { image: "/images/guide-icons/xbox.png" },
  "permanent-spoofer": { image: "/images/guide-icons/motherboard.png" },
  "temporary-spoofer": { image: "/images/guide-icons/motherboard.png" },
};

// Admin panel session token (same storage key the panel uses). Empty when nobody is logged in to the panel.
function getStoredAdminToken() {
  try {
    return JSON.parse(localStorage.getItem("admin_auth_state_v2") || "{}")?.accessToken || "";
  } catch {
    return "";
  }
}

function formatRecentChangeDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB");
}

// e.g. "14:35 (28/11/2026)"
function formatRecentChangeDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${time} (${date.toLocaleDateString("en-GB")})`;
}

// Green = Updated / Active, yellow = Maintenance / Updating / Paused, grey = anything else.
function RecentChangeStatusDot({ status }) {
  const normalized = String(status || "").trim().toLowerCase();
  let tone = "neutral";
  if (normalized === "updated" || normalized === "active") tone = "ok";
  else if (normalized === "maintenance" || normalized === "updating" || normalized === "paused") tone = "warn";
  return <span className={`loader-recent-changes-status-dot loader-recent-changes-status-dot--${tone}`} aria-hidden="true" />;
}

const RECENT_CHANGES_PAGE = 10;

// Undetected = green, Maintenance / Updating = amber, Detected = red, anything else = grey.
function productStatusTone(status) {
  const value = String(status || "").trim().toLowerCase();
  if (value === "undetected" || value === "updated" || value === "active") return "ok";
  if (value === "maintenance" || value === "updating" || value === "paused") return "warn";
  if (value === "detected") return "bad";
  return "neutral";
}

// Accent of a NEWS card (same rules as the desktop loader's NEWS tab): Update = green,
// Down = amber, Status = colour of the new status, anything else = brand accent.
function recentChangeTone(row) {
  const action = String(row?.action || "").trim();
  if (action === "Update") return "ok";
  if (action === "Down") return "warn";
  if (action === "Status") {
    const status = String(row?.status || "").trim().toLowerCase();
    if (status === "updated" || status === "active") return "ok";
    if (status === "maintenance" || status === "updating" || status === "paused") return "warn";
    return "neutral";
  }
  return "accent";
}

// Version cell: "from → to" with a drawn arrow instead of the text glyph.
function RecentChangeVersionLabel({ text }) {
  const parts = String(text || "").split(" → ");
  if (parts.length !== 2) return text;
  return (
    <span className="loader-recent-changes-version-label">
      <span>{parts[0]}</span>
      <svg className="loader-recent-changes-version-arrow" width="9" height="8" viewBox="0 0 9 8" aria-hidden="true">
        <path d="M0.6 4h7.6M5.6 1.2l2.8 2.8-2.8 2.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{parts[1]}</span>
    </span>
  );
}

function RecentChangeStatusPair({ from, to }) {
  return (
    <span className="loader-recent-changes-status">
      <span className="loader-recent-changes-status-item">
        {from ? <RecentChangeStatusDot status={from} /> : null}
        {from || "—"}
      </span>
      <svg className="loader-recent-changes-status-arrow" width="9" height="8" viewBox="0 0 9 8" aria-hidden="true">
        <path d="M0.6 4h7.6M5.6 1.2l2.8 2.8-2.8 2.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="loader-recent-changes-status-item">
        <RecentChangeStatusDot status={to} />
        {to}
      </span>
    </span>
  );
}

// The desktop loader registers phantom-loader:// for the current Windows user on every start (and runs as a
// single instance, so a running loader just comes to the front). The browser gives no result for custom
// schemes: the page losing focus (the OS / browser hand-off) counts as opened, nothing within the timeout
// means the loader is not installed yet.
const DESKTOP_LOADER_URL = "phantom-loader://open";
const DESKTOP_LOADER_TIMEOUT_MS = 1800;

function openDesktopLoader() {
  return new Promise((resolve) => {
    let settled = false;
    let timerId = 0;
    const finish = (opened) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibility);
      resolve(opened);
    };
    const onBlur = () => finish(true);
    const onVisibility = () => {
      if (document.hidden) finish(true);
    };
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibility);
    timerId = window.setTimeout(() => finish(false), DESKTOP_LOADER_TIMEOUT_MS);
    window.location.href = DESKTOP_LOADER_URL;
  });
}

function waitMs(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

// The desktop loader listens on one of these (127.0.0.1 only) and answers only this site's origin.
const DESKTOP_LOADER_PORTS = [38492, 38493, 38494];

async function fetchWithTimeout(url, options = {}, timeoutMs = 1500) {
  const controller = new AbortController();
  const timerId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, cache: "no-store" });
  } finally {
    window.clearTimeout(timerId);
  }
}

/** { base, state, challenge, name } of the running loader, or null when none answers. */
async function findDesktopLoader() {
  for (const port of DESKTOP_LOADER_PORTS) {
    const base = `http://127.0.0.1:${port}`;
    try {
      const response = await fetchWithTimeout(`${base}/handoff/challenge`, {}, 1200);
      if (!response.ok) continue;
      const data = await response.json();
      if (data?.state) return { base, ...data };
    } catch {
      // not this port
    }
  }
  return null;
}

/**
 * "Launch": signs the desktop loader in as the site's user. Starts the loader (phantom-loader://) when it is not
 * running, then: PKCE challenge from the loader -> sealed code from our server -> code to the loader.
 */
async function launchDesktopLoader() {
  let loader = await findDesktopLoader();
  if (!loader) {
    const opened = await openDesktopLoader();
    if (opened) {
      for (let attempt = 0; attempt < 12 && !loader; attempt += 1) {
        await waitMs(750);
        loader = await findDesktopLoader();
      }
    }
  }
  if (!loader) {
    return {
      ok: false,
      title: "Loader not Detected!",
      copy: "Open the loader executable once first.",
      note: "After that, this button opens it and signs you in.",
    };
  }
  if (loader.state === "logged_in") {
    void openDesktopLoader(); // bring it to the front
    return { ok: true, title: "Loader opened", copy: `Already signed in${loader.name ? ` as ${loader.name}` : ""}.` };
  }
  if (loader.state !== "logged_out" || !loader.challenge) {
    return { ok: false, title: "Loader is busy", copy: "Wait a moment and click Launch again." };
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = String(sessionData?.session?.access_token || "");
  if (!accessToken) {
    return { ok: false, title: "Not signed in", copy: "Log in on the site first." };
  }

  const handoff = await fetch("/api/loader-login/handoff", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ challenge: loader.challenge }),
    cache: "no-store",
  });
  const handoffData = await handoff.json().catch(() => ({}));
  if (!handoff.ok || !handoffData?.code) {
    return { ok: false, title: "Launch failed", copy: handoffData?.error || "Try again." };
  }

  try {
    const response = await fetchWithTimeout(
      `${loader.base}/handoff/code`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: handoffData.code }) },
      20000,
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.ok) {
      return { ok: false, title: "Launch failed", copy: data?.error || "Click Launch again." };
    }
    return { ok: true, title: "Success!", copy: `Loader signed in${data.name ? ` as ${data.name}` : ""}.` };
  } catch {
    return { ok: false, title: "Launch failed", copy: "The loader did not answer. Click Launch again." };
  }
}

// Launch button that opens the desktop loader (phantom-loader://) and signs it in with this Discord account.
function LoaderLaunchButton({ className = "" }) {
  const [launchAnim, setLaunchAnim] = useState("idle");
  const [launchToast, setLaunchToast] = useState(null);

  async function handleLaunch() {
    if (launchAnim !== "idle") return;
    setLaunchAnim("launching");
    const launch = launchDesktopLoader().catch(() => ({ ok: false, title: "Launch failed", copy: "Try again." }));
    await waitMs(800); // take-off animation
    setLaunchAnim("busy");
    const result = await launch;
    setLaunchToast(result);
    if (!result.ok) {
      setLaunchAnim("idle");
      return;
    }
    setLaunchAnim("launched");
    window.setTimeout(() => setLaunchAnim("idle"), 1800);
  }

  return (
    <>
      <button
        type="button"
        className={`button loader-launch-button loader-launch-button--animated is-${launchAnim} ${className}`.trim()}
        onClick={() => void handleLaunch()}
        disabled={launchAnim !== "idle"}
        title="Open the Phantom desktop loader and sign it in with this Discord account"
      >
        <span className="loader-launch-state loader-launch-state--default" aria-hidden={launchAnim === "launched" || launchAnim === "busy"}>
          <span className="loader-launch-icon">
            <Rocket size={18} strokeWidth={2.2} />
          </span>
          <AnimatedLaunchLetters text="Launch" />
        </span>
        <span className="loader-launch-state loader-launch-state--busy" aria-hidden={launchAnim !== "busy"}>
          <Loader2 size={18} className="loader-launch-spinner" />
          <AnimatedLaunchLetters text="Launching..." />
        </span>
        <span className="loader-launch-state loader-launch-state--sent" aria-hidden={launchAnim !== "launched"}>
          <span className="loader-launch-icon loader-launch-icon--check">
            <Check size={18} strokeWidth={2.6} />
          </span>
          <AnimatedLaunchLetters text="Launched" />
        </span>
      </button>
      <LoaderLaunchToast item={launchToast} onClose={() => setLaunchToast(null)} />
    </>
  );
}

function formatLoaderBinarySize(bytes) {
  const n = Number(bytes || 0);
  if (!n) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = n;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function formatLoaderRelativeTime(value) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return "—";
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-GB");
}

async function getSiteAccessToken() {
  try {
    const { data } = await supabase.auth.getSession();
    return String(data?.session?.access_token || "").trim();
  } catch {
    return "";
  }
}

// Right side of a license row: "Not Activated", "Lifetime" or the time left with seconds
// ("29d 4h 12m 05s", "5h 12m 05s", "12m 05s"). `now` comes from a 1-second ticker, so it counts down live.
function formatLicenseExpiry(license, now = Date.now()) {
  if (!license.activated) return "Not Activated";
  if (!license.expires_at) return "Lifetime";
  const expires = new Date(license.expires_at).getTime();
  if (!Number.isFinite(expires)) return "—";
  const totalSeconds = Math.floor((expires - now) / 1000);
  if (totalSeconds <= 0) return "Expired";
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  if (days > 0) return `${days}d ${hours}h ${minutes}m ${seconds}s`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

// Tooltip with the exact expiry ("Expires 20.12.2026, 23:13").
function formatLicenseExpiryTitle(license) {
  if (!license.activated) return "Time starts at the first launch";
  if (!license.expires_at) return "Never expires";
  const expires = new Date(license.expires_at);
  if (Number.isNaN(expires.getTime())) return "";
  const date = expires
    .toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
    .replaceAll("/", ".");
  return `Expires ${date}`;
}

// A key checked while signed out, waiting for the Discord sign-in to come back to /loader.
const PENDING_LOADER_REDEEM_KEY = "phantom_loader_pending_redeem";
const PENDING_LOADER_REDEEM_TTL_MS = 30 * 60 * 1000;

function savePendingLoaderRedeem(licenseKey) {
  try {
    window.localStorage.setItem(PENDING_LOADER_REDEEM_KEY, JSON.stringify({ key: licenseKey, at: Date.now() }));
  } catch {
    // storage blocked: the user can redeem again after signing in
  }
}

function loadPendingLoaderRedeem() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(PENDING_LOADER_REDEEM_KEY) || "null");
    if (!saved?.key || Date.now() - Number(saved.at || 0) > PENDING_LOADER_REDEEM_TTL_MS) return "";
    return String(saved.key);
  } catch {
    return "";
  }
}

function clearPendingLoaderRedeem() {
  try {
    window.localStorage.removeItem(PENDING_LOADER_REDEEM_KEY);
  } catch {
    // ignore
  }
}

// Top panel of /loader: Discord account + Launch, the loader download behind a global license gate
// (any inactive key is linked to the Discord account and stays inactive).
function LoaderHubHero() {
  const { user, ready } = useAuthUser();
  const [info, setInfo] = useState(null); // { loader, hasAccess }
  const [licenseKey, setLicenseKey] = useState("");
  const [busy, setBusy] = useState(""); // "" | "redeem" | "download"
  const [notice, setNotice] = useState(null); // { type: "ok" | "error", text }
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState(() => new Set()); // license keys shown unblurred
  const [clockNow, setClockNow] = useState(() => Date.now()); // ticks every second for the license countdowns
  const [copiedKey, setCopiedKey] = useState("");

  function toggleRevealed(key) {
    setRevealedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  async function copyLicenseKey(key) {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((current) => (current === key ? "" : current)), 1400);
    } catch {
      // clipboard unavailable
    }
  }

  // Live countdown for "Active licenses": tick once a second, only while a license has an expiry date.
  const hasCountdown = (info?.licenses || []).some((license) => license.activated && license.expires_at);
  useEffect(() => {
    if (!hasCountdown) return undefined;
    setClockNow(Date.now());
    const timerId = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timerId);
  }, [hasCountdown]);

  const pendingHandled = useRef(false);

  const loadInfo = useCallback(async () => {
    const token = await getSiteAccessToken();
    try {
      const response = await fetch("/api/loader-access", {
        cache: "no-store",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = await response.json().catch(() => ({}));
      setInfo({
        loader: data?.loader || null,
        hasAccess: Boolean(data?.hasAccess),
        licenses: Array.isArray(data?.licenses) ? data.licenses : [],
        message: String(data?.message || ""),
      });
    } catch {
      setInfo({ loader: null, hasAccess: false, licenses: [], message: "" });
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    void loadInfo();
  }, [ready, user?.id, loadInfo]);

  async function callAccess(body) {
    const token = await getSiteAccessToken();
    if (!token) return { ok: false, error: "Sign in with Discord first." };
    const response = await fetch("/api/loader-access", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    return response.json().catch(() => ({ ok: false, error: "Something went wrong. Try again." }));
  }

  async function redeemOnAccount(key) {
    const result = await callAccess({ action: "redeem", licenseKey: key });
    if (!result?.ok) {
      setNotice({ type: "error", text: result?.error || "Could not redeem the license." });
      return false;
    }
    setNotice({ type: "ok", text: result.message || "License redeemed. You can download the loader now." });
    setInfo((current) => ({ ...(current || {}), hasAccess: true, message: "" }));
    void loadInfo(); // refresh the license list
    return true;
  }

  // Back from Discord after "Redeem": link the key that was checked before the sign-in.
  useEffect(() => {
    if (!ready || !user || pendingHandled.current) return;
    const pending = loadPendingLoaderRedeem();
    if (!pending) return;
    pendingHandled.current = true;
    clearPendingLoaderRedeem();
    setBusy("redeem");
    setNotice({ type: "ok", text: "Linking your license to your Discord account…" });
    redeemOnAccount(pending)
      .catch(() => setNotice({ type: "error", text: "Could not redeem the license. Try again." }))
      .finally(() => setBusy(""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user?.id]);

  async function handleSignIn() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/loader` },
    });
    if (error) {
      clearPendingLoaderRedeem();
      setNotice({ type: "error", text: "Could not start Discord sign-in." });
      setBusy("");
    }
  }

  async function handleRedeem(event) {
    event.preventDefault();
    const key = licenseKey.trim();
    if (busy || !key) return;
    setBusy("redeem");
    setNotice(null);
    try {
      if (user) {
        if (await redeemOnAccount(key)) setLicenseKey("");
        setBusy("");
        return;
      }

      // Signed out: check the key first (only Not Activated keys pass), then sign in with Discord.
      // The key is linked to the account when the page comes back from Discord.
      const response = await fetch("/api/loader-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check", licenseKey: key }),
      });
      const result = await response.json().catch(() => ({ ok: false, error: "Something went wrong. Try again." }));
      if (!result?.ok) {
        setNotice({ type: "error", text: result?.error || "Could not redeem the license." });
        setBusy("");
        return;
      }
      savePendingLoaderRedeem(key);
      setNotice({ type: "ok", text: "License found. Redirecting to Discord…" });
      await handleSignIn();
    } catch {
      setNotice({ type: "error", text: "Could not redeem the license. Try again." });
      setBusy("");
    }
  }

  async function handleDownload() {
    if (busy) return;
    setBusy("download");
    setNotice(null);
    try {
      const result = await callAccess({ action: "download" });
      if (!result?.ok || !result.url) {
        setNotice({ type: "error", text: result?.error || "Download failed." });
        return;
      }
      window.location.href = result.url;
    } catch {
      setNotice({ type: "error", text: "Download failed. Try again." });
    } finally {
      setBusy("");
    }
  }

  async function copySha() {
    if (!info?.loader?.sha256) return;
    try {
      await navigator.clipboard.writeText(info.loader.sha256);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // clipboard unavailable
    }
  }

  const loading = !ready || !info;
  const loader = info?.loader || null;
  const signedIn = Boolean(user);
  const hasAccess = Boolean(info?.hasAccess);

  const profile = user ? extractDiscordProfile(user) : null;
  const identity = user?.identities?.find((entry) => entry?.provider === "discord")?.identity_data || {};
  const handle = String(identity.name || identity.user_name || profile?.username || "").replace(/#0$/, "");
  const displayName = String(
    identity.custom_claims?.global_name || user?.user_metadata?.custom_claims?.global_name || identity.global_name || handle || "Discord user",
  );
  const avatarUrl = !avatarFailed ? profile?.avatarUrl || "" : "";


  return (
    <section className="lx-top" id="loader-download" aria-label="Phantom loader">
      {/* Left: get the loader */}
      <div className="lx-card">
        <div className="lx-card-head">
          <div className="lx-card-icon">
            <Download size={18} />
          </div>
          <span className="lx-card-title">
            <strong>Phantom Loader</strong>
            <small>Redeem, download and keep it up to date</small>
          </span>
          {loading ? (
            <span className="lx-chip lx-mono lx-ghost" aria-hidden="true">0x000</span>
          ) : loader?.version ? (
            <span className="lx-chip lx-mono">{loader.version}</span>
          ) : null}
        </div>

        <div className="lx-card-body">
          <div className="lx-meta">
            {[
              {
                label: "Version",
                icon: Cpu,
                value: loader?.version || "—",
                sub: loader ? "Latest build" : "",
                mono: true,
                ghostValue: "0x000",
                ghostSub: "Latest build",
              },
              {
                label: "Updated",
                icon: CalendarDays,
                value: loader?.uploaded_at ? formatRecentChangeDate(loader.uploaded_at).replaceAll("/", ".") : "—",
                sub: loader?.uploaded_at ? formatLoaderRelativeTime(loader.uploaded_at) : "",
                ghostValue: "00.00.0000",
                ghostSub: "1h ago",
              },
              {
                label: "Size",
                icon: HardDrive,
                value: loader ? formatLoaderBinarySize(loader.size_bytes) : "—",
                sub: loader ? "Windows .exe" : "",
                ghostValue: "00.0 MB",
                ghostSub: "Windows .exe",
              },
            ].map(({ label, icon: Icon, value, sub, mono, ghostValue, ghostSub }) => (
              <div className="lx-meta-item" key={label}>
                <span className="lx-meta-icon" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span className="lx-meta-text">
                  <span className="lx-meta-label">{label}</span>
                  {/* While loading, the same elements with sample text are shown as shimmer (lx-ghost),
                      so nothing moves when the real values arrive. */}
                  <strong className={`${mono ? "lx-mono" : ""}${loading ? " lx-ghost lx-ghost--fit" : ""}`}>
                    {loading ? ghostValue : value}
                  </strong>
                  {loading ? (
                    <small className="lx-ghost lx-ghost--fit">{ghostSub}</small>
                  ) : sub ? (
                    <small>{sub}</small>
                  ) : null}
                </span>
              </div>
            ))}
          </div>

          {loading ? (
            /* Same markup as the signed-out view, shown as shimmer (lx-ghost) */
            <>
              <div className="loader-subscription-empty lx-empty" aria-hidden="true">
                <div className="loader-subscription-empty-icon lx-ghost">
                  <svg width="20" height="20" viewBox="0 0 24 24" />
                </div>
                <div>
                  <h3>
                    <span className="lx-ghost">No active subscription</span>
                  </h3>
                  <p>
                    <span className="lx-ghost">Log in with Discord or redeem a license to get the loader.</span>
                  </p>
                </div>
              </div>
              <span className="button lx-btn lx-btn--primary lx-btn--block lx-ghost" aria-hidden="true">
                <DiscordIcon size={16} />
                Login with Discord
              </span>
              <div className="lx-redeem" aria-hidden="true">
                <span className="lx-input lx-ghost">
                  <KeyRound size={14} />
                </span>
                <span className="button lx-btn lx-btn--secondary lx-ghost">
                  <TicketPercent size={16} />
                  Redeem &amp; Login
                </span>
              </div>
              <p className="lx-note" aria-hidden="true">
                <span className="lx-ghost">Only Not Activated licenses can be redeemed. Time starts at the first launch.</span>
              </p>
            </>
          ) : hasAccess ? (
            <>
              {/* Active licenses of the account, like the desktop loader's Account page. */}
              <div className="lx-separator" role="separator" />
              <div className="lx-licenses">
                <span className="lx-label">Active licenses</span>
                <div className="lx-rows lx-license-list">
                  {(info?.licenses || []).map((license) => {
                    const icon = RECENT_CHANGES_PRODUCT_ICONS[license.slug];
                    const shown = revealedKeys.has(license.key);
                    return (
                      <div className="lx-row lx-row--static lx-license" key={`${license.slug}-${license.key}`}>
                        <span className="lx-row-icon lx-license-icon">
                          {icon?.image ? <img src={icon.image} alt="" aria-hidden="true" /> : <KeyRound size={15} />}
                        </span>
                        <span className="lx-row-text">
                          <strong title={license.product}>{license.product}</strong>
                          {/* Key with the timer right next to it */}
                          <span className="lx-license-line">
                            <small className={`lx-license-key lx-mono${shown ? "" : " is-hidden"}`} aria-label={shown ? license.key : "Hidden license key"}>
                              {license.key}
                            </small>
                            <span className="lx-license-expiry" title={formatLicenseExpiryTitle(license)}>
                              <Clock3 size={14} aria-hidden="true" />
                              {formatLicenseExpiry(license, clockNow)}
                            </span>
                          </span>
                        </span>
                        <button
                          type="button"
                          className="lx-icon-btn"
                          onClick={() => void copyLicenseKey(license.key)}
                          title="Copy license key"
                          aria-label="Copy license key"
                        >
                          {copiedKey === license.key ? <Check size={15} className="lx-ok-icon" /> : <Copy size={15} />}
                        </button>
                        <button
                          type="button"
                          className="lx-icon-btn"
                          onClick={() => toggleRevealed(license.key)}
                          title={shown ? "Hide license key" : "Show license key"}
                          aria-label={shown ? "Hide license key" : "Show license key"}
                        >
                          {shown ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                className="button lx-btn lx-btn--primary lx-btn--block"
                onClick={() => void handleDownload()}
                disabled={busy === "download" || !loader}
              >
                {busy === "download" ? <Loader2 size={16} className="loader-launch-spinner" /> : <CircleArrowDown size={16} />}
                {loader ? "Download Loader" : "Not available yet"}
              </button>
            </>
          ) : (
            <>
              <div className="loader-subscription-empty lx-empty">
                <div className="loader-subscription-empty-icon">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                    <line x1="19" x2="19" y1="8" y2="14"></line>
                    <line x1="22" x2="16" y1="11" y2="11"></line>
                  </svg>
                </div>
                <div>
                  <h3>No active subscription</h3>
                  <p>
                    {signedIn
                      ? "You don't have a subscription for the loader. Redeem a license first."
                      : "Log in with Discord or redeem a license to get the loader."}
                  </p>
                </div>
              </div>

              {!signedIn ? (
                <button
                  type="button"
                  className="button lx-btn lx-btn--primary lx-btn--block"
                  onClick={() => {
                    setBusy("signin");
                    void handleSignIn();
                  }}
                  disabled={Boolean(busy)}
                >
                  <DiscordIcon size={16} />
                  Login with Discord
                </button>
              ) : null}

              <form className="lx-redeem" onSubmit={(event) => void handleRedeem(event)}>
                <label className="lx-input">
                  <KeyRound size={14} aria-hidden="true" />
                  <input
                    type="text"
                    value={licenseKey}
                    onChange={(event) => setLicenseKey(event.target.value)}
                    placeholder="Enter your license key"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="License key"
                    disabled={Boolean(busy)}
                  />
                </label>
                <button
                  type="submit"
                  className={`button lx-btn ${signedIn ? "lx-btn--primary" : "lx-btn--secondary"}`}
                  disabled={Boolean(busy) || !licenseKey.trim()}
                >
                  {busy === "redeem" ? <Loader2 size={16} className="loader-launch-spinner" /> : <TicketPercent size={16} />}
                  {signedIn ? "Redeem" : "Redeem & Login"}
                </button>
              </form>
              <p className="lx-note">Only Not Activated licenses can be redeemed. Time starts at the first launch.</p>
            </>
          )}

          {notice ? (
            <div className={`lx-notice is-${notice.type}`} role="status">
              {notice.type === "error" ? <AlertTriangle size={14} /> : <Check size={14} />}
              <span>{notice.text}</span>
              <button
                type="button"
                className="lx-notice-close"
                onClick={() => setNotice(null)}
                aria-label="Dismiss"
              >
                <X size={14} />
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Right: launch + quick actions */}
      <div className="lx-card">
        <div className="lx-card-head">
          <div className="lx-card-icon">
            <Rocket size={18} />
          </div>
          <span className="lx-card-title">
            <strong>Launch</strong>
            <small>Start the loader signed in with Discord</small>
          </span>
          <span className={`lx-chip${hasAccess ? " is-ok" : ""}`}>{hasAccess ? "Unlocked" : "Locked"}</span>
        </div>

        <div className="lx-card-body">
          <div className="lx-row lx-row--static">
            <span className="lx-row-icon lx-row-avatar">
              {ready && user && avatarUrl ? (
                <img src={avatarUrl} alt="" referrerPolicy="no-referrer" onError={() => setAvatarFailed(true)} />
              ) : (
                <DiscordIcon size={16} />
              )}
            </span>
            <span className="lx-row-text">
              <strong title={ready && user ? displayName : ""}>{ready && user ? displayName : "Not signed in"}</strong>
              <small>
                {!ready || !user ? "Log in with Discord to launch" : hasAccess ? "Subscription active" : "No active subscription"}
              </small>
            </span>
          </div>

          <Link className="lx-announce" href={LOADER_INSTALLATION_GUIDE_HREF}>
            <Play size={15} aria-hidden="true" />
            <strong>How to launch loader</strong>
            <span className="lx-announce-cta">
              Watch the guide
              <ArrowRight size={14} aria-hidden="true" />
            </span>
          </Link>

          {/* Fills the card down to the Launch button, so the bars end level with the last license. */}
          <div className="lx-quick">
            <span className="lx-label">Quick actions</span>
            <a className="lx-quick-bar" href={DISCORD_INVITE_URL} target="_blank" rel="noreferrer">
              <Headphones size={15} aria-hidden="true" />
              <strong>Contact support</strong>
              <span className="lx-quick-end">
                Discord
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </a>
            <Link className="lx-quick-bar" href={LOADER_ERRORS_GUIDE_HREF}>
              <AlertTriangle size={15} aria-hidden="true" />
              <strong>Loader errors</strong>
              <span className="lx-quick-end">
                Find a fix
                <ArrowRight size={14} aria-hidden="true" />
              </span>
            </Link>
            <button
              type="button"
              className="lx-quick-bar"
              onClick={() => void copySha()}
              disabled={!loader?.sha256}
              title={loader?.sha256 || undefined}
            >
              <Hash size={15} aria-hidden="true" />
              <strong>Copy SHA-256</strong>
              <span className="lx-quick-end">
                {copied ? (
                  "Copied"
                ) : loader?.sha256 ? (
                  <span className="lx-mono">{`${loader.sha256.slice(0, 6)}…${loader.sha256.slice(-6)}`}</span>
                ) : (
                  "Not available"
                )}
                {copied ? <Check size={14} className="lx-ok-icon" aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              </span>
            </button>
          </div>

          {/* Launch works only with an active subscription (Active or redeemed license). */}
          <div className="lx-launch">
            {ready && user && hasAccess ? (
              <LoaderLaunchButton className="lx-btn lx-btn--primary lx-btn--block" />
            ) : (
              <button
                type="button"
                className="button lx-btn lx-btn--primary lx-btn--block"
                disabled
                title={ready && user ? "No active subscription. Redeem a license first." : "Log in with Discord to launch"}
              >
                <Rocket size={16} />
                Launch
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}


function LoaderRecentChanges() {
  const [rows, setRows] = useState(null);
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());
  const [canManage, setCanManage] = useState(false);
  const [deletingKey, setDeletingKey] = useState("");
  const [collapsed, toggleCollapsed] = useCollapsedCard("loader-card-collapsed:recent-changes");
  const [limit, setLimit] = useState(RECENT_CHANGES_PAGE);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  function toggleExpanded(key) {
    setExpandedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const loadRecentChanges = useCallback(() => {
    const token = getStoredAdminToken();
    return fetch(`/api/loader-recent-changes?limit=${limit}`, {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((response) => (response.ok ? response.json() : { rows: [], canManage: false }))
      .then((data) => {
        setRows(Array.isArray(data?.rows) ? data.rows : []);
        setHasMore(Boolean(data?.hasMore));
        setCanManage(Boolean(data?.canManage));
      })
      .catch(() => setRows((current) => current || []))
      .finally(() => setLoadingMore(false));
  }, [limit]);

  function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLimit((current) => current + RECENT_CHANGES_PAGE);
  }

  useEffect(() => {
    loadRecentChanges();
  }, [loadRecentChanges]);

  async function deleteRecentChangesItems({ applicationId, items, key, message }) {
    if (!window.confirm(message)) return;
    const token = getStoredAdminToken();
    if (!token) return;

    setDeletingKey(key);
    try {
      const response = await fetch("/api/admin/recent-changes", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ applicationId, items }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        window.alert(data.error || "Delete failed.");
        return;
      }
      await loadRecentChanges();
    } finally {
      setDeletingKey("");
    }
  }

  // Whole log: every record behind it.
  function deleteRecentChangesLog(row) {
    return deleteRecentChangesItems({
      applicationId: row.applicationId,
      items: row.items,
      key: row.key,
      message: "Delete this log permanently? Its changelog entries are removed from the loader page too.",
    });
  }

  // Single thread entry: only that record.
  function deleteRecentChangesEntry(row, child, childKey) {
    return deleteRecentChangesItems({
      applicationId: row.applicationId,
      items: [{ kind: child.type, id: child.id }],
      key: childKey,
      message: "Delete this entry permanently?",
    });
  }

  // Loading: the real header and NEWS cards with sample text shown as shimmer (lx-ghost),
  // so the cards stay exactly in place when the data arrives.
  if (!rows) {
    return (
      <div className="loader-recent-changes loader-recent-changes--loading" aria-busy="true" aria-label="Loading recent product changes">
        <div className="lx-card-head">
          <div className="lx-card-icon">
            <ListChecks size={14} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <span className="lx-card-title">
            <strong>Recent product changes</strong>
          </span>
          <span className="lx-chip lx-ghost" aria-hidden="true">10+ logs</span>
        </div>
        <div className="loader-news-list" aria-hidden="true">
          {["Call of Duty [MW4]", "Fortnite Private", "Apex Legends", "Rob Run"].map((name, index) => (
            <article className="loader-news-card is-ghost" key={`news-ghost-${index}`}>
              <div className="loader-news-main">
                <div className="loader-news-head">
                  <span className="loader-news-icon lx-ghost" />
                  <strong className="loader-news-name">
                    <span className="lx-ghost">{name}</span>
                  </strong>
                  <span className="loader-news-badge lx-ghost">Update</span>
                </div>
                <div className="loader-news-meta">
                  <span className="loader-news-meta-left">
                    <span className="lx-ghost">Updated · 26884249 → 27520794</span>
                  </span>
                  <span className="loader-news-date lx-ghost">22:08 (19/12/2026)</span>
                </div>
                <div className="loader-news-footer">
                  <span className="lx-ghost">Show details (3)</span>
                  <ChevronRight size={13} strokeWidth={2.4} className="loader-news-chevron" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`loader-recent-changes${collapsed ? " loader-card--collapsed" : ""}`}>
      <CardTitleToggle collapsed={collapsed} onToggle={toggleCollapsed}>
        <ListChecks size={14} strokeWidth={2.2} aria-hidden="true" />
        <span>Recent product changes</span>
        {rows.length ? <span className="lx-chip">{rows.length}{hasMore ? "+" : ""} logs</span> : null}
      </CardTitleToggle>
      <CollapsibleBody collapsed={collapsed}>
        <div className="loader-news-list">
          {rows.length === 0 ? (
            <div className="loader-news-empty">No data</div>
          ) : (
            rows.map((row) => {
              const children = Array.isArray(row.children) ? row.children : [];
              const hasChildren = children.length > 0;
              const isExpanded = hasChildren && expandedKeys.has(row.key);
              const icon = RECENT_CHANGES_PRODUCT_ICONS[row.productSlug];
              const description = hasChildren ? "" : row.changelogSummary || row.changelogTitle || "";
              return (
                <article
                  key={row.key}
                  className={`loader-news-card is-${recentChangeTone(row)}${isExpanded ? " is-open" : ""}`}
                >
                  <div
                    className={`loader-news-main${hasChildren ? " is-clickable" : ""}`}
                    role={hasChildren ? "button" : undefined}
                    tabIndex={hasChildren ? 0 : undefined}
                    aria-expanded={hasChildren ? isExpanded : undefined}
                    onClick={hasChildren ? () => toggleExpanded(row.key) : undefined}
                    onKeyDown={
                      hasChildren
                        ? (event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              toggleExpanded(row.key);
                            }
                          }
                        : undefined
                    }
                  >
                    <div className="loader-news-head">
                      {icon ? (
                        icon.Icon ? (
                          <icon.Icon size={20} strokeWidth={2.2} className="loader-news-icon" aria-hidden="true" />
                        ) : (
                          <img src={icon.image} alt="" aria-hidden="true" className="loader-news-icon" />
                        )
                      ) : null}
                      <strong className="loader-news-name" title={row.productName}>{row.productName}</strong>
                      {row.action ? <span className="loader-news-badge">{row.action}</span> : null}
                      {canManage ? (
                        <button
                          type="button"
                          className="loader-recent-changes-delete"
                          aria-label="Delete log"
                          title="Delete log permanently"
                          disabled={deletingKey === row.key}
                          onClick={(event) => {
                            event.stopPropagation();
                            void deleteRecentChangesLog(row);
                          }}
                        >
                          <Trash2 size={12} strokeWidth={2.2} />
                        </button>
                      ) : null}
                    </div>
                    <div className="loader-news-meta">
                      <span className="loader-news-meta-left">
                        {row.status ? (
                          <span className="loader-recent-changes-status-item">
                            <RecentChangeStatusDot status={row.status} />
                            {row.status}
                          </span>
                        ) : (
                          "—"
                        )}
                        <span className="loader-news-sep" aria-hidden="true">·</span>
                        <span className="loader-news-version">
                          <RecentChangeVersionLabel text={row.version || "—"} />
                        </span>
                      </span>
                      <span className="loader-news-date">{formatRecentChangeDateTime(row.sortAt)}</span>
                    </div>
                    {description ? (
                      <p className="loader-news-desc" title={description}>{description}</p>
                    ) : null}
                    {hasChildren ? (
                      <div className="loader-news-footer">
                        <span>
                          {isExpanded ? "Hide details" : "Show details"} ({children.length})
                        </span>
                        <ChevronRight size={13} strokeWidth={2.4} className="loader-news-chevron" aria-hidden="true" />
                      </div>
                    ) : null}
                  </div>

                  {isExpanded ? (
                    <ul className="loader-news-thread">
                      {children.map((child, childIndex) => {
                        const childKey = `${row.key}-child-${childIndex}`;
                        const label =
                          child.type === "status"
                            ? "Status"
                            : child.type === "version"
                              ? "Version"
                              : child.type === "licenses"
                                ? "Licenses"
                                : "Changelog";
                        const notes =
                          child.type === "changelog" || !child.type
                            ? String(child.summary || child.title || "")
                                .split(" · ")
                                .map((note) => note.trim())
                                .filter(Boolean)
                            : [];
                        return (
                          <li className="loader-news-entry" key={childKey}>
                            <div className="loader-news-entry-head">
                              <strong>{label}</strong>
                              {child.releasedAt ? (
                                <span className="loader-news-date">{formatRecentChangeDateTime(child.releasedAt)}</span>
                              ) : null}
                              {canManage && child.id ? (
                                <button
                                  type="button"
                                  className="loader-recent-changes-delete"
                                  aria-label="Delete entry"
                                  title="Delete entry permanently"
                                  disabled={deletingKey === childKey}
                                  onClick={() => void deleteRecentChangesEntry(row, child, childKey)}
                                >
                                  <Trash2 size={12} strokeWidth={2.2} />
                                </button>
                              ) : null}
                            </div>
                            <div className="loader-news-entry-body">
                              {child.type === "status" ? (
                                <RecentChangeStatusPair from={child.fromStatus} to={child.toStatus} />
                              ) : child.type === "version" ? (
                                <RecentChangeVersionLabel
                                  text={child.fromVersion ? `${child.fromVersion} → ${child.toVersion}` : child.toVersion}
                                />
                              ) : child.type === "licenses" ? (
                                child.text
                              ) : notes.length > 1 ? (
                                <ul className="loader-news-notes">
                                  {notes.map((note, noteIndex) => (
                                    <li key={`${childKey}-note-${noteIndex}`}>{note}</li>
                                  ))}
                                </ul>
                              ) : (
                                <>
                                  {child.title ? <span className="loader-news-entry-title">{child.title}</span> : null}
                                  {child.summary && child.summary !== child.title ? <span> — {child.summary}</span> : null}
                                </>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </article>
              );
            })
          )}
        </div>
        {rows.length > 0 ? (
          <button
            type="button"
            className="loader-news-more"
            onClick={loadMore}
            disabled={!hasMore || loadingMore}
          >
            {loadingMore ? "Loading…" : hasMore ? "Load more…" : "No more changes"}
          </button>
        ) : null}
      </CollapsibleBody>
    </div>
  );
}

// Daily status codes from /api/loader-current-status?history=1 (same as the desktop loader's status bars).
const STATUS_HISTORY_CODES = {
  u: { label: "Updated", tone: "ok" },
  m: { label: "Maintenance", tone: "warn" },
  d: { label: "Detected", tone: "bad" },
};

function statusHistoryDay(code) {
  return STATUS_HISTORY_CODES[code] || { label: "Other", tone: "neutral" };
}

// "19 Dec 2026" for the day `daysBack` before historyEnd (YYYY-MM-DD, the viewer's local day).
function statusHistoryDate(historyEnd, daysBack) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(historyEnd || ""));
  if (!match) return "";
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) - daysBack, 12));
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// "Down for 6h 21min"; nothing for no downtime or a whole day.
function statusDowntimeText(minutes) {
  const value = Number(minutes) || 0;
  if (value <= 0 || value >= 24 * 60) return "";
  const hours = Math.floor(value / 60);
  const rest = value % 60;
  return `Down for${hours ? ` ${hours}h` : ""}${rest ? ` ${rest}min` : ""}`;
}

function StatusHistoryBars({ row }) {
  const [hovered, setHovered] = useState(-1);
  const history = String(row.history || "");
  const days = history.length;
  if (days < 2) return null;

  const down = String(row.down || "").split(",").map((value) => Number(value) || 0);
  const hoveredDay = hovered >= 0 ? statusHistoryDay(history[hovered]) : null;
  const hoveredDown = hovered >= 0 ? statusDowntimeText(down[hovered]) : "";
  const tipLeft = hovered >= 0 ? Math.min(85, Math.max(15, ((hovered + 0.5) / days) * 100)) : 0;
  const uptime = Number(row.uptime);

  return (
    <div className="loader-status-history">
      <div className="loader-status-bars" onMouseLeave={() => setHovered(-1)}>
        {Array.from(history).map((code, index) => (
          <span
            key={`${row.productSlug}-day-${index}`}
            className={`loader-status-bar is-${statusHistoryDay(code).tone}${index === hovered ? " is-hovered" : ""}`}
            onMouseEnter={() => setHovered(index)}
            aria-label={`${statusHistoryDate(row.historyEnd, days - 1 - index)}: ${statusHistoryDay(code).label}`}
          />
        ))}
        {hoveredDay ? (
          <span className="loader-status-tip" style={{ left: `${tipLeft}%` }} role="tooltip">
            <span className="loader-status-tip-date">{statusHistoryDate(row.historyEnd, days - 1 - hovered)}</span>
            <span className={`loader-status-tip-state is-${hoveredDay.tone}`}>{hoveredDay.label}</span>
            {hoveredDown ? <span className="loader-status-tip-date">{hoveredDown}</span> : null}
          </span>
        ) : null}
      </div>
      <div className="loader-status-history-legend">
        <span>{days} days ago</span>
        {Number.isFinite(uptime) ? <span className="loader-status-uptime">{uptime}% uptime</span> : null}
        <span>Today</span>
      </div>
    </div>
  );
}

// Current status, version and 30-day status history of every loader product.
function LoaderCurrentStatus() {
  const [rows, setRows] = useState(null);
  const [collapsed, toggleCollapsed] = useCollapsedCard("loader-card-collapsed:current-status", true);

  useEffect(() => {
    let cancelled = false;
    const tz = -new Date().getTimezoneOffset(); // minutes east of UTC, so the bars follow the viewer's days
    fetch(`/api/loader-current-status?history=1&tz=${tz}`, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : { rows: [] }))
      .then((data) => {
        if (!cancelled) setRows(Array.isArray(data?.rows) ? data.rows : []);
      })
      .catch(() => {
        if (!cancelled) setRows([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Loading: the real header and status rows with sample text shown as shimmer (lx-ghost).
  if (!rows) {
    return (
      <div className="loader-recent-changes loader-current-status loader-recent-changes--loading" aria-busy="true" aria-label="Loading current status">
        <div className="lx-card-head">
          <div className="lx-card-icon">
            <ShieldCheck size={14} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <span className="lx-card-title">
            <strong>Current status</strong>
          </span>
          <span className="lx-chip lx-ghost" aria-hidden="true">0/6 online</span>
        </div>
        <ul className="loader-status-list" aria-hidden="true">
          {["Fortnite Private", "Call of Duty [MW4]", "Apex Legends", "RobRun", "Permanent Spoofer", "Temporary Spoofer"].map(
            (name, index) => (
              <li className="loader-status-item is-neutral" key={`current-ghost-${index}`}>
                <div className="loader-status-head">
                  <span className="loader-news-icon lx-ghost" />
                  <span className="loader-status-text">
                    <strong>
                      <span className="lx-ghost">{name}</span>
                    </strong>
                    <span className="loader-status-version">
                      <span className="lx-ghost">27520794</span>
                    </span>
                  </span>
                  <span className="loader-status-pill lx-ghost">Updated</span>
                </div>
                <div className="loader-status-history">
                  <div className="loader-status-bars lx-ghost" />
                  <div className="loader-status-history-legend">
                    <span className="lx-ghost">30 days ago</span>
                    <span className="loader-status-uptime lx-ghost">99.99% uptime</span>
                    <span className="lx-ghost">Today</span>
                  </div>
                </div>
              </li>
            ),
          )}
        </ul>
      </div>
    );
  }

  return (
    <div className={`loader-recent-changes loader-current-status${collapsed ? " loader-card--collapsed" : ""}`}>
      <CardTitleToggle collapsed={collapsed} onToggle={toggleCollapsed}>
        <ShieldCheck size={14} strokeWidth={2.2} aria-hidden="true" />
        <span>Current status</span>
        {rows.length ? (
          <span className={`lx-chip${rows.every((row) => productStatusTone(row.status) === "ok") ? " is-ok" : ""}`}>
            {rows.filter((row) => productStatusTone(row.status) === "ok").length}/{rows.length} online
          </span>
        ) : null}
      </CardTitleToggle>
      <CollapsibleBody collapsed={collapsed}>
        <ul className="loader-status-list">
          {rows.length === 0 ? (
            <li className="loader-news-empty">No data</li>
          ) : (
            rows.map((row) => {
              const icon = RECENT_CHANGES_PRODUCT_ICONS[row.productSlug];
              const tone = productStatusTone(row.status);
              return (
                <li className={`loader-status-item is-${tone}`} key={row.productSlug}>
                  <div className="loader-status-head">
                    {icon ? (
                      icon.Icon ? (
                        <icon.Icon size={20} strokeWidth={2.2} className="loader-news-icon" aria-hidden="true" />
                      ) : (
                        <img src={icon.image} alt="" aria-hidden="true" className="loader-news-icon" />
                      )
                    ) : (
                      <span className="loader-news-icon" aria-hidden="true" />
                    )}
                    <span className="loader-status-text">
                      <strong title={row.productName}>{row.productName}</strong>
                      <span className="loader-status-version" title={row.version || ""}>{row.version || "—"}</span>
                    </span>
                    <span className="loader-status-pill">{row.status || "Unknown"}</span>
                  </div>
                  <StatusHistoryBars row={row} />
                </li>
              );
            })
          )}
        </ul>
      </CollapsibleBody>
    </div>
  );
}

// Preset icons for custom announcement badges: the editor picks one, the text is typed by the admin.
const ANNOUNCEMENT_BADGE_ICONS = [
  { key: "pc", label: "PC", Icon: Monitor },
  { key: "processor", label: "Processor", Icon: Cpu },
  { key: "motherboard", label: "Motherboard", Icon: CircuitBoard },
  { key: "status", label: "Status", Icon: Activity },
  { key: "wifi", label: "Wi-Fi", Icon: Wifi },
  { key: "windows", label: "Windows", Icon: AppWindow },
  { key: "settings", label: "Settings", Icon: Settings },
  { key: "keyboard", label: "Keyboard", Icon: Keyboard },
  { key: "shield", label: "Security", Icon: ShieldCheck },
  { key: "gamepad", label: "Controller", Icon: Gamepad2 },
  { key: "storage", label: "Storage", Icon: HardDrive },
  { key: "update", label: "Update", Icon: RefreshCw },
  { key: "warning", label: "Warning", Icon: AlertTriangle },
  { key: "star", label: "Star", Icon: Star },
  { key: "info", label: "Info", Icon: Info },
  { key: "zap", label: "Fast", Icon: Zap },
  { key: "check", label: "Working", Icon: CircleCheck },
];

// Products offered in the announcement badge picker.
const ANNOUNCEMENT_PRODUCTS = [
  { slug: "fortnite-private", name: "Fortnite Private" },
  { slug: "call-of-duty", name: "Call of Duty" },
  { slug: "apex-legends", name: "Apex Legends" },
  { slug: "rob-run", name: "Rob Run" },
  { slug: "permanent-spoofer", name: "Permanent Spoofer" },
  { slug: "temporary-spoofer", name: "Temporary Spoofer [UEFI]" },
];

// Announcement markup, matched in this order:
//   [[link:Label|https://...]]  link badge
//   [Label](https://...)         plain link
//   [[product:slug]]             product badge
//   **bold**, __underline__
//   https://...                  bare link (shown as a link)
// Rendered as React nodes, never as HTML. Links are limited to http and https.
const ANNOUNCEMENT_TOKEN_PATTERN = new RegExp(
  [
    String.raw`\[\[link:([^\]|\n]{1,60})\|(https?:\/\/[^\s\]]+)\]\]`,
    String.raw`\[([^\]\n]{1,120})\]\((https?:\/\/[^\s)]+)\)`,
    String.raw`\[\[product:([a-z0-9-]+)\]\]`,
    String.raw`\*\*([^*\n]+)\*\*`,
    String.raw`__([^_\n]+)__`,
    String.raw`(https?:\/\/[^\s<]*[^\s<.,;:!?)\]])`,
    String.raw`\[\[badge:([a-z-]{1,20})\|([^\]\n|]{1,24})\]\]`,
  ].join("|"),
  "g"
);

function AnnouncementCustomBadge({ iconKey, text }) {
  const preset = ANNOUNCEMENT_BADGE_ICONS.find((entry) => entry.key === iconKey);
  if (!preset) return <span>{text}</span>;
  const Icon = preset.Icon;
  return (
    <span className="loader-announcement-badge">
      <Icon size={12} strokeWidth={2.2} aria-hidden="true" />
      <span>{text}</span>
    </span>
  );
}

function AnnouncementLink({ href, badge = false, children }) {
  return (
    <a
      className={badge ? "loader-announcement-link loader-announcement-link--badge" : "loader-announcement-link"}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {badge ? <ExternalLink size={11} strokeWidth={2.4} aria-hidden="true" /> : null}
      <span>{children}</span>
    </a>
  );
}

// Product badge: opens the product's page (not the loader).
function AnnouncementProductBadge({ slug, name }) {
  const icon = RECENT_CHANGES_PRODUCT_ICONS[slug];
  return (
    <Link href={`/product/${slug}`} className="loader-announcement-badge">
      {icon ? (
        icon.Icon ? (
          <icon.Icon size={12} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <img src={icon.image} alt="" aria-hidden="true" />
        )
      ) : null}
      <span>{name}</span>
    </Link>
  );
}

function renderAnnouncementBody(text) {
  const source = String(text || "");
  const nodes = [];
  const pattern = new RegExp(ANNOUNCEMENT_TOKEN_PATTERN.source, "g");
  let last = 0;
  let match;
  let key = 0;

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > last) nodes.push(<span key={key++}>{source.slice(last, match.index)}</span>);

    const [whole, badgeLabel, badgeUrl, linkLabel, linkUrl, productSlug, boldText, underlineText, bareUrl, customKey, customText] = match;
    if (badgeLabel !== undefined) {
      nodes.push(<AnnouncementLink key={key++} href={badgeUrl} badge>{badgeLabel.trim()}</AnnouncementLink>);
    } else if (linkLabel !== undefined) {
      nodes.push(<AnnouncementLink key={key++} href={linkUrl}>{linkLabel}</AnnouncementLink>);
    } else if (productSlug !== undefined) {
      const product = ANNOUNCEMENT_PRODUCTS.find((entry) => entry.slug === productSlug);
      if (product) nodes.push(<AnnouncementProductBadge key={key++} slug={product.slug} name={product.name} />);
    } else if (boldText !== undefined) {
      nodes.push(<strong key={key++}>{boldText}</strong>);
    } else if (underlineText !== undefined) {
      nodes.push(<u key={key++}>{underlineText}</u>);
    } else if (customKey !== undefined) {
      nodes.push(<AnnouncementCustomBadge key={key++} iconKey={customKey} text={customText} />);
    } else if (bareUrl !== undefined) {
      nodes.push(<AnnouncementLink key={key++} href={bareUrl}>{bareUrl}</AnnouncementLink>);
    }

    last = match.index + whole.length;
  }

  if (last < source.length) nodes.push(<span key={key++}>{source.slice(last)}</span>);
  return nodes;
}

// Author byline: a link to the sender's Discord profile when we know it, plain text otherwise.
function AnnouncementAuthorTag({ profileUrl, className, children }) {
  if (profileUrl) {
    return (
      <a
        className={`${className} loader-announcement-author--link`}
        href={profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        title="Open Discord profile"
      >
        {children}
      </a>
    );
  }
  return <span className={className}>{children}</span>;
}

// Site announcements. Anyone can read them; a logged-in admin gets add / edit / delete and the text tools.
function LoaderAnnouncements() {
  const [items, setItems] = useState(null);
  const [visibleCount, setVisibleCount] = useState(1);
  const [collapsed, toggleCollapsed, setCollapsed] = useCollapsedCard("loader-card-collapsed:announcements");
  const [copiedId, setCopiedId] = useState("");
  const deepLinkHandled = useRef(false);
  const [canManage, setCanManage] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = closed, "new" = new announcement, else an id
  const [draft, setDraft] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [badgeSlug, setBadgeSlug] = useState(ANNOUNCEMENT_PRODUCTS[0].slug);
  const [customBadgeText, setCustomBadgeText] = useState("");
  const [customBadgeIcon, setCustomBadgeIcon] = useState(ANNOUNCEMENT_BADGE_ICONS[0].key);
  const textareaRef = useRef(null);
  const attachFileRef = useRef(null);
  const [attachVisibility, setAttachVisibility] = useState("hidden");
  const [pendingShots, setPendingShots] = useState([]);
  const [lightbox, setLightbox] = useState(null); // { images, index } while a screenshot is open
  const [expandedShots, setExpandedShots] = useState(() => new Set());

  // Opens the same image preview as the product pages, starting at the clicked screenshot.
  function openShotLightbox(shots, index) {
    const images = shots.map((shot) => ({ src: shot.url || shot.src, alt: shot.name || "Screenshot" }));
    setLightbox({ images, index });
  }

  function toggleShots(announcementId) {
    setExpandedShots((current) => {
      const next = new Set(current);
      if (next.has(announcementId)) next.delete(announcementId);
      else next.add(announcementId);
      return next;
    });
  }

  // Screenshots waiting for "Post" / "Save". They are uploaded once the announcement exists.
  const PENDING_SHOT_MAX_BYTES = 5 * 1024 * 1024;
  const PENDING_SHOT_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
  const SHOTS_PER_ANNOUNCEMENT = 6;

  function resetPendingShots() {
    setPendingShots((current) => {
      current.forEach((shot) => URL.revokeObjectURL(shot.url));
      return [];
    });
  }

  function addPendingFiles(fileList) {
    const files = Array.from(fileList || []).filter((file) => file && PENDING_SHOT_TYPES.includes(file.type));
    if (!files.length) {
      setMessage("Only PNG, JPEG, WEBP or GIF images can be added.");
      return;
    }

    const existingCount = editingId && editingId !== "new"
      ? (items || []).find((entry) => entry.id === editingId)?.attachments?.length || 0
      : 0;
    const room = SHOTS_PER_ANNOUNCEMENT - existingCount - pendingShots.length;
    if (room <= 0) {
      setMessage(`An announcement can have at most ${SHOTS_PER_ANNOUNCEMENT} screenshots.`);
      return;
    }

    const accepted = [];
    let problem = "";
    for (const file of files.slice(0, room)) {
      if (file.size > PENDING_SHOT_MAX_BYTES) {
        problem = "Each screenshot must be 5 MB or smaller.";
        continue;
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        url: URL.createObjectURL(file),
        visibility: attachVisibility,
      });
    }
    if (accepted.length) setPendingShots((current) => [...current, ...accepted]);
    setMessage(problem);
  }

  // Ctrl+V anywhere in the editor: pasted images become screenshots.
  function handlePasteShots(event) {
    const images = Array.from(event.clipboardData?.items || [])
      .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
      .map((item) => item.getAsFile())
      .filter(Boolean);
    if (!images.length) return;
    event.preventDefault();
    addPendingFiles(images);
  }

  function removePendingShot(shotId) {
    setPendingShots((current) => {
      const shot = current.find((entry) => entry.id === shotId);
      if (shot) URL.revokeObjectURL(shot.url);
      return current.filter((entry) => entry.id !== shotId);
    });
  }

  function togglePendingShotVisibility(shotId) {
    setPendingShots((current) =>
      current.map((entry) =>
        entry.id === shotId ? { ...entry, visibility: entry.visibility === "visible" ? "hidden" : "visible" } : entry
      )
    );
  }

  // Uploads every pending screenshot to an announcement. Returns how many failed; failed ones stay pending.
  async function uploadPendingShots(announcementId) {
    const token = getStoredAdminToken();
    let failed = 0;
    for (const shot of pendingShots) {
      const form = new FormData();
      form.append("announcementId", announcementId);
      form.append("visibility", shot.visibility);
      form.append("file", shot.file, shot.file.name || "screenshot.png");

      // No Content-Type header: the browser sets the multipart boundary itself.
      const response = await fetch("/api/admin/announcements/attachments", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (response.ok) {
        URL.revokeObjectURL(shot.url);
        setPendingShots((current) => current.filter((entry) => entry.id !== shot.id));
      } else {
        failed += 1;
      }
    }
    return failed;
  }

  async function toggleAttachmentVisibility(attachment) {
    const token = getStoredAdminToken();
    if (!token || !editingId || editingId === "new") return;

    const response = await fetch("/api/admin/announcements/attachments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        announcementId: editingId,
        attachmentId: attachment.id,
        visibility: attachment.visibility === "visible" ? "hidden" : "visible",
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setMessage(data.error || "Could not change visibility.");
      return;
    }
    await loadAnnouncements();
  }

  async function deleteAttachment(attachment) {
    if (!window.confirm("Delete this screenshot permanently?")) return;
    const token = getStoredAdminToken();
    if (!token || !editingId || editingId === "new") return;

    const response = await fetch("/api/admin/announcements/attachments", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ announcementId: editingId, attachmentId: attachment.id }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setMessage(data.error || "Delete failed.");
      return;
    }
    await loadAnnouncements();
  }

  const loadAnnouncements = useCallback(() => {
    const token = getStoredAdminToken();
    return fetch("/api/announcements", {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((response) => (response.ok ? response.json() : { items: [], canManage: false }))
      .then((data) => {
        setItems(Array.isArray(data?.items) ? data.items : []);
        setCanManage(Boolean(data?.canManage));
      })
      .catch(() => setItems([]));
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  // Deep link: /loader#announcement-<id> opens the card, shows the announcement and makes it blink.
  useEffect(() => {
    if (!items || deepLinkHandled.current) return undefined;
    deepLinkHandled.current = true;
    const hash = window.location.hash.replace("#", "");
    if (!hash.startsWith("announcement-")) return undefined;
    const id = hash.slice("announcement-".length);
    const index = items.findIndex((entry) => entry.id === id);
    if (index < 0) return undefined;

    setVisibleCount((count) => Math.max(count, index + 1));
    setCollapsed(false);
    try {
      window.localStorage.setItem("loader-card-collapsed:announcements", "0");
    } catch {}

    // Wait for the card to render the entry and finish opening, then scroll to it and blink.
    const timer = setTimeout(() => {
      const element = document.getElementById(`announcement-${id}`);
      if (!element) return;
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      element.classList.add("is-highlight");
      setTimeout(() => element.classList.remove("is-highlight"), 4000);
    }, 700);
    // No cleanup: React's development double-run of effects would otherwise cancel the highlight timer.
    return undefined;
  }, [items, setCollapsed]);

  function copyAnnouncementLink(id) {
    const url = `${window.location.origin}/loader#announcement-${id}`;
    try {
      navigator.clipboard?.writeText(url);
    } catch {}
    setCopiedId(id);
    setTimeout(() => setCopiedId((current) => (current === id ? "" : current)), 1500);
  }

  function openNew() {
    resetPendingShots();
    setEditingId("new");
    setDraftTitle("");
    setDraft("");
    setMessage("");
  }

  function openEdit(item) {
    resetPendingShots();
    setEditingId(item.id);
    setDraftTitle(item.title || "");
    setDraft(item.body);
    setMessage("");
  }

  function closeEditor() {
    resetPendingShots();
    setEditingId(null);
    setDraftTitle("");
    setDraft("");
    setMessage("");
  }

  // Wraps the selected text in a marker (** for bold, __ for underline).
  function wrapSelection(marker) {
    const element = textareaRef.current;
    if (!element) return;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const selected = draft.slice(start, end) || "text";
    setDraft(`${draft.slice(0, start)}${marker}${selected}${marker}${draft.slice(end)}`);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + marker.length, start + marker.length + selected.length);
    });
  }

  // Inserts a product badge token at the cursor.
  function insertBadge() {
    const token = `[[product:${badgeSlug}]]`;
    const element = textareaRef.current;
    if (!element) {
      setDraft((current) => `${current}${token}`);
      return;
    }
    const start = element.selectionStart;
    const end = element.selectionEnd;
    setDraft(`${draft.slice(0, start)}${token}${draft.slice(end)}`);
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + token.length, start + token.length);
    });
  }

  // Inserts a custom badge: [[badge:icon|text]] at the cursor.
  function insertCustomBadge() {
    const text = customBadgeText.replace(/[\[\]|\n]/g, "").trim().slice(0, 24);
    if (!text) {
      setMessage("Type the badge text first.");
      return;
    }
    const token = `[[badge:${customBadgeIcon}|${text}]]`;
    const element = textareaRef.current;
    const start = element ? element.selectionStart : draft.length;
    const end = element ? element.selectionEnd : draft.length;
    setDraft(`${draft.slice(0, start)}${token}${draft.slice(end)}`);
    setCustomBadgeText("");
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  // Inserts a link: [text](https://...) or, as a badge, [[link:text|https://...]].
  function insertLink(asBadge) {
    const url = (window.prompt("Link address (starts with https://)", "https://") || "").trim();
    if (!url) return;
    if (!/^https?:\/\/[^\s\[\]()|]+$/.test(url)) {
      setMessage("Link must start with https:// and contain no spaces.");
      return;
    }

    const element = textareaRef.current;
    const start = element ? element.selectionStart : draft.length;
    const end = element ? element.selectionEnd : draft.length;
    const selected = draft.slice(start, end).replace(/[\[\]|\n]/g, "").trim();
    const label = (window.prompt("Link text", selected || url) || "").replace(/[\[\]|\n]/g, "").trim() || url;
    const token = asBadge ? `[[link:${label.slice(0, 60)}|${url}]]` : `[${label.slice(0, 120)}](${url})`;

    setDraft(`${draft.slice(0, start)}${token}${draft.slice(end)}`);
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  async function saveAnnouncement() {
    const token = getStoredAdminToken();
    if (!token) return;
    const body = draft.trim();
    if (!body) {
      setMessage("Write something first.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const isNew = editingId === "new";
      const response = await fetch("/api/admin/announcements", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(isNew ? { title: draftTitle, body } : { id: editingId, title: draftTitle, body }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(data.error || "Save failed.");
        return;
      }

      // From here on the announcement exists: switch to edit mode so a retry does not post it twice.
      const announcementId = isNew ? data.item.id : editingId;
      setEditingId(announcementId);

      const failed = pendingShots.length ? await uploadPendingShots(announcementId) : 0;
      await loadAnnouncements();
      if (failed) {
        setMessage(`Saved, but ${failed} screenshot${failed === 1 ? "" : "s"} failed to upload. Press Save to retry.`);
        return;
      }
      closeEditor();
    } finally {
      setBusy(false);
    }
  }

  async function deleteAnnouncement(item) {
    if (!window.confirm("Delete this announcement permanently?")) return;
    const token = getStoredAdminToken();
    if (!token) return;

    const response = await fetch("/api/admin/announcements", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: item.id }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      window.alert(data.error || "Delete failed.");
      return;
    }
    await loadAnnouncements();
  }

  if (!items) {
    return (
      <div className="loader-recent-changes loader-announcements loader-recent-changes--loading" aria-busy="true" aria-label="Loading announcements">
        <div className="loader-recent-changes-title">
          <Megaphone size={14} strokeWidth={2.2} aria-hidden="true" />
          <SkeletonBlock className="loader-recent-changes-skeleton-title" />
        </div>
        <div className="loader-announcements-list">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={`announcement-skeleton-${index}`} className="loader-announcement">
              <SkeletonBlock className="loader-recent-changes-skeleton-line" style={{ width: "35%" }} />
              <SkeletonBlock className="loader-recent-changes-skeleton-line" style={{ width: `${70 - index * 12}%` }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`loader-recent-changes loader-announcements${collapsed ? " loader-card--collapsed" : ""}`}>
      <CardTitleToggle collapsed={collapsed} onToggle={toggleCollapsed}>
        <Megaphone size={14} strokeWidth={2.2} aria-hidden="true" />
        <span>Announcements</span>
        {canManage && editingId === null ? (
          <button
            type="button"
            className="loader-announcements-add"
            onClick={(event) => {
              // The button sits inside the title toggle: do not also collapse the card.
              event.stopPropagation();
              openNew();
            }}
          >
            <Plus size={11} strokeWidth={2.6} aria-hidden="true" />
            New
          </button>
        ) : null}
      </CardTitleToggle>
      <CollapsibleBody collapsed={collapsed}>

      {canManage && editingId !== null ? (
        <div className="loader-announcements-editor" onPaste={handlePasteShots}>
          <div className="loader-announcements-toolbar">
            <button type="button" title="Bold" aria-label="Bold" onClick={() => wrapSelection("**")}>
              <Bold size={13} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <button type="button" title="Underline" aria-label="Underline" onClick={() => wrapSelection("__")}>
              <Underline size={13} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <button type="button" title="Insert link" onClick={() => insertLink(false)}>
              Link
            </button>
            <button type="button" title="Insert link badge" onClick={() => insertLink(true)}>
              Link badge
            </button>
            <select value={badgeSlug} onChange={(event) => setBadgeSlug(event.target.value)} aria-label="Product badge">
              {ANNOUNCEMENT_PRODUCTS.map((product) => (
                <option key={product.slug} value={product.slug}>
                  {product.name}
                </option>
              ))}
            </select>
            <button type="button" title="Insert product badge" onClick={insertBadge}>
              Badge
            </button>
          </div>
          <div className="loader-announcements-badge-maker">
            <input
              type="text"
              value={customBadgeText}
              onChange={(event) => setCustomBadgeText(event.target.value)}
              maxLength={24}
              placeholder="Badge text"
              aria-label="Custom badge text"
            />
            <select value={customBadgeIcon} onChange={(event) => setCustomBadgeIcon(event.target.value)} aria-label="Badge icon">
              {ANNOUNCEMENT_BADGE_ICONS.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.label}
                </option>
              ))}
            </select>
            <button type="button" onClick={insertCustomBadge}>
              Add badge
            </button>
          </div>
          <input
            type="text"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            maxLength={120}
            placeholder="Title (optional)"
            aria-label="Announcement title"
            className="loader-announcements-title-input"
          />
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={1000}
            rows={4}
            placeholder="Write an announcement for users..."
          />
          {draft.trim() ? <div className="loader-announcement-body loader-announcements-preview">{renderAnnouncementBody(draft)}</div> : null}
          {(() => {
            const editingItem = editingId && editingId !== "new" ? items.find((entry) => entry.id === editingId) : null;
            const attachments = Array.isArray(editingItem?.attachments) ? editingItem.attachments : [];
            const total = attachments.length + pendingShots.length;
            return (
              <div className="loader-announcements-attach">
                <div className="loader-announcements-attach-head">Screenshots ({total}/{SHOTS_PER_ANNOUNCEMENT})</div>
                <div className="loader-announcements-attach-upload">
                  <input
                    ref={attachFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    disabled={busy}
                    aria-label="Screenshot file"
                    onChange={(event) => {
                      addPendingFiles(event.target.files);
                      event.target.value = "";
                    }}
                  />
                  <select
                    value={attachVisibility}
                    onChange={(event) => {
                      // Applies to every screenshot waiting for Post / Save, and to the ones added later.
                      const next = event.target.value;
                      setAttachVisibility(next);
                      setPendingShots((current) => current.map((shot) => ({ ...shot, visibility: next })));
                    }}
                    disabled={busy}
                    aria-label="Screenshot visibility"
                  >
                    <option value="hidden">Hidden (View attachments)</option>
                    <option value="visible">Visible</option>
                  </select>
                  <span className="loader-announcements-attach-hint">or paste a screenshot with Ctrl+V</span>
                </div>

                {pendingShots.length ? (
                  <div className="loader-announcements-pending">
                    {pendingShots.map((shot, shotIndex) => (
<div key={shot.id} className="loader-announcements-pending-item">
<button type="button" className="loader-announcements-pending-open" aria-label="Preview screenshot" onClick={() => openShotLightbox(pendingShots, shotIndex)}><img src={shot.url} alt="" /><span className="loader-preview-zoom" aria-hidden="true"><Search size={22} strokeWidth={2.2} /></span></button>
                        <button
                          type="button"
                          className={`loader-announcements-pending-vis${shot.visibility === "visible" ? " is-visible" : ""}`}
                          onClick={() => togglePendingShotVisibility(shot.id)}
                          title="Switch between hidden and visible"
                        >
                          {shot.visibility === "visible" ? "Visible" : "Hidden"}
                        </button>
                        <button
                          type="button"
                          className="loader-announcements-pending-remove"
                          aria-label="Remove screenshot"
                          onClick={() => removePendingShot(shot.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}

                {attachments.map((attachment) => (
                  <div key={attachment.id} className="loader-announcements-attach-row">
                    <span className="loader-announcements-attach-name">{attachment.name}</span>
                    <span className="loader-announcement-attach-state">
                      {attachment.visibility === "visible" ? "Visible" : "Hidden"}
                    </span>
                    <button type="button" onClick={() => toggleAttachmentVisibility(attachment)}>
                      {attachment.visibility === "visible" ? "Hide" : "Show"}
                    </button>
                    <button type="button" aria-label="Delete screenshot" onClick={() => deleteAttachment(attachment)}>
                      <Trash2 size={12} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            );
          })()}
          <div className="loader-announcements-actions">
            {message ? <span className="loader-announcements-message">{message}</span> : null}
            <button type="button" onClick={closeEditor} disabled={busy}>
              Cancel
            </button>
            <button type="button" onClick={saveAnnouncement} disabled={busy}>
              {editingId === "new" ? "Post" : "Save"}
            </button>
          </div>
        </div>
      ) : null}

      <div className="loader-announcements-list">
        {items.length === 0 ? (
          <div className="loader-announcements-empty">No data</div>
        ) : (
          items.slice(0, visibleCount).map((item) => (
            <div key={item.id} id={`announcement-${item.id}`} className="loader-announcement">
              <div className="loader-announcement-meta">
                <span className="loader-announcement-byline">
                  {item.author ? (
                    <AnnouncementAuthorTag
                      className="loader-announcement-author"
                      profileUrl={item.author.profileUrl}
                    >
                      {item.author.avatarUrl ? (
                        <img src={item.author.avatarUrl} alt="" width={18} height={18} />
                      ) : (
                        <span className="loader-announcement-avatar-fallback" aria-hidden="true">
                          {String(item.author.username || "?").charAt(0).toUpperCase()}
                        </span>
                      )}
                      <strong>{item.author.username}</strong>
                      <span className="loader-announcement-byline-sep">·</span>
                    </AnnouncementAuthorTag>
                  ) : null}
                  {formatRecentChangeDateTime(item.created_at)}
                  {item.updated_at && item.updated_at !== item.created_at
                    ? ` · edited ${formatRecentChangeDateTime(item.updated_at)}`
                    : ""}
                </span>
                <button
                  type="button"
                  className="loader-announcement-copy"
                  title="Copy link to this announcement"
                  aria-label="Copy link to this announcement"
                  onClick={() => copyAnnouncementLink(item.id)}
                >
                  {copiedId === item.id ? (
                    <Check size={12} strokeWidth={2.4} aria-hidden="true" />
                  ) : (
                    <Link2 size={12} strokeWidth={2.2} aria-hidden="true" />
                  )}
                </button>
                {canManage ? (
                  <span className="loader-announcement-admin">
                    <button type="button" title="Edit" aria-label="Edit announcement" onClick={() => openEdit(item)}>
                      <Pencil size={12} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                    <button type="button" title="Delete" aria-label="Delete announcement" onClick={() => deleteAnnouncement(item)}>
                      <Trash2 size={12} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  </span>
                ) : null}
              </div>
              {item.title ? <div className="loader-announcement-title">{item.title}</div> : null}
              <div className="loader-announcement-body">{renderAnnouncementBody(item.body)}</div>
              {(() => {
                const attachments = Array.isArray(item.attachments) ? item.attachments.filter((entry) => entry.url) : [];
                const visibleShots = attachments.filter((entry) => entry.visibility === "visible");
                const hiddenShots = attachments.filter((entry) => entry.visibility !== "visible");
                const shotsOpen = expandedShots.has(item.id);
                return (
                  <>
                    {visibleShots.length ? (
                      <div className="loader-announcement-shots">
                        {visibleShots.map((shot, shotIndex) => (
<button key={shot.id} type="button" className="loader-announcement-shot" title={shot.name} onClick={() => openShotLightbox(visibleShots, shotIndex)}>
                            <img src={shot.url} alt={shot.name} loading="lazy" /><span className="loader-preview-zoom" aria-hidden="true"><Search size={22} strokeWidth={2.2} /></span></button>
                        ))}
                      </div>
                    ) : null}
                    {hiddenShots.length ? (
                      <div className="loader-announcement-hidden">
                        <button
                          type="button"
                          className="loader-announcement-hidden-toggle"
                          aria-expanded={shotsOpen}
                          onClick={() => toggleShots(item.id)}
                        >
                          {shotsOpen ? "Hide attachments" : `View attachments (${hiddenShots.length})`}
                        </button>
                        {shotsOpen ? (
                          <div className="loader-announcement-shots">
                            {hiddenShots.map((shot, shotIndex) => (
<button key={shot.id} type="button" className="loader-announcement-shot" title={shot.name} onClick={() => openShotLightbox(hiddenShots, shotIndex)}>
                                <img src={shot.url} alt={shot.name} loading="lazy" /><span className="loader-preview-zoom" aria-hidden="true"><Search size={22} strokeWidth={2.2} /></span></button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                );
              })()}
            </div>
          ))
        )}
      </div>
      {items.length > visibleCount ? (
        <div className="loader-announcements-more">
          <button type="button" onClick={() => setVisibleCount((count) => Math.min(items.length, count + 3))}>
            Load More
          </button>
        </div>
      ) : null}
      </CollapsibleBody>
      {lightbox ? (
        <ProductImageLightbox
          images={lightbox.images}
          index={lightbox.index}
          onIndexChange={(index) => setLightbox((current) => (current ? { ...current, index } : current))}
          onClose={() => setLightbox(null)}
        />
      ) : null}
    </div>
  );
}

export function LoaderPage({ brandSlug }) {
  const { brand, loading: brandLoading } = useLoaderBrand(brandSlug);
  const [productsReady, setProductsReady] = useState(false);
  const onReady = useCallback(() => setProductsReady(true), []);
  const hasSlug = Boolean(brandSlug);
  const isBlocked = Boolean(brand?.blocked);
  const splashReady = !hasSlug || (!brandLoading && (isBlocked || productsReady));
  const showSplash = hasSlug;

  if (hasSlug && !brandLoading && isBlocked) {
    return (
      <>
        {showSplash ? <LoaderSplash brand={null} ready={splashReady} /> : null}
        <LoaderBlockedPage />
      </>
    );
  }

  return (
    <PageChrome active="loader" brand={brand}>
      {showSplash ? <LoaderSplash brand={brand} ready={splashReady} /> : null}
      <SimpleHeader
        title="Remote Loader"
        subtitle={hasSlug ? "Choose product, redeem the license and start dominating lobbies!" : "Redeem your license, download the loader and start dominating lobbies!"}
        linkText={hasSlug ? "LAUNCH PRODUCT" : "DOWNLOAD LOADER"}
        linkTarget={hasSlug ? ".loader-grid" : "#loader-download"}
        backdrop={!hasSlug} brandLogo={brand?.logo || ""} brandAutoLogo={brand?.autoLogoSize !== false} />
      {hasSlug ? <BrandedToolbar brand={brand} /> : null}
      <LoaderContent brandSlug={brandSlug} brandName={brand?.brandName || ""} brandProductSlugs={brand?.productSlugs || null} onReady={onReady} />
    </PageChrome>
  );
}

export function LoaderDetailPage({ slug: productSlug, brandSlug }) {
  const product = getLoaderProduct(productSlug);
  const { brand, loading: brandLoading } = useLoaderBrand(brandSlug);

  // Keep the brand across the Discord login, then put it back in the address: a refresh of the bare
  // product URL would redirect to the main /loader.
  useEffect(() => {
    if (!brandSlug) return undefined;
    rememberLoaderBrand(brandSlug);

    let cancelled = false;
    // Resolves once Supabase has consumed ?code= from the URL.
    void supabase.auth.getSession().then(() => {
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      if (params.has("code") || params.has(brandSlug)) return;
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}?${brandSlug}${window.location.hash}`,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [brandSlug]);

  const [productsReady, setProductsReady] = useState(false);
  const onReady = useCallback(() => setProductsReady(true), []);
  const hasSlug = Boolean(brandSlug);
  const isBlocked = Boolean(brand?.blocked);
  const splashReady = !hasSlug || (!brandLoading && (isBlocked || productsReady));
  const showSplash = hasSlug;

  if (hasSlug && !brandLoading && isBlocked) {
    return (
      <>
        {showSplash ? <LoaderSplash brand={null} ready={splashReady} /> : null}
        <LoaderBlockedPage />
      </>
    );
  }

  return (
    <PageChrome active="loader" brand={brand}>
      {showSplash ? <LoaderSplash brand={brand} ready={splashReady} /> : null}
      <SimpleHeader
        title={`${product.name} Loader`}
        subtitle="Dedicated product loader page with remote setup and launch flow."
        linkText="Launch"
        brandLogo={brand?.logo || ""}
        brandAutoLogo={brand?.autoLogoSize !== false}
      />
      {hasSlug ? <BrandedToolbar brand={brand} backHref={`/loader?${brandSlug}`} /> : null}
      <LoaderDetailContent
        slug={productSlug}
        brandSlug={brandSlug}
        brandName={brand?.brandName || ""}
        brandProductSlugs={brand?.productSlugs || null}
        removeLoaderFaq={Boolean(brand?.removeLoaderFaq)}
        removeGuides={Boolean(brand?.removeGuides)}
        onReady={onReady}
      />
    </PageChrome>
  );
}

export function LoginPage() {
  return (
    <PageChrome active="login">
      <SimpleHeader className="simple-header--login" title="Login" subtitle="Access your phantom-cheats.com account." />
      <LoginContent />
    </PageChrome>
  );
}

export function CartPage() {
  return (
    <PageChrome active="cart">
      <CartContent />
    </PageChrome>
  );
}

export function ShopPage() {
  return (
    <PageChrome active="shop">
      <ShopContent />
    </PageChrome>
  );
}

export function ProductDetailPage({ slug }) {
  return (
    <PageChrome active="shop">
      <ProductCheckout slug={slug} />
      <PurchasesSection />
    </PageChrome>
  );
}
