"use client";

import { useEffect, useRef } from "react";
import { formatGiftEnd } from "../../lib/packs-config";
import styles from "./PackCard.module.css";

const MAX_TILT = 17;
const EDGE_LAYERS = [1, 2, 3, 4, 5, 6];

// Fixed positions, so the sky does not change between renders.
const STARS = Array.from({ length: 46 }, (_, i) => {
  const at = (n) => ((Math.sin((i + 1) * n) * 43758.5453) % 1 + 1) % 1;
  return { x: at(12.9898) * 100, y: at(78.233) * 142, r: 0.16 + at(39.425) * 0.42, o: 0.25 + at(94.673) * 0.7 };
});
const SPARKS = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.21;
  const reach = 0.62 + ((i * 7) % 10) / 16;
  return { "--dx": `${Math.cos(angle) * reach * 100}%`, "--dy": `${Math.sin(angle) * reach * 78}%`, "--delay": `${(i % 5) * 45}ms`, "--size": `${5 + ((i * 5) % 7)}px` };
});

/** The prize: a thick card that tilts towards the cursor and drifts gently on its own. */
export default function PackCard({ pack, isOut }) {
  const sceneRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!isOut) return undefined;

    const card = cardRef.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const goal = { x: 0, y: 0, light: 0 };
    const tilt = { x: 0, y: 0, light: 0 };
    let frame = 0;

    const onMove = (event) => {
      const box = sceneRef.current.getBoundingClientRect();
      const x = (event.clientX - (box.left + box.width / 2)) / (box.width * 0.9);
      const y = (event.clientY - (box.top + box.height / 2)) / (box.height * 0.75);
      const isNear = Math.abs(x) < 1.25 && Math.abs(y) < 1.1;
      goal.x = isNear ? Math.max(-1, Math.min(1, x)) : 0;
      goal.y = isNear ? Math.max(-1, Math.min(1, y)) : 0;
      goal.light = isNear ? 1 : 0;
    };

    const draw = (time) => {
      const drift = calm ? 0 : 1 - tilt.light;
      tilt.x += (goal.x - tilt.x) * 0.1;
      tilt.y += (goal.y - tilt.y) * 0.1;
      tilt.light += (goal.light - tilt.light) * 0.06;
      const x = tilt.x + drift * Math.sin(time / 1500) * 0.55;
      const y = tilt.y + drift * Math.cos(time / 2100) * 0.3;
      card.style.setProperty("--ry", `${(x * MAX_TILT).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${(-y * MAX_TILT).toFixed(2)}deg`);
      card.style.setProperty("--px", x.toFixed(3));
      card.style.setProperty("--py", y.toFixed(3));
      frame = requestAnimationFrame(draw);
    };

    window.addEventListener("pointermove", onMove);
    frame = requestAnimationFrame(draw);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [isOut]);

  return (
    <div ref={sceneRef} className={styles.scene} data-out={isOut || undefined}>
      <div className={styles.rays} aria-hidden="true" />
      <div className={styles.sparks} aria-hidden="true">
        {SPARKS.map((style, index) => (
          <i key={index} style={style} />
        ))}
      </div>

      <div className={styles.flight}>
        <div ref={cardRef} className={styles.card}>
          <div className={`${styles.side} ${styles.back}`} aria-hidden="true">
            <img src="/images/packs/ghost.svg" alt="" draggable={false} />
          </div>
          {EDGE_LAYERS.map((layer) => (
            <span key={layer} className={styles.edge} style={{ "--layer": layer }} aria-hidden="true" />
          ))}

          <div className={`${styles.side} ${styles.front}`}>
            <svg className={styles.sky} viewBox="0 0 100 142" preserveAspectRatio="none" aria-hidden="true">
              {STARS.map((star, index) => (
                <circle key={index} cx={star.x} cy={star.y} r={star.r} opacity={star.o} />
              ))}
            </svg>
            <div className={styles.holo} aria-hidden="true" />

            <div className={styles.top}>
              <span className={styles.rarity}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M10 0C10.6 6.6 13.4 9.4 20 10C13.4 10.6 10.6 13.4 10 20C9.4 13.4 6.6 10.6 0 10C6.6 9.4 9.4 6.6 10 0Z" />
                </svg>
                {pack.rarity}
              </span>
              <img src="/images/packs/ghost.svg" alt="" draggable={false} />
            </div>

            <div className={styles.object}>
              <img src={`/images/packs/${pack.prizeId}.webp`} alt="" draggable={false} />
            </div>

            <div className={styles.text}>
              <h2>{pack.title}</h2>
              <p>{pack.license ? `${pack.license.product} · ${pack.license.variant}` : `${pack.percent}% off your next order`}</p>
            </div>
            <div className={styles.foot}>
              <span>Expires on</span>
              <span>{formatGiftEnd(pack.expiresAt)}</span>
            </div>
            <div className={styles.glare} aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
