"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const wantsLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = "cubic-bezier(0.2, 0.7, 0.2, 1)";

/* ---------- Menus ---------- */

// Where the marker of a menu was last, so on a new page it moves on from there instead of starting over.
const lastBoxes = new Map();

/** Position inside `root`, unaffected by transforms such as the press effect. */
function boxIn(root, target) {
  if (!target?.offsetWidth) return null;
  let x = 0;
  let y = 0;
  for (let node = target; node && node !== root; node = node.offsetParent) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y, width: target.offsetWidth, height: target.offsetHeight };
}

function moveTo(marker, box, isInstant) {
  if (!box) {
    marker.removeAttribute("data-on");
    return;
  }
  if (isInstant) marker.style.transition = "none";
  // Not `transform`: the stretch in jump() would scale the way there as well.
  marker.style.translate = `${box.x}px ${box.y}px`;
  marker.style.width = `${box.width}px`;
  marker.style.height = `${box.height}px`;
  if (isInstant) {
    marker.getBoundingClientRect();
    marker.style.transition = "";
  }
  marker.setAttribute("data-on", "");
}

/**
 * Two markers behind the items of a menu: one glides along with the pointer, the other jumps to the current item.
 * Goes inside the menu, which must be positioned. `items` and `active` are selectors; `current` changes with the
 * current item. The menu gets data-glide once the markers are in charge, until then items show their own background.
 */
export function NavGlide({ items, active, current, memory, activeClass, hoverClass, as: Tag = "span" }) {
  const activeRef = useRef(null);
  const hoverRef = useRef(null);
  const syncRef = useRef(null);

  useBrowserLayoutEffect(() => {
    const marker = activeRef.current;
    const hover = hoverRef.current;
    const root = marker.parentElement;

    const jump = (target) => {
      const box = boxIn(root, target);
      const before = marker.hasAttribute("data-on") ? lastBoxes.get(memory) : null;
      moveTo(marker, box, !before);
      if (box) lastBoxes.set(memory, box);
      else lastBoxes.delete(memory);
      if (!box || !before || wantsLessMotion()) return;
      const distance = Math.abs(box.x - before.x) + Math.abs(box.y - before.y);
      if (distance < 8) return;
      const isDown = Math.abs(box.y - before.y) > Math.abs(box.x - before.x);
      marker.animate([{ scale: "1 1" }, { scale: isDown ? "0.98 1.08" : "1.05 0.94", offset: 0.35 }, { scale: "1 1" }], { duration: 420, easing: "ease-out" });
    };
    const sync = () => jump([...root.querySelectorAll(active)].pop());
    syncRef.current = sync;

    const start = lastBoxes.get(memory);
    if (start) moveTo(marker, start, true);
    root.setAttribute("data-glide", "");
    sync();

    const show = (event) => {
      const item = event.target.closest?.(items);
      if (!item || !root.contains(item)) return hover.removeAttribute("data-on");
      if (event.type === "focusin" && !item.matches(":focus-visible")) return undefined;
      return moveTo(hover, boxIn(root, item), !hover.hasAttribute("data-on"));
    };
    const hide = () => hover.removeAttribute("data-on");
    // The marker sets off while the button is still going down, so it is on its way before a heavy tab is drawn.
    let settle = 0;
    const press = (event) => {
      const item = event.target.closest?.(items);
      if (!item || event.button || item.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) return;
      clearTimeout(settle);
      jump(item);
    };
    // Back to the current item if the press led nowhere. A link gets time to load its page.
    const release = (event) => {
      const item = event.target.closest?.(items);
      clearTimeout(settle);
      settle = setTimeout(sync, item?.tagName === "A" && root.contains(item) ? 5000 : 60);
    };

    root.addEventListener("pointerover", show);
    root.addEventListener("pointerleave", hide);
    root.addEventListener("focusin", show);
    root.addEventListener("focusout", hide);
    root.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    let isPlaced = false;
    const observer = new ResizeObserver(() => {
      // The first report comes right after observing and says nothing new.
      if (isPlaced) sync();
      isPlaced = true;
    });
    observer.observe(root);
    [...root.children].forEach((child) => child !== marker && child !== hover && observer.observe(child));
    return () => {
      root.removeEventListener("pointerover", show);
      root.removeEventListener("pointerleave", hide);
      root.removeEventListener("focusin", show);
      root.removeEventListener("focusout", hide);
      root.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      clearTimeout(settle);
      observer.disconnect();
    };
  }, [items, active, memory]);

  useBrowserLayoutEffect(() => syncRef.current?.(), [current]);

  return (
    <>
      <Tag ref={hoverRef} className={hoverClass} aria-hidden="true" />
      <Tag ref={activeRef} className={activeClass} aria-hidden="true" />
    </>
  );
}

/* ---------- Tabs and pages ---------- */

const SOFT = "cubic-bezier(0.16, 1, 0.3, 1)";

/**
 * The visible pieces of a page: cards, and what lies on the page itself, such as its title. Plain boxes that only hold
 * other pieces are looked into.
 */
const piecesOf = (root, depth = 0) => sortPieces([...root.children], depth);

function sortPieces(nodes, depth) {
  return nodes.flatMap((node) => {
    if (!node.offsetHeight || node.getBoundingClientRect().top > window.innerHeight + 80) return [];
    const style = getComputedStyle(node);
    // Closed drawers wait here too, invisible and as large as the screen.
    if (style.position === "fixed" || style.opacity === "0") return [];
    const isCard = style.borderTopWidth !== "0px" || style.backgroundColor !== "rgba(0, 0, 0, 0)" || style.backgroundImage !== "none";
    // Words and icons in one box, such as the path under a title, stay together, and so do the cells of a row.
    const isRow = /able(Row|Headers)/.test(node.className);
    const isWhole = isRow || [...node.childNodes].some((child) => child instanceof SVGElement || (child.nodeType === Node.TEXT_NODE && child.data.trim()));
    const inside = !isCard && !isWhole && depth < 8 ? piecesOf(node, depth + 1) : [];
    return inside.length ? inside : [{ node, isCard }];
  });
}

// A lone keyframe is the end of an animation unless it says that it is the start.
const from = (start) => [{ ...start, offset: 0 }];

/** Content fades in piece by piece. Cards stay solid all the while: fading them would darken the page. */
function fillIn(pieces, { y = 12, delay = 0, known = null } = {}) {
  pieces.slice(0, 60).forEach(({ node, isCard }, place) => {
    const wait = delay + Math.min(place, 16) * 26;
    if (isCard && node.offsetHeight > 90 && node.childElementCount) {
      fillIn(piecesOf(node, 1), { y, delay: wait, known });
      return;
    }
    // What was on the screen already, such as the title of a card that got its data, stays as it is.
    if (known?.has(node.textContent)) return;
    node.animate(from({ opacity: 0, transform: `translateY(${y}px)` }), { duration: 420, delay: wait, easing: SOFT, fill: "backwards" });
  });
}

/** Charts draw themselves from left to right and bars grow. `drawn` holds the ones that did. */
function drawCharts(root, drawn, delay = 0) {
  root.querySelectorAll('svg[role="img"], [class*="taProgress"] > i').forEach((node) => {
    if (drawn.has(node) || node.closest('[class*="worldMap"]')) return;
    drawn.add(node);
    if (node.tagName === "I") {
      node.animate(from({ width: "0" }), { duration: 800, delay, easing: SOFT, fill: "backwards", pseudoElement: "::after" });
    } else {
      node.animate([{ clipPath: "inset(-20px 100% -20px -20px)" }, { clipPath: "inset(-20px)" }], { duration: 900, delay, easing: SOFT, fill: "backwards" });
    }
  });
}

/** A tab comes in: its title from the side, its cards one after the other, each filling up on the way. */
function openView(root, direction) {
  piecesOf(root).slice(0, 24).forEach(({ node, isCard }, index) => {
    const delay = Math.min(index * 38, 340);
    if (isCard) {
      node.animate([{ transform: `translateY(${26 * direction}px)` }, { transform: "none" }], { duration: 560, delay, easing: SOFT, fill: "backwards" });
      fillIn(piecesOf(node, 1), { y: 12 * direction, delay: delay + 50 });
      return;
    }
    const start = node.closest('[class*="pageHeading"]') ? "translateX(-18px)" : `translateY(${16 * direction}px)`;
    node.animate(from({ opacity: 0, transform: start }), { duration: 460, delay, easing: SOFT, fill: "backwards" });
  });
}

const PLACEHOLDER = ".skeleton-block";

/** The texts of a page and of the boxes around them. */
const textsOf = (root) => [...root.querySelectorAll("*")].map((node) => node.textContent).filter((text) => text && text.length < 200);

/**
 * Follows a tab that just opened: charts are drawn once they are there, and what comes later, such as data in the place
 * of placeholders, fades in. Nothing that is there already moves again.
 */
function followView(root) {
  const drawn = new WeakSet();
  const opened = performance.now();
  let known = new Set();
  let isWaiting = false;
  let timer = 0;
  const observer = new MutationObserver((changes) => {
    drawCharts(root, drawn, 60);
    const added = [...new Set(changes.flatMap((change) => [...change.addedNodes]))].filter((node) => node instanceof HTMLElement && root.contains(node));
    if (!added.length) return;
    fillIn(sortPieces(added.filter((node) => !added.some((other) => other !== node && other.contains(node))), 1), { y: 8, known });
    look();
  });
  const stop = () => {
    clearTimeout(timer);
    isWaiting = false;
    observer.disconnect();
  };
  const look = () => {
    // While the tab is still opening its texts are not really visible yet.
    known = new Set(performance.now() - opened > 500 ? textsOf(root) : []);
    isWaiting = Boolean(root.querySelector(PLACEHOLDER));
    clearTimeout(timer);
    timer = setTimeout(stop, isWaiting ? 15000 : 1500);
  };
  drawCharts(root, drawn, 220);
  observer.observe(root, { childList: true, subtree: true });
  look();
  // By then everything of the first moment is visible.
  setTimeout(() => {
    if (isWaiting) known = new Set(textsOf(root));
  }, 520);
  return { stop, isWaiting: () => isWaiting };
}

/** Only movement, no fading: see-through cards would let the dark page flash through. */
function comeIn(nodes, { y = 10, step = 25, duration = 320 } = {}) {
  nodes.slice(0, 14).forEach((node, index) => {
    node.animate([{ transform: `translateY(${y}px)` }, { transform: "none" }], {
      duration,
      delay: index * step,
      easing: EASE,
      fill: "backwards",
    });
  });
}

/**
 * Animates what is inside `ref` when `view` changes: from below when the new tab is further down in `order`, else from
 * above. When `ready` turns true the loaded rows settle into place.
 */
export function useViewMotion(ref, view, { order = [], ready = true } = {}) {
  const shown = useRef({ view, ready });
  const follower = useRef(null);

  useBrowserLayoutEffect(() => {
    const before = shown.current;
    shown.current = { view, ready };
    const root = ref.current;
    if (!root) return;
    if (before.view !== view) {
      follower.current?.stop();
      // A tab starts at its top, not where the one before was scrolled to.
      if (root.parentElement?.scrollTop) root.parentElement.scrollTop = 0;
      if (wantsLessMotion()) return;
      openView(root, order.indexOf(view) < order.indexOf(before.view) ? -1 : 1);
      follower.current = followView(root);
    } else if (!before.ready && ready && !follower.current?.isWaiting() && !wantsLessMotion()) {
      comeIn([...root.querySelectorAll('[class*="ableRow"]')], { y: 5, step: 18, duration: 240 });
    }
    // `order` is a constant list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, view, ready]);

  useEffect(() => () => follower.current?.stop(), []);
}

let lastPath = null;

/** What a store page has between its navbar and footer. */
function pageParts(shell) {
  const parts = [];
  for (let node = shell.querySelector(":scope > [data-topbar]")?.nextElementSibling; node && node.tagName !== "FOOTER"; node = node.nextElementSibling) {
    parts.push(node);
  }
  return parts;
}

/** Store pages: a new page moves into place. */
export function usePageMotion(ref) {
  const pathname = usePathname();

  useBrowserLayoutEffect(() => {
    const shell = ref.current;
    const parts = pageParts(shell);
    const isNew = lastPath !== null && lastPath !== pathname;
    // Account pages stay inside one layout, which animates only its own content.
    const isInside = lastPath?.startsWith("/account") && pathname.startsWith("/account");
    lastPath = pathname;
    if (isNew && !isInside && !wantsLessMotion()) comeIn(parts, { y: 12, step: 30, duration: 340 });
  }, [ref, pathname]);
}
