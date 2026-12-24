"use client";

import { useEffect, useId, useRef } from "react";
import { throwSnow } from "./Snowfall";

const STEP = 4;
const BRUSH = 20;
const HOLD_MS = 1200;
const REGROW_MS = 4300;

const round = (value) => Math.round(value * 100) / 100;
const smooth = (t) => t * t * (3 - 2 * t);

// Card caps: a 320 x 48 drawing. The card's edges are at x = 7 and x = 313, its top edge at y = 24.
const CARD_BASE = 28;

// `top`: points of the upper edge. `drips`: [x, half width, length].
const CARD_SHAPES = [
  { top: [[14, 15], [48, 10], [92, 6], [150, 10], [205, 9], [255, 12], [306, 15]], drips: [[58, 8, 9], [141, 5, 6], [232, 10, 11]] },
  { top: [[14, 16], [60, 11], [118, 12], [168, 5], [215, 7], [262, 12], [306, 14]], drips: [[92, 9, 11], [172, 7, 8], [262, 6, 7]] },
  { top: [[14, 14], [52, 8], [104, 10], [160, 12], [222, 6], [270, 10], [306, 16]], drips: [[42, 6, 7], [126, 9, 10], [214, 5, 6], [272, 8, 9]] },
  { top: [[14, 16], [70, 12], [122, 7], [172, 9], [230, 12], [276, 8], [306, 14]], drips: [[78, 7, 8], [158, 10, 12], [248, 7, 9]] },
];

function sampleTop(points) {
  const left = points[0][0];
  const count = (points[points.length - 1][0] - left) / STEP + 1;
  const slope = (i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };

  return Array.from({ length: count }, (_, column) => {
    const x = left + column * STEP;
    let i = 0;
    while (i < points.length - 2 && points[i + 1][0] < x) i += 1;
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const width = x1 - x0;
    const t = (x - x0) / width;
    const s = smooth(t);
    return y0 * (1 - s) + y1 * s + width * t * (1 - t) * ((1 - t) * slope(i) - t * slope(i + 1));
  });
}

function cardBottom(drips, from) {
  let path = "";
  const arch = (to) =>
    `Q${round((from + to) / 2)} ${round(CARD_BASE - Math.max(0, Math.min(3, (from - to) / 22)))} ${round(to)} ${CARD_BASE}`;

  for (const [x, w, length] of [...drips].reverse()) {
    const y = CARD_BASE + length;
    path += arch(x + w * 1.9);
    path += `C${round(x + w * 0.75)} ${CARD_BASE} ${round(x + w * 0.62)} ${y} ${x} ${y}`;
    path += `C${round(x - w * 0.62)} ${y} ${round(x - w * 0.8)} ${CARD_BASE} ${round(x - w * 1.9)} ${CARD_BASE}`;
    from = x - w * 1.9;
  }

  return `${path}${arch(23)}C14.5 29 13.5 38.5 8.5 38.5C4.5 38.5 1.2 35 1 29Z`;
}

/*
 * What a cap needs: the drawing's size, `left` + `top` (the edge the cursor can wipe), `start` and `end`
 * (the outline before and after that edge), the level the snow is wiped down to and the rows that react to the cursor.
 */
const cardCap = ({ top, drips }, width = 320) => ({
  width,
  height: 48,
  left: top[0][0],
  top: sampleTop(top),
  start: (y) => `M1 29C.5 21 5 ${round(y + 1)}`,
  end: (y) =>
    `C${width - 5} ${round(y + 1)} ${width - 0.5} 21 ${width - 1} 29C${width - 1.2} 35 ${width - 4.5} 38.5 ${width - 8.5} 38.5` +
    `C${width - 13.5} 38.5 ${width - 14.5} 29 ${width - 23} ${CARD_BASE}${cardBottom(drips, width - 23)}`,
  wipedLevel: () => 22.5,
  reach: [2, 36],
  shade: [5, 40],
});

const CARD_CAPS = CARD_SHAPES.map((shape) => cardCap(shape));

// A card as wide as two others with the gap between them.
const WIDE_CAP = cardCap(
  {
    top: [[14, 15], [66, 9], [130, 11], [196, 6], [262, 9], [330, 12], [396, 7], [462, 5], [524, 10], [586, 8], [638, 15]],
    drips: [[72, 8, 9], [168, 6, 7], [262, 10, 11], [372, 6, 6], [468, 9, 10], [566, 8, 9]],
  },
  652
);

// A box as wide as the page.
const SCREEN_CAP = cardCap(
  {
    top: [[14, 16], [90, 9], [186, 12], [290, 6], [402, 10], [514, 5], [630, 9], [742, 12], [850, 6], [958, 10], [1066, 5], [1174, 9], [1290, 16]],
    drips: [[84, 8, 9], [206, 6, 7], [352, 10, 11], [470, 6, 6], [622, 9, 10], [776, 7, 8], [902, 10, 12], [1050, 6, 7], [1196, 9, 10]],
  },
  1304
);

// Snow hanging over the top left corner of a box. The corner sits at x = 16, y = 34 of a 280 x 124 drawing.
const CORNER_CAP = {
  width: 280,
  height: 124,
  left: 22,
  top: sampleTop([[22, 23], [50, 19], [92, 20], [138, 23.5], [184, 27], [230, 30.5], [270, 33.2]]),
  start: (y) => `M2 52C1 36 8 ${round(y + 2)}`,
  end: (y) =>
    `C275 ${round(y + 0.6)} 278.5 35.5 274 38C265 41 250 39 240 40` +
    "C230 41 228 50 222 50C216 50 214 42 203 42" +
    "C190 42 187 60 179 60C171 60 169 43 157 43" +
    "C147 43 144 67 136 67C128 67 126 46 115 46" +
    "C106 46 104 57 98 57C92 57 90 48 83 49" +
    "C72 50 70 90 61 90C52 90 52 60 43 60" +
    "C31 60 31 116 18 116C5 116 3 78 2 52Z",
  wipedLevel: (x) => 32 + x * 0.014,
  reach: [6, 58],
  shade: [14, 104],
};

function capPath(cap, top) {
  const last = top.length - 1;
  let path = `${cap.start(top[0])} ${cap.left} ${round(top[0])}`;
  for (let i = 1; i < last; i += 1) {
    const x = cap.left + i * STEP;
    path += `Q${x} ${round(top[i])} ${x + STEP / 2} ${round((top[i] + top[i + 1]) / 2)}`;
  }
  return `${path}L${cap.left + last * STEP} ${round(top[last])}${cap.end(top[last])}`;
}

/** Snow on a card (`variant` 0-3, "wide" or "screen") or on a corner (`variant="corner"`). The cursor wipes it off and it slowly grows back. */
export default function SnowCap({ variant = 0, className }) {
  const id = `snow${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const svgRef = useRef(null);
  const pathRef = useRef(null);
  const cap = { corner: CORNER_CAP, wide: WIDE_CAP, screen: SCREEN_CAP }[variant] || CARD_CAPS[variant % CARD_CAPS.length];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const columns = cap.top.length;
    const wiped = new Float32Array(columns);
    const peak = new Float32Array(columns);
    const touchedAt = new Float64Array(columns);
    // The ends keep their snow, so the cap never loses its outline.
    const edge = cap.top.map((_, i) => smooth(Math.min(1, Math.min(i, columns - 1 - i) / 5)));
    const floor = cap.top.map((level, i) => Math.max(level, cap.wipedLevel(cap.left + i * STEP) + Math.sin(i * 1.3) * 0.4));
    let pointer = null;
    let frame = 0;
    let previous = 0;

    function render(now) {
      const catchUp = Math.min(1, ((now - previous) / 1000) * 24);
      previous = now;
      let active = false;

      for (let i = 0; i < columns; i += 1) {
        if (peak[i] === 0) continue;
        const regrow = (now - touchedAt[i] - HOLD_MS) / REGROW_MS;
        if (regrow >= 1) {
          peak[i] = 0;
          wiped[i] = 0;
        } else {
          wiped[i] = regrow > 0 ? peak[i] * (1 - smooth(regrow)) : wiped[i] + (peak[i] - wiped[i]) * catchUp;
          active = true;
        }
      }

      const top = cap.top.map((level, i) => {
        const amount = (wiped[Math.max(0, i - 1)] + 2 * wiped[i] + wiped[Math.min(columns - 1, i + 1)]) / 4;
        return level + (floor[i] - level) * amount;
      });
      pathRef.current?.setAttribute("d", capPath(cap, top));
      frame = active ? requestAnimationFrame(render) : 0;
    }

    function wipe(x, now) {
      let removed = 0;
      for (let i = 0; i < columns; i += 1) {
        const distance = Math.abs(cap.left + i * STEP - x) / BRUSH;
        if (distance >= 1) continue;
        const amount = smooth(Math.min(1, (1 - distance) * 1.6)) * edge[i];
        if (amount <= 0) continue;
        const next = Math.max(wiped[i], peak[i] > 0 && now - touchedAt[i] < HOLD_MS ? peak[i] : 0, amount);
        removed += Math.max(0, next - Math.max(wiped[i], now - touchedAt[i] < HOLD_MS ? peak[i] : 0));
        peak[i] = next;
        touchedAt[i] = now;
      }
      return removed;
    }

    function handlePointer(event) {
      const now = performance.now();
      const last = pointer && now - pointer.time < 120 ? pointer : { x: event.clientX, y: event.clientY, time: now - 16 };
      pointer = { x: event.clientX, y: event.clientY, time: now };

      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect?.width) return;
      if (Math.max(last.y, pointer.y) < rect.top || Math.min(last.y, pointer.y) > rect.bottom) return;
      if (Math.max(last.x, pointer.x) < rect.left || Math.min(last.x, pointer.x) > rect.right) return;

      const scale = cap.width / rect.width;
      const steps = Math.max(1, Math.ceil(Math.hypot(pointer.x - last.x, pointer.y - last.y) / 6));
      const velocity = ((pointer.x - last.x) / Math.max(8, now - last.time)) * 1000;
      let touched = false;

      // Walk along the whole move, so a fast swipe does not leave gaps.
      for (let step = 1; step <= steps; step += 1) {
        const clientX = last.x + ((pointer.x - last.x) * step) / steps;
        const clientY = last.y + ((pointer.y - last.y) * step) / steps;
        const x = (clientX - rect.left) * scale;
        const y = (clientY - rect.top) * scale;
        if (x < 0 || x > cap.width || y < cap.reach[0] || y > cap.reach[1]) continue;

        touched = true;
        const removed = wipe(x, now);
        if (removed > 0.15) throwSnow(clientX, rect.top + 14 / scale, Math.ceil(removed * 2.2), velocity);
      }

      if (touched && !frame) {
        previous = now;
        frame = requestAnimationFrame(render);
      }
    }

    window.addEventListener("pointermove", handlePointer, { passive: true });
    window.addEventListener("pointerdown", handlePointer, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("pointerdown", handlePointer);
    };
  }, [cap]);

  return (
    <svg ref={svgRef} className={className} viewBox={`0 0 ${cap.width} ${cap.height}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-rim`} gradientUnits="userSpaceOnUse" x1="0" y1={cap.shade[0]} x2="0" y2={cap.shade[1]}>
          <stop offset="0" stopColor="#eef3fc" />
          <stop offset="0.55" stopColor="#c9d6ec" />
          <stop offset="1" stopColor="#9db0d3" />
        </linearGradient>
        <linearGradient id={`${id}-body`} gradientUnits="userSpaceOnUse" x1="0" y1={cap.shade[0]} x2="0" y2={cap.shade[1]}>
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.6" stopColor="#f6f9ff" />
          <stop offset="1" stopColor="#dbe5f6" />
        </linearGradient>
        <filter id={`${id}-soft`} x="-5%" y="-30%" width="110%" height="160%">
          <feGaussianBlur stdDeviation="1.9" />
        </filter>
        <filter id={`${id}-shadow`} x="-5%" y="-20%" width="110%" height="150%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.8" floodColor="#05070d" floodOpacity="0.5" />
        </filter>
        <path ref={pathRef} id={`${id}-shape`} d={capPath(cap, cap.top)} />
        <clipPath id={`${id}-clip`}>
          <use href={`#${id}-shape`} />
        </clipPath>
      </defs>
      <use href={`#${id}-shape`} fill={`url(#${id}-rim)`} filter={`url(#${id}-shadow)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <use href={`#${id}-shape`} y="-3.6" fill={`url(#${id}-body)`} filter={`url(#${id}-soft)`} />
      </g>
    </svg>
  );
}
