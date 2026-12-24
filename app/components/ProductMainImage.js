"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./ProductMainImage.module.css";

const SLIDE_MS = 5000;

export default function ProductMainImage({ images, paused = false }) {
  const [loaded, setLoaded] = useState([images[0].src]);
  const [broken, setBroken] = useState([]);
  // Images already in the DOM. They are added one ahead, so the page does not load the whole gallery at once.
  const [mounted, setMounted] = useState([images[0].src]);
  // `index` is the slide we want, `shown` the last one that finished loading.
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  const [lap, setLap] = useState(0);
  const [hovered, setHovered] = useState(false);

  function neighbour(step) {
    let target = index;
    do {
      target = (target + step + images.length) % images.length;
    } while (target !== index && broken.includes(images[target].src));
    return target;
  }

  const next = neighbour(1);
  const previous = neighbour(-1);
  const hasSlides = next !== index;
  const running = lap > 0 && !paused && hasSlides && shown === index;

  const currentSrc = images[index].src;
  const nextSrc = images[next].src;
  const previousSrc = images[previous].src;
  const currentLoaded = loaded.includes(currentSrc);
  const nextLoaded = loaded.includes(nextSrc);
  // Read when the countdown ends, so a finished download does not restart it.
  const nextLoadedRef = useRef(false);

  useEffect(() => {
    setLap(1);
  }, []);

  useEffect(() => {
    nextLoadedRef.current = nextLoaded;
  }, [nextLoaded]);

  useEffect(() => {
    const wanted = hovered ? [currentSrc, nextSrc, previousSrc] : [currentSrc, nextSrc];
    setMounted((sources) => {
      const missing = wanted.filter((src) => !sources.includes(src));
      return missing.length ? [...new Set([...sources, ...missing])] : sources;
    });
  }, [currentSrc, nextSrc, previousSrc, hovered]);

  useEffect(() => {
    if (currentLoaded) setShown(index);
  }, [currentLoaded, index]);

  useEffect(() => {
    if (!running) return undefined;

    const timer = setTimeout(() => {
      // A slide that is still loading gets another lap instead of showing up half-drawn.
      if (nextLoadedRef.current) setIndex(next);
      setLap((value) => value + 1);
    }, SLIDE_MS);

    return () => clearTimeout(timer);
  }, [lap, next, running]);

  function goTo(target) {
    setIndex(target);
    setLap((value) => value + 1);
  }

  function handleError(src, slideIndex) {
    setBroken((sources) => [...sources, src]);
    if (slideIndex === index) setIndex(shown);
  }

  return (
    <div
      className={`product-main-image ${styles.frame}`}
      style={{ "--slide-ms": `${SLIDE_MS}ms` }}
      onPointerEnter={() => setHovered(true)}
    >
      {images.map((image, slideIndex) =>
        mounted.includes(image.src) && !broken.includes(image.src) ? (
          <img
            key={image.src}
            className={`${styles.slide} ${slideIndex === shown ? styles.slideActive : ""}`}
            src={image.src}
            alt={slideIndex === shown ? image.alt : ""}
            onLoad={() => setLoaded((sources) => (sources.includes(image.src) ? sources : [...sources, image.src]))}
            onError={slideIndex > 0 ? () => handleError(image.src, slideIndex) : undefined}
          />
        ) : null
      )}
      {hasSlides ? (
        <>
          <span className={styles.timer} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle className={styles.track} cx="12" cy="12" r="9" />
              {running ? <circle key={lap} className={styles.ring} cx="12" cy="12" r="9" pathLength="1" /> : null}
            </svg>
          </span>
          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowPrevious}`}
            onClick={() => goTo(previous)}
            aria-label="Previous image"
          >
            <ChevronLeft size={36} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            className={`${styles.arrow} ${styles.arrowNext}`}
            onClick={() => goTo(next)}
            aria-label="Next image"
          >
            <ChevronRight size={36} strokeWidth={2.4} />
          </button>
        </>
      ) : null}
    </div>
  );
}
