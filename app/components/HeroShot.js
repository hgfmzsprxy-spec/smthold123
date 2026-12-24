"use client";

import { useEffect, useRef } from "react";
import { createSoldier, getMuzzleOffset, getPose } from "./heroSoldier";

// The hero banner artwork (layers in /images/hero) with a gunshot effect on top: muzzle flash,
// a bullet flying out through the left edge, smoke, and a soldier who breathes and takes the recoil.
// Every position below is in pixels of the 2560 x 1034 artwork, so it follows it at any banner size.
// If the banner artwork changes, update MUZZLE and AIM.
const ART = { width: 2560, height: 1034 };
const MUZZLE = { x: 1134, y: 330 };
const AIM = { x: -0.9945, y: -0.1046 };

const FIRST_SHOT_MS = 1400;
const SHOT_EVERY_MS = 6500;
const FLIGHT = 0.415; // seconds the bullet needs to reach the edge of the banner
const FLASH = 0.15;
const WAKE_LENGTH = 420;
const BULLET = { length: 78, radius: 10.5 };

const rand = (min, max) => min + Math.random() * (max - min);
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

// Soft, uneven puffs. Drawing a few pre-rendered sprites is far cheaper than blurring every frame.
function createSmokeSprites() {
  return Array.from({ length: 4 }, () => {
    const size = 160;
    const sprite = document.createElement("canvas");
    sprite.width = size;
    sprite.height = size;
    const ctx = sprite.getContext("2d");
    for (let i = 0; i < 34; i += 1) {
      const angle = rand(0, Math.PI * 2);
      const distance = Math.sqrt(Math.random()) * size * 0.24;
      const x = size / 2 + Math.cos(angle) * distance;
      const y = size / 2 + Math.sin(angle) * distance;
      const radius = rand(size * 0.14, size * 0.26);
      const blob = ctx.createRadialGradient(x, y, 0, x, y, radius);
      blob.addColorStop(0, "rgba(206, 211, 240, 0.12)");
      blob.addColorStop(1, "rgba(206, 211, 240, 0)");
      ctx.fillStyle = blob;
      ctx.fillRect(0, 0, size, size);
    }
    return sprite;
  });
}

function createPuff(options) {
  return {
    born: 0,
    x: MUZZLE.x,
    y: MUZZLE.y,
    vx: 0,
    vy: 0,
    drag: 3.2,
    rise: -30,
    sway: 0,
    phase: rand(0, Math.PI * 2),
    from: 16,
    to: 100,
    life: 2,
    alpha: 0.3,
    spin: rand(-0.5, 0.5),
    sprite: Math.floor(rand(0, 4)),
    ...options,
  };
}

function createShot(distance, startedAt, offset) {
  const puffs = [];

  // Gas pushed out of the barrel together with the bullet. It hangs in the air for a while and hardly drifts up.
  for (let i = 0; i < 18; i += 1) {
    const speed = rand(200, 1560);
    const spread = rand(-0.2, 0.2);
    puffs.push(createPuff({
      born: rand(0, 0.06),
      vx: (AIM.x - AIM.y * spread) * speed,
      vy: (AIM.y + AIM.x * spread) * speed,
      rise: rand(-9, -2),
      from: rand(16, 30),
      to: rand(130, 240),
      life: rand(1.6, 3),
      alpha: rand(0.32, 0.6),
    }));
  }

  // Side vents of the muzzle brake.
  for (let i = 0; i < 8; i += 1) {
    const side = i % 2 ? 1 : -1;
    puffs.push(createPuff({
      born: rand(0, 0.05),
      x: MUZZLE.x + rand(8, 40),
      y: MUZZLE.y + side * 14,
      vx: rand(-140, 30),
      vy: side * rand(90, 220),
      drag: 7,
      rise: rand(-7, -1),
      from: rand(10, 18),
      to: rand(80, 140),
      life: rand(1.3, 2.4),
      alpha: rand(0.25, 0.42),
    }));
  }

  // Thin smoke that keeps curling up from the hot barrel.
  for (let i = 0; i < 44; i += 1) {
    const born = 0.18 + i * 0.066;
    puffs.push(createPuff({
      born,
      x: MUZZLE.x + rand(-3, 5),
      y: MUZZLE.y - 6,
      vx: rand(-34, -14),
      vy: -30,
      drag: 1.4,
      rise: rand(-78, -58),
      sway: 13,
      phase: born * 3.4,
      from: 9,
      to: rand(56, 88),
      life: rand(1.9, 2.7),
      alpha: 0.6 * (1 - i / 50),
    }));
  }

  // Vapour left along the bullet's path.
  for (let s = 60; s < distance; s += 18) {
    puffs.push(createPuff({
      born: (s / distance) * FLIGHT,
      x: MUZZLE.x + AIM.x * s,
      y: MUZZLE.y + AIM.y * s,
      vx: rand(-60, -20),
      vy: rand(-8, 8),
      rise: rand(-4, 0),
      from: 11,
      to: rand(34, 62),
      life: rand(1.1, 2.1),
      alpha: rand(0.16, 0.28),
    }));
  }

  const sparks = Array.from({ length: 14 }, () => {
    const speed = rand(500, 1500);
    const spread = rand(-0.42, 0.42);
    return {
      vx: (AIM.x - AIM.y * spread) * speed,
      vy: (AIM.y + AIM.x * spread) * speed,
      life: rand(0.18, 0.42),
      width: rand(1.4, 3),
    };
  });

  const flames = [
    [0, rand(210, 260), 30],
    [rand(0.2, 0.32), rand(110, 150), 20],
    [rand(-0.32, -0.2), rand(110, 150), 20],
    [rand(0.95, 1.2), rand(65, 95), 15],
    [rand(-1.2, -0.95), rand(65, 95), 15],
  ];

  const end = Math.max(...puffs.map((puff) => puff.born + puff.life));
  return { puffs, sparks, flames, distance, end, startedAt, offset };
}

function glow(ctx, x, y, radius, alpha, rgb = "145, 157, 218") {
  if (alpha <= 0) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  gradient.addColorStop(0.35, `rgba(${rgb}, ${alpha * 0.38})`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawSmoke(ctx, sprites, shot, time) {
  for (const puff of shot.puffs) {
    const age = time - puff.born;
    if (age <= 0 || age >= puff.life) continue;
    const progress = age / puff.life;
    const travel = (1 - Math.exp(-puff.drag * age)) / puff.drag;
    const x = puff.x + puff.vx * travel + Math.sin(puff.phase + age * 2.6) * puff.sway * progress * 2;
    const y = puff.y + puff.vy * travel + puff.rise * age;
    const size = (puff.from + (puff.to - puff.from) * (1 - (1 - progress) ** 2)) * 2;
    ctx.save();
    ctx.globalAlpha = puff.alpha * clamp(age / 0.07) * (1 - progress) ** 1.5;
    ctx.translate(x, y);
    ctx.rotate(puff.phase + puff.spin * age);
    ctx.drawImage(sprites[puff.sprite], -size / 2, -size / 2, size, size);
    ctx.restore();
  }
}

function drawFlash(ctx, shot, time) {
  if (time >= FLASH * 2) return;
  const after = (1 - time / (FLASH * 2)) ** 2;
  glow(ctx, MUZZLE.x, MUZZLE.y, 380, 0.5 * after);
  glow(ctx, MUZZLE.x + 90, MUZZLE.y + 8, 170, 0.34 * after, "214, 219, 255"); // light falling back on the rifle
  if (time >= FLASH) return;

  const power = (1 - time / FLASH) ** 0.8;
  const aim = Math.atan2(AIM.y, AIM.x);
  for (const [angle, length, width] of shot.flames) {
    const reach = length * (0.55 + 0.45 * power);
    ctx.save();
    ctx.translate(MUZZLE.x, MUZZLE.y);
    ctx.rotate(aim + angle);
    for (const [scale, alpha] of [[1.7, 0.28], [1, 0.75], [0.45, 1]]) {
      const flame = ctx.createLinearGradient(0, 0, reach, 0);
      flame.addColorStop(0, `rgba(255, 255, 255, ${alpha * power})`);
      flame.addColorStop(0.35, `rgba(196, 204, 255, ${alpha * 0.8 * power})`);
      flame.addColorStop(1, "rgba(145, 157, 218, 0)");
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.quadraticCurveTo(reach * 0.28, -width * scale, reach, 0);
      ctx.quadraticCurveTo(reach * 0.28, width * scale, -4, 0);
      ctx.fill();
    }
    ctx.restore();
  }
  glow(ctx, MUZZLE.x - 6, MUZZLE.y, 74, power, "255, 255, 255");
}

function drawSparks(ctx, shot, time) {
  ctx.lineCap = "round";
  for (const spark of shot.sparks) {
    if (time >= spark.life) continue;
    const position = (at) => {
      const travel = (1 - Math.exp(-3.4 * at)) / 3.4;
      return [MUZZLE.x + spark.vx * travel, MUZZLE.y + spark.vy * travel + 420 * at * at];
    };
    ctx.strokeStyle = `rgba(226, 230, 255, ${(1 - time / spark.life) * 0.9})`;
    ctx.lineWidth = spark.width;
    ctx.beginPath();
    ctx.moveTo(...position(Math.max(0, time - 0.022)));
    ctx.lineTo(...position(time));
    ctx.stroke();
  }
}

// Outline of a rifle bullet flying towards +x, with its tip at x = 0.
function traceBullet(ctx) {
  const { length, radius } = BULLET;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-length * 0.16, -radius * 0.5, -length * 0.36, -radius, -length * 0.54, -radius);
  ctx.lineTo(-length * 0.86, -radius);
  ctx.lineTo(-length, -radius * 0.74);
  ctx.lineTo(-length, radius * 0.74);
  ctx.lineTo(-length * 0.86, radius);
  ctx.lineTo(-length * 0.54, radius);
  ctx.bezierCurveTo(-length * 0.36, radius, -length * 0.16, radius * 0.5, 0, 0);
  ctx.closePath();
}

function drawBullet(ctx, shot, time) {
  const { length, radius } = BULLET;
  const head = (time / FLIGHT) * shot.distance;
  if (head - WAKE_LENGTH > shot.distance) return;

  ctx.save();
  ctx.translate(MUZZLE.x, MUZZLE.y);
  ctx.rotate(Math.atan2(AIM.y, AIM.x));
  // The bullet appears from inside the barrel instead of popping up in front of it.
  ctx.beginPath();
  ctx.rect(0, -200, shot.distance + 400, 400);
  ctx.clip();
  ctx.translate(head, 0);

  // Disturbed air: a thin wake and two faint shock lines, no glow.
  const wake = ctx.createLinearGradient(-WAKE_LENGTH, 0, -length, 0);
  wake.addColorStop(0, "rgba(214, 217, 232, 0)");
  wake.addColorStop(1, "rgba(226, 228, 240, 0.34)");
  ctx.fillStyle = wake;
  ctx.beginPath();
  ctx.moveTo(-WAKE_LENGTH, 0);
  ctx.lineTo(-length, -radius * 0.62);
  ctx.lineTo(-length, radius * 0.62);
  ctx.fill();
  for (const side of [-1, 1]) {
    const shock = ctx.createLinearGradient(0, 0, -96, 0);
    shock.addColorStop(0, "rgba(235, 237, 248, 0.42)");
    shock.addColorStop(1, "rgba(235, 237, 248, 0)");
    ctx.strokeStyle = shock;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(-96, side * 40);
    ctx.stroke();
  }

  // Motion blur: fading copies right behind the bullet.
  for (const [offset, alpha] of [[-30, 0.12], [-15, 0.24]]) {
    ctx.save();
    ctx.translate(offset, 0);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "#a8693c";
    traceBullet(ctx);
    ctx.fill();
    ctx.restore();
  }

  // Copper jacket. The canvas is turned towards the target, so +y is the lit, upper side.
  const jacket = ctx.createLinearGradient(0, -radius, 0, radius);
  jacket.addColorStop(0, "#2b1710");
  jacket.addColorStop(0.28, "#7a4527");
  jacket.addColorStop(0.55, "#c98350");
  jacket.addColorStop(0.74, "#ffe6c4");
  jacket.addColorStop(0.86, "#d99a66");
  jacket.addColorStop(1, "#6d3d24");
  traceBullet(ctx);
  ctx.fillStyle = jacket;
  ctx.fill();
  ctx.save();
  ctx.clip();

  // Darker lead tip, crimp groove and base.
  const tip = ctx.createLinearGradient(-length * 0.2, 0, 0, 0);
  tip.addColorStop(0, "rgba(52, 54, 66, 0)");
  tip.addColorStop(0.5, "rgba(52, 54, 66, 0.78)");
  tip.addColorStop(1, "rgba(98, 101, 118, 0.95)");
  ctx.fillStyle = tip;
  ctx.fillRect(-length * 0.2, -radius, length * 0.2, radius * 2);
  ctx.fillStyle = "rgba(30, 15, 9, 0.72)";
  ctx.fillRect(-length * 0.69, -radius, 3.4, radius * 2);
  ctx.fillStyle = "rgba(255, 226, 190, 0.4)";
  ctx.fillRect(-length * 0.69 + 3.4, -radius, 1.4, radius * 2);
  ctx.fillStyle = "rgba(24, 12, 8, 0.45)";
  ctx.fillRect(-length, -radius, length * 0.14, radius * 2);

  // Rifling marks sliding across the jacket make the spin visible.
  ctx.strokeStyle = "rgba(48, 24, 14, 0.5)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i += 1) {
    const turn = ((time * 9 + i / 4) % 1) * 2 - 1;
    ctx.beginPath();
    ctx.moveTo(-length * 0.86, turn * radius * 1.5 - 4);
    ctx.lineTo(-length * 0.5, turn * radius * 1.5 + 4);
    ctx.stroke();
  }
  ctx.restore();

  traceBullet(ctx);
  ctx.strokeStyle = "rgba(20, 11, 8, 0.75)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

export default function HeroShot() {
  const canvasRef = useRef(null);
  const soldierImageRef = useRef(null);
  const soldierCanvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return undefined;

    // With reduced motion the banner stays a still picture.
    const automatic = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sprites = createSmokeSprites();
    let view = null;
    let shots = [];
    let soldier = null;
    let disposed = false;
    let frame = 0;
    let timer = 0;
    let onScreen = false;

    // Same maths as `background-size: cover`, so the effect stays glued to the barrel.
    function measure() {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const position = getComputedStyle(canvas.parentElement).backgroundPositionX.split(",").pop();
      const align = position.includes("%") ? Number.parseFloat(position) / 100 : 0.5;
      const scale = Math.max(width / ART.width, height / ART.height);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      view = {
        scale: scale * ratio,
        x: (width - ART.width * scale) * align * ratio,
        y: ((height - ART.height * scale) / 2) * ratio,
      };
    }

    function clear() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    const ageOf = (shot, now) => Math.max(0, now - shot.startedAt) / 1000;
    const poseAt = (now) => getPose(now / 1000, shots.map((shot) => ageOf(shot, now)));

    function draw(now) {
      const place = (shot) => {
        ctx.setTransform(
          view.scale, 0, 0, view.scale,
          view.x + shot.offset.x * view.scale,
          view.y + shot.offset.y * view.scale,
        );
        return ageOf(shot, now);
      };

      if (shots.length) {
        clear();
        shots = shots.filter((shot) => ageOf(shot, now) < shot.end);
        for (const shot of shots) drawSmoke(ctx, sprites, shot, place(shot));
        for (const shot of shots) drawBullet(ctx, shot, place(shot));
        ctx.globalCompositeOperation = "lighter";
        for (const shot of shots) {
          const time = place(shot);
          drawSparks(ctx, shot, time);
          drawFlash(ctx, shot, time);
        }
        ctx.globalCompositeOperation = "source-over";
      }

      const breathing = Boolean(soldier) && onScreen && !document.hidden;
      if (breathing) soldier.draw(poseAt(now));
      frame = breathing || shots.length ? requestAnimationFrame(draw) : 0;
    }

    function wake() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    // The still picture is swapped for the animated one only after it has been drawn once.
    async function wakeSoldier() {
      const image = soldierImageRef.current;
      const layer = soldierCanvasRef.current;
      try {
        await image.decode();
        if (disposed) return;
        soldier = createSoldier(layer, image);
      } catch {
        return; // keep the still picture
      }
      if (!soldier) return;
      soldier.resize();
      soldier.draw(poseAt(performance.now()));
      image.style.visibility = "hidden";
      layer.style.visibility = "visible";
      layer.addEventListener("webglcontextlost", sleepSoldier);
      wake();
    }

    function sleepSoldier() {
      soldier = null;
      if (soldierImageRef.current) soldierImageRef.current.style.visibility = "";
      if (soldierCanvasRef.current) soldierCanvasRef.current.style.visibility = "";
    }

    function fire() {
      timer = window.setTimeout(fire, SHOT_EVERY_MS);
      if (!view) measure();
      if (!view) return;

      const now = performance.now();
      const leftEdge = Math.max(0, -view.x / view.scale);
      const offset = soldier ? getMuzzleOffset(poseAt(now), MUZZLE) : { x: 0, y: 0 };
      shots.push(createShot((MUZZLE.x + offset.x - leftEdge) / -AIM.x, now, offset));
      wake();
    }

    // Nothing runs while the banner is scrolled away or the tab is in the background.
    function sync() {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = 0;
      shots = [];
      clear();
      if (!onScreen || document.hidden) return;
      if (soldier) wake();
      if (automatic) timer = window.setTimeout(fire, FIRST_SHOT_MS);
    }

    const resizeObserver = new ResizeObserver(() => {
      measure();
      if (!soldier) return;
      soldier.resize();
      soldier.draw(poseAt(performance.now()));
    });
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === onScreen) return;
      onScreen = entry.isIntersecting;
      sync();
    }, { threshold: 0.25 });

    resizeObserver.observe(canvas);
    visibilityObserver.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    if (automatic) wakeSoldier();
    const soldierLayer = soldierCanvasRef.current;

    return () => {
      disposed = true;
      soldierLayer?.removeEventListener("webglcontextlost", sleepSoldier);
      sleepSoldier();
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <>
      <div className="hero-stage" aria-hidden="true">
        <img ref={soldierImageRef} className="hero-stage-soldier" src="/images/hero/soldier.webp" alt="" draggable={false} />
        <canvas ref={soldierCanvasRef} className="hero-stage-soldier hero-stage-live" />
        <img className="hero-stage-front" src="/images/hero/front.webp" alt="" draggable={false} />
      </div>
      <canvas ref={canvasRef} className="hero-shot" aria-hidden="true" />
    </>
  );
}
