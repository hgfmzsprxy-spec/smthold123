// Paint server for icons; referenced from globals.css as --brand-paint. Coordinates match the 24px icon grid.
export default function BrandGradientDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <linearGradient id="brand-gradient" gradientUnits="userSpaceOnUse" x1="2" y1="0" x2="22" y2="0">
          <stop offset="0" stopColor="#7c6fb2" />
          <stop offset="1" stopColor="#8bb4dd" />
        </linearGradient>
      </defs>
    </svg>
  );
}
