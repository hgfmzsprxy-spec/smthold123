import { useEffect, useRef } from "react";

/**
 * Sets --x and --y (-1 to 1) on the element: where the cursor is on it, followed smoothly; 0 0 without a cursor
 * and while it is over something that matches `ignore`.
 */
export function useCursorDepth(ignore) {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const now = { x: 0, y: 0 };
    let target = { x: 0, y: 0 };
    let frame = 0;
    let previous = 0;

    function step(time) {
      const share = 1 - Math.exp(-(time - previous) / 110);
      previous = time;
      let moving = false;
      for (const axis of ["x", "y"]) {
        const rest = target[axis] - now[axis];
        now[axis] = Math.abs(rest) < 0.002 ? target[axis] : now[axis] + rest * share;
        if (now[axis] !== target[axis]) moving = true;
        node.style.setProperty(`--${axis}`, now[axis].toFixed(4));
      }
      frame = moving ? requestAnimationFrame(step) : 0;
    }

    function follow(next) {
      target = next;
      if (frame) return;
      previous = performance.now();
      frame = requestAnimationFrame(step);
    }

    function handleMove(event) {
      if (event.pointerType === "touch") return;
      if (ignore && event.target.closest?.(ignore)) {
        follow({ x: 0, y: 0 });
        return;
      }
      const box = node.getBoundingClientRect();
      const place = (value) => Math.max(-1, Math.min(1, value * 2 - 1));
      follow({ x: place((event.clientX - box.left) / box.width), y: place((event.clientY - box.top) / box.height) });
    }

    const handleLeave = () => follow({ x: 0, y: 0 });
    node.addEventListener("pointermove", handleMove);
    node.addEventListener("pointerleave", handleLeave);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", handleMove);
      node.removeEventListener("pointerleave", handleLeave);
    };
  }, [ignore]);

  return ref;
}
