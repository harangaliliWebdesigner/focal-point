/** Understated technical-drawing field: grid, axes through the focal point, coordinate ticks. */
export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden>
      <div className="bd-grid" />
      <div className="bd-glow" />
      <svg className="bd-axes" preserveAspectRatio="none">
        <line x1="0" y1="50%" x2="100%" y2="50%" />
        <line x1="50%" y1="0" x2="50%" y2="100%" />
      </svg>
      <span className="bd-coord bd-c1">x 0.00 · y 0.00</span>
      <span className="bd-coord bd-c2">f / 5′00″</span>
    </div>
  );
}
