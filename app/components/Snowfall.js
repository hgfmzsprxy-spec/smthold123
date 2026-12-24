"use client";

import { useEffect, useRef } from "react";
import { startSnow } from "../../lib/snow-engine";
import { useIsClient } from "../../lib/use-auth-user";
import styles from "./Snowfall.module.css";

let snow = null;

/** Throws bits of snow up from a point; `push` is the horizontal speed of the cursor in px/s. */
export function throwSnow(x, y, count, push = 0) {
  snow?.throwBits(x, y, count, push);
}

export default function Snowfall() {
  const canvasRef = useRef(null);
  const isClient = useIsClient();

  useEffect(() => {
    const own = startSnow(canvasRef.current);
    snow = own;
    return () => {
      own?.stop();
      if (snow === own) snow = null;
    };
  }, []);

  return (
    <>
      {/* Snow that is already falling has set the size of the canvas by itself. */}
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" suppressHydrationWarning />
      {/* After a refresh it already snows while the page is still loading, see FirstPaintScript. */}
      {isClient ? null : (
        <script dangerouslySetInnerHTML={{ __html: "window.startSnow&&startSnow(document.currentScript.previousElementSibling)" }} />
      )}
    </>
  );
}
