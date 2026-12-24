import styles from "./HeroLights.module.css";

// The string of lights in layers of the same size: the cable with every bulb off, then the lit bulbs of each colour.
const LAYERS = ["base", "red", "amber", "blue", "green"];

/**
 * Christmas lights along the bottom edge of the hero banner, with both ends hanging over its corners.
 * After the holidays, remove <HeroLights /> from HomeHero in Site.js.
 */
export default function HeroLights() {
  return (
    <span className={styles.lights} data-reveal aria-hidden="true">
      {LAYERS.map((layer) => (
        <picture key={layer}>
          <source media="(max-width: 767px)" srcSet={`/images/hero/lights/small-${layer}.webp`} />
          <img src={`/images/hero/lights/wide-${layer}.webp`} alt="" draggable={false} />
        </picture>
      ))}
    </span>
  );
}
