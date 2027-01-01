"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./PanelTheme.module.css";

const SMALLEST_DOT = 7;
const LARGEST_DOT = 13;
const ZOOM_STEP = 1.7;
const MAX_ZOOM = 9;

/** Keeps the visible part inside the map. `x` and `y` are its centre. */
function clampView({ zoom, x, y }, map) {
  const halfWidth = map.width / zoom / 2;
  const halfHeight = map.height / zoom / 2;
  return {
    zoom,
    x: Math.min(map.width - halfWidth, Math.max(halfWidth, x)),
    y: Math.min(map.height - halfHeight, Math.max(halfHeight, y)),
  };
}

/**
 * World map with the given countries highlighted: `rows` is [{ code, name, note, share }], share in percent.
 * Shapes: Natural Earth (public domain) via world-atlas (ISC), loaded only when the map is shown.
 */
export function WorldMap({ rows, label }) {
  const [map, setMap] = useState(null);
  const [activeCode, setActiveCode] = useState("");
  const [view, setView] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef(null);

  useEffect(() => {
    let isCurrent = true;
    import("../data/world-map.json")
      .then((module) => isCurrent && setMap(module.default))
      .catch(() => {
        // The list below the map has the same numbers.
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  if (!map) return <div className={styles.worldMap} aria-hidden="true" />;

  const byCode = new Map(rows.map((row) => [row.code, row]));
  const top = Math.max(...rows.map((row) => row.share), 1);
  // Smaller dots go on top, so close neighbours stay visible.
  const dots = map.countries
    .filter((country) => byCode.has(country.code))
    .map((country) => ({ ...country, row: byCode.get(country.code) }))
    .sort((a, b) => b.row.share - a.row.share);
  const active = isDragging ? null : dots.find((dot) => dot.code === activeCode);

  // The first step zooms in on the country with the most customers.
  const { zoom, x, y } = view || { zoom: 1, x: map.width / 2, y: map.height / 2 };
  const left = x - map.width / zoom / 2;
  const top0 = y - map.height / zoom / 2;
  const zoomBy = (factor) => {
    const next = Math.min(MAX_ZOOM, Math.max(1, zoom * factor));
    const focus = zoom === 1 && dots.length ? dots[0] : { x, y };
    setView(clampView({ zoom: next < 1.05 ? 1 : next, x: focus.x, y: focus.y }, map));
  };

  const drag = {
    onPointerDown(event) {
      if (zoom === 1 || event.button) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const unitsPerPixel = map.width / zoom / event.currentTarget.getBoundingClientRect().width;
      dragRef.current = { clientX: event.clientX, clientY: event.clientY, x, y, unitsPerPixel };
      setIsDragging(true);
    },
    onPointerMove(event) {
      const start = dragRef.current;
      if (!start) return;
      setView(
        clampView(
          {
            zoom,
            x: start.x - (event.clientX - start.clientX) * start.unitsPerPixel,
            y: start.y - (event.clientY - start.clientY) * start.unitsPerPixel,
          },
          map
        )
      );
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };
  function endDrag() {
    dragRef.current = null;
    setIsDragging(false);
  }
  const hover = (code) => ({ onMouseEnter: () => setActiveCode(code), onMouseLeave: () => setActiveCode("") });

  // Kept inside the frame when only an edge of the country is visible.
  const inFrame = (value) => Math.min(0.96, Math.max(0.04, value));
  const tip = active ? { x: inFrame(((active.x - left) * zoom) / map.width), y: inFrame(((active.y - top0) * zoom) / map.height) } : null;

  return (
    <div className={styles.worldMap}>
      <svg
        viewBox={`0 0 ${map.width} ${map.height}`}
        role="img"
        className={isDragging ? styles.worldMapDragging : zoom > 1 ? styles.worldMapZoomed : undefined}
        {...drag}
        aria-label={`${label}: ${rows.map((row) => `${row.name}, ${row.note}`).join("; ")}`}
      >
        <g style={{ transform: `translate(${-left * zoom}px, ${-top0 * zoom}px) scale(${zoom})` }}>
          {map.countries.map((country, index) => {
            if (!country.d) return null;
            const row = byCode.get(country.code);
            return row ? (
              <path
                key={country.code}
                d={country.d}
                className={styles.worldMapBuyer}
                style={{ fillOpacity: activeCode === country.code ? 1 : 0.4 + 0.5 * (row.share / top) }}
                {...hover(country.code)}
              />
            ) : (
              <path key={country.code || index} d={country.d} />
            );
          })}
          {dots.map((dot) => (
            <circle
              key={dot.code}
              cx={dot.x}
              cy={dot.y}
              // Dots keep their size on screen, so neighbours move apart when zooming in.
              r={(SMALLEST_DOT + (LARGEST_DOT - SMALLEST_DOT) * Math.sqrt(dot.row.share / top)) / zoom}
              {...hover(dot.code)}
            />
          ))}
        </g>
      </svg>
      {active ? (
        <div
          className={styles.taTooltip}
          style={{
            left: `${tip.x * 100}%`,
            top: `${tip.y * 100}%`,
            transform: `translate(${tip.x > 0.65 ? "calc(-100% - 12px)" : "12px"}, ${tip.y > 0.6 ? "-100%" : "0"})`,
          }}
        >
          <strong>{active.row.name}</strong>
          <span>{active.row.note}</span>
        </div>
      ) : null}
      <div className={styles.worldMapZoom}>
        <button type="button" aria-label="Zoom in" title="Zoom in" disabled={zoom >= MAX_ZOOM} onClick={() => zoomBy(ZOOM_STEP)}>
          <Plus size={14} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Zoom out" title="Zoom out" disabled={zoom === 1} onClick={() => zoomBy(1 / ZOOM_STEP)}>
          <Minus size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
