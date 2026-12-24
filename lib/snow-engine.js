/**
 * Falling snow on a canvas. Starting it twice on the same canvas returns the snow that is already falling.
 *
 * FirstPaintScript copies the source of this function into the page, so that it snows before React runs.
 * It must therefore not use anything from outside of itself.
 */
export function startSnow(canvas) {
  // One flake per this many square pixels of the window.
  const AREA_PER_FLAKE = 14500;
  const SPRITE_SIZE = 32;
  // Loose bits of snow knocked off the product cards, in window coordinates.
  const MAX_BITS = 180;
  const BIT_GRAVITY = 260;

  if (canvas.snow) return canvas.snow;
  const context = canvas.getContext("2d");
  if (!context || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;

  const sprite = createSprite();
  let width = 0;
  let height = 0;
  let flakes = [];
  let bits = [];
  let previous = 0;

  function createSprite() {
    const image = document.createElement("canvas");
    image.width = SPRITE_SIZE;
    image.height = SPRITE_SIZE;
    const brush = image.getContext("2d");
    const half = SPRITE_SIZE / 2;
    const glow = brush.createRadialGradient(half, half, 0, half, half, half);
    glow.addColorStop(0, "rgba(255, 255, 255, 1)");
    glow.addColorStop(0.4, "rgba(255, 255, 255, 0.85)");
    glow.addColorStop(1, "rgba(255, 255, 255, 0)");
    brush.fillStyle = glow;
    brush.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return image;
  }

  function createFlake() {
    // Depth: small flakes are far away, so they are also slower and fainter.
    const depth = Math.random() ** 1.7;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.9 + depth * 2.3,
      speed: 16 + depth * 32,
      alpha: 0.2 + depth * 0.6,
      drift: (Math.random() - 0.4) * 10,
      sway: 4 + Math.random() * 10,
      swaySpeed: 0.3 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
    };
  }

  function resize() {
    const scaleX = width ? canvas.clientWidth / width : 1;
    const scaleY = height ? canvas.clientHeight / height : 1;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    flakes.length = Math.min(flakes.length, Math.round((width * height) / AREA_PER_FLAKE));
    for (const flake of flakes) {
      flake.x *= scaleX;
      flake.y *= scaleY;
    }
    while (flakes.length < Math.round((width * height) / AREA_PER_FLAKE)) flakes.push(createFlake());
  }

  function draw(now) {
    // The clamp keeps flakes from jumping after the tab was in the background.
    const delta = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
    previous = now;
    context.clearRect(0, 0, width, height);

    for (const flake of flakes) {
      flake.phase += flake.swaySpeed * delta;
      flake.x += (flake.drift + Math.cos(flake.phase) * flake.sway) * delta;
      flake.y += flake.speed * delta;

      if (flake.y > height + 6) {
        flake.y = -6;
        flake.x = Math.random() * width;
      }
      if (flake.x > width + 6) flake.x = -6;
      else if (flake.x < -6) flake.x = width + 6;

      const size = flake.radius * 2;
      context.globalAlpha = flake.alpha;
      context.drawImage(sprite, flake.x - flake.radius, flake.y - flake.radius, size, size);
    }

    for (const bit of bits) {
      bit.left -= delta;
      bit.vy += BIT_GRAVITY * delta;
      bit.x += bit.vx * delta;
      bit.y += bit.vy * delta;
      context.globalAlpha = Math.max(0, Math.min(1, (bit.left / bit.life) * 1.6)) * 0.95;
      context.drawImage(sprite, bit.x - bit.radius, bit.y - bit.radius, bit.radius * 2, bit.radius * 2);
    }
    bits = bits.filter((bit) => bit.left > 0);

    frame = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  let frame = requestAnimationFrame(draw);

  canvas.snow = {
    /** Throws bits of snow up from a point; `push` is the horizontal speed of the cursor in px/s. */
    throwBits(x, y, count, push) {
      const side = Math.max(-140, Math.min(140, push * 0.12));
      for (let i = 0; i < count && bits.length < MAX_BITS; i += 1) {
        const life = 0.7 + Math.random() * 0.8;
        bits.push({
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 8,
          vx: side + (Math.random() - 0.5) * 90,
          vy: -40 - Math.random() * 110,
          radius: 1 + Math.random() * 1.7,
          life,
          left: life,
        });
      }
    },
    stop() {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      canvas.snow = null;
    },
  };
  return canvas.snow;
}
