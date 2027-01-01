"use client";

import { memo, useEffect, useRef, useState } from "react";

const listeners = new Set();
let timer = 0;

/** Calls `listener` every second. All listeners share one timer, which only runs while there are any. */
function everySecond(listener) {
  listeners.add(listener);
  if (!timer) timer = window.setInterval(() => listeners.forEach((call) => call()), 1000);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.clearInterval(timer);
    timer = 0;
  };
}

/** Text that depends on the time, such as what is left of a license. Only this text is drawn again when it changes. */
export function LiveText({ read }) {
  const [, redraw] = useState(0);
  const text = read();
  const shown = useRef(null);

  useEffect(() => {
    shown.current = { read, text };
  });
  useEffect(
    () =>
      everySecond(() => {
        if (shown.current.read() !== shown.current.text) redraw((count) => count + 1);
      }),
    []
  );

  return text;
}

/**
 * A part of a page that is only drawn again when a value in `watch` changes. `children` is a function. What it calls on a
 * click should come from a ref, since it is not renewed with every draw of the page.
 */
export const Still = memo(
  function Still({ children }) {
    return children();
  },
  (before, after) => before.watch.length === after.watch.length && before.watch.every((value, index) => Object.is(value, after.watch[index]))
);
