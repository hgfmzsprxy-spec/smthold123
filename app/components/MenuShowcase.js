"use client";

import { Eye, EyeOff, GripVertical, Maximize2, Minimize2 } from "lucide-react";
import { Geist } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { CALL_OF_DUTY_SHOWCASE_ID, CALL_OF_DUTY_SHOWCASE_START } from "../../lib/showcase-videos";
import { useCursorDepth } from "../../lib/use-cursor-depth";
import GameMenu from "./GameMenu";
import { GAMES } from "./game-menus";
import styles from "./MenuShowcase.module.css";
import SnowCap from "./SnowCap";

// The font of the real menu.
const geist = Geist({ subsets: ["latin"] });

/** What the crosshair options of a menu look like, in the middle of the film. */
function Crosshair({ values }) {
  const { crosshairType: type, crosshairLength: length, crosshairWidth: width, crosshairGap: gap } = values;
  const outline = (values.crosshairOutlineWidth ?? 1) * 2;
  const outlineColor = values.crosshairOutlineColor0 ?? "#000000";
  const hasDot = values.crosshairDot || type.includes("Dot");
  const dotSize = values.crosshairDotSize ?? Math.max(width / 2, 0.75);
  const arm = `M0 ${gap}V${gap + length}`;
  const turns = type === "T-Shape" || values.crosshairT ? [0, 90, 270] : [0, 90, 180, 270];
  let shape = null;
  if (type === "Circle") shape = <circle r={gap + length} />;
  else if (type !== "Dot") shape = turns.map((turn) => <path key={turn} d={arm} transform={`rotate(${turn})`} />);
  return (
    <svg className={styles.crosshair} viewBox="-70 -70 140 140" style={{ opacity: values.crosshairAlpha ?? 1 }} aria-hidden="true">
      {values.crosshairOutline ? (
        <g stroke={outlineColor} strokeWidth={width + outline}>
          {shape}
          {hasDot ? <circle r={dotSize + outline / 2} fill={outlineColor} stroke="none" /> : null}
        </g>
      ) : null}
      <g stroke={values.crosshairColor0} strokeWidth={width}>
        {shape}
        {hasDot ? <circle r={dotSize} fill={values.crosshairDotColor0 ?? values.crosshairColor0} stroke="none" /> : null}
      </g>
    </svg>
  );
}

/** Draws the aim circle and the crosshair. The films already show the first settings, so there only once these change. */
function Overlay({ values, game }) {
  const { start, picture, fovUnit = 1 } = game;
  const isChanged = (word) => picture || Object.keys(values).some((key) => key.toLowerCase().includes(word) && values[key] !== start[key]);
  return (
    <>
      {isChanged("fov") && (values.showFov || values.fillFov) ? (
        <i
          className={styles.fov}
          style={{
            "--size": values.fovSize * fovUnit,
            "--ring": values.showFov ? values.showFovColor0 : "transparent",
            "--fill": values.fillFov ? values.fillFovColor0 : "transparent",
          }}
        />
      ) : null}
      {isChanged("crosshair") && values.crosshair ? <Crosshair values={values} /> : null}
    </>
  );
}

/** A film from a link (see `film` in game-menus). It loads when it is first played. */
function LinkedFilm({ film: { src, spare, poster }, name, isPlaying }) {
  const ref = useRef(null);

  useEffect(() => {
    const video = ref.current;
    if (!isPlaying) {
      video.pause();
      return undefined;
    }
    const play = () => video.play().catch(() => {}); // Without permission to play the poster stays.
    const handleError = () => {
      if (video.src.endsWith(spare)) return;
      video.src = spare;
      play();
    };
    video.addEventListener("error", handleError);
    if (!video.src) video.src = src;
    play();
    return () => video.removeEventListener("error", handleError);
  }, [src, spare, isPlaying]);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster={poster}
      aria-label={`${name} running in a match`}
    />
  );
}

// YouTube shows a pause button in the middle for a few seconds after every start.
const YOUTUBE_SETTLE_MS = 4700;

/**
 * The Call of Duty film from YouTube, as a picture without a player around it. The player is taller than the film,
 * so its title and logo lie outside the frame, and a cover with our logo hides every start.
 */
function YouTubeFilm({ videoId, start, title, logo, isPlaying }) {
  const frameRef = useRef(null);
  const wantsPlay = useRef(false);
  const [isClean, setIsClean] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    const options = "mute=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&playsinline=1&rel=0&enablejsapi=1";
    const address = `https://www.youtube-nocookie.com/embed/${videoId}?start=${start}&${options}&origin=${encodeURIComponent(window.location.origin)}`;
    let hello = 0;
    let settle = 0;
    let retry = 0;
    let isCovered = true;
    let isLoading = false;
    let hasPlayed = false;
    let duration = 0;
    const say = (message) => frame.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: "widget", ...message }), "*");

    function cover() {
      clearTimeout(settle);
      settle = 0;
      isCovered = true;
      setIsClean(false);
    }

    // A fresh player at the start second. Safer than winding back: near the end YouTube suggests other films.
    function load() {
      cover();
      clearTimeout(retry);
      isLoading = true;
      hasPlayed = false;
      duration = 0;
      // Unlike a new src, this leaves no step for the back button of the browser.
      frame.contentWindow.location.replace(address);
    }

    function handleMessage(event) {
      if (isLoading || event.source !== frame.contentWindow || typeof event.data !== "string") return;
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      clearInterval(hello);
      if (data.event === "onReady" && wantsPlay.current) say({ event: "command", func: "playVideo", args: [] });
      if (data.event === "onError") {
        // A film that played has only lost its connection; one that never did stays behind the cover.
        cover();
        if (hasPlayed) retry = setTimeout(load, 1500);
        return;
      }

      const info = data.info;
      if (!info || typeof info !== "object") return;
      const { playerState: state, currentTime = 0 } = info;
      if (info.duration) duration = info.duration;
      if (state === 1) {
        hasPlayed = true;
        if (isCovered && !settle) {
          settle = setTimeout(() => {
            isCovered = false;
            setIsClean(true);
          }, YOUTUBE_SETTLE_MS);
        }
      } else if (state === 2) {
        cover();
      }
      // 0 is the end, -1 a player that gave up.
      if (hasPlayed && (state === 0 || state === -1 || (duration > start && currentTime > duration - 1.2))) load();
    }

    // The player may not listen yet when its page has loaded, so this is repeated until it answers.
    const handleLoad = () => {
      isLoading = false;
      clearInterval(hello);
      hello = setInterval(() => say({ event: "listening" }), 250);
    };
    window.addEventListener("message", handleMessage);
    frame.addEventListener("load", handleLoad);
    load();
    return () => {
      clearTimeout(settle);
      clearTimeout(retry);
      clearInterval(hello);
      window.removeEventListener("message", handleMessage);
      frame.removeEventListener("load", handleLoad);
    };
  }, [videoId, start]);

  useEffect(() => {
    wantsPlay.current = isPlaying;
    const func = isPlaying ? "playVideo" : "pauseVideo";
    frameRef.current.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: "widget", event: "command", func, args: [] }), "*");
  }, [isPlaying]);

  return (
    <div className={styles.youtube} data-clean={isClean || undefined}>
      <iframe ref={frameRef} title={title} allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" tabIndex={-1} />
      <span>
        <img src={logo} alt="" draggable={false} />
        <i />
      </span>
    </div>
  );
}

/** A film or picture of the chosen game with a working copy of its menu on top. The menu can be hidden, moved and played with. */
export default function MenuShowcase() {
  const [gameId, setGameId] = useState(GAMES[0].id);
  const [opened, setOpened] = useState([GAMES[0].id]); // Games that were chosen or are about to be; each keeps its menu and film.
  const [allValues, setAllValues] = useState(() => Object.fromEntries(GAMES.map(({ id, start }) => [id, start])));
  const [isNear, setIsNear] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [isLarge, setIsLarge] = useState(false);
  const [place, setPlace] = useState({ x: 0, y: 0 }); // 0 to 1 of the free space around the menu
  const stageRef = useCursorDepth("[data-menu]");
  const boxRef = useRef(null);

  const game = GAMES.find(({ id }) => id === gameId);
  const openGame = (id) => setOpened((current) => (current.includes(id) ? current : [...current, id]));
  const setValues = (id, next) =>
    setAllValues((current) => ({ ...current, [id]: typeof next === "function" ? next(current[id]) : next }));

  // The films only play close to the screen.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsNear(entry.isIntersecting), { rootMargin: "300px 0px" });
    observer.observe(boxRef.current.closest("section"));
    return () => observer.disconnect();
  }, []);

  // On a phone the menu covers the whole film, so it starts hidden there.
  useEffect(() => {
    if (window.matchMedia("(max-width: 700px)").matches) setIsOpen(false);
  }, []);

  const move = (from, dx, dy) => {
    const area = boxRef.current.parentElement;
    const clamp = (value) => Math.max(0, Math.min(1, value));
    const freeX = area.clientWidth - boxRef.current.offsetWidth;
    const freeY = area.clientHeight - boxRef.current.offsetHeight;
    setPlace({ x: freeX > 0 ? clamp(from.x + dx / freeX) : 0, y: freeY > 0 ? clamp(from.y + dy / freeY) : 0 });
  };

  function handlePointerDown(event) {
    const handle = event.target.closest("[data-drag]");
    if (!handle || event.button !== 0 || event.target.closest("header button")) return;
    const start = { x: event.clientX, y: event.clientY };
    const from = place;
    handle.setPointerCapture(event.pointerId);
    const handleMove = (next) => move(from, next.clientX - start.x, next.clientY - start.y);
    const stop = () => {
      handle.removeEventListener("pointermove", handleMove);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.addEventListener("pointermove", handleMove);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  function handleGripKey(event) {
    const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
    if (!step) return;
    event.preventDefault();
    move(place, ...step);
  }

  return (
    <section className={styles.showcase} aria-label="Menu preview" data-reveal>
      <div className={styles.stage} ref={stageRef}>
        <div className={styles.screen}>
          {GAMES.filter(({ id, film }) => film && opened.includes(id)).map(({ id, name, film }) => (
            <div key={id} className={styles.film} hidden={id !== gameId}>
              <LinkedFilm film={film} name={name} isPlaying={isNear && gameId === id} />
            </div>
          ))}
          {opened.includes("call-of-duty") ? (
            <div className={styles.film} hidden={gameId !== "call-of-duty"}>
              <YouTubeFilm
                videoId={CALL_OF_DUTY_SHOWCASE_ID}
                start={CALL_OF_DUTY_SHOWCASE_START}
                title="Call of Duty running in a match"
                logo="/images/best-sellers/logos/call-of-duty.webp"
                isPlaying={isNear && gameId === "call-of-duty"}
              />
            </div>
          ) : null}
          {GAMES.filter(({ id, picture }) => picture && opened.includes(id)).map(({ id, name, picture }) => (
            <img key={id} className={styles.film} src={picture} alt={`${name} with the overlay on`} hidden={id !== gameId} draggable={false} />
          ))}
          <Overlay key={gameId} values={allValues[gameId]} game={game} />
          <div className={styles.area}>
            <div
              ref={boxRef}
              className={`${geist.className} ${styles.box}`}
              data-menu
              data-large={isLarge || undefined}
              style={{ "--left": place.x, "--top": place.y }}
              onPointerDown={handlePointerDown}
            >
              <div className={styles.toolbars}>
                <div className={styles.toolbar}>
                  <button type="button" data-drag aria-label="Move the menu" onKeyDown={handleGripKey}>
                    <GripVertical size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className={styles.resize}
                    aria-label={isLarge ? "Make the menu smaller" : "Make the menu larger"}
                    title={isLarge ? "Smaller" : "Larger"}
                    onClick={() => {
                      setIsLarge(!isLarge);
                      setIsOpen(true);
                    }}
                  >
                    {isLarge ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
                  </button>
                  <button type="button" aria-expanded={isOpen} aria-controls="menu-showcase" onClick={() => setIsOpen(!isOpen)}>
                    {isOpen ? <Eye size={17} aria-hidden="true" /> : <EyeOff size={17} aria-hidden="true" />}
                    In-game menu
                  </button>
                </div>
                <div className={`${styles.toolbar} ${styles.games}`} role="group" aria-label="Game">
                  {GAMES.map(({ id, name, icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={id === gameId}
                      aria-label={name}
                      title={name}
                      onPointerEnter={() => openGame(id)}
                      onFocus={() => openGame(id)}
                      onClick={() => {
                        openGame(id);
                        setGameId(id);
                      }}
                    >
                      <img src={icon} alt="" width={20} height={20} draggable={false} />
                      <span aria-hidden="true">{name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div id="menu-showcase" className={styles.panel} data-open={isOpen || undefined} inert={!isOpen}>
                {GAMES.filter(({ id }) => opened.includes(id)).map((item) => (
                  <div key={item.id} hidden={item.id !== gameId}>
                    <GameMenu
                      game={item}
                      values={allValues[item.id]}
                      setValues={(next) => setValues(item.id, next)}
                      onUnload={() => setIsOpen(false)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <SnowCap className={styles.snow} variant="screen" />
      </div>
    </section>
  );
}
