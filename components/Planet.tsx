'use client';
import { CSSProperties, ReactNode } from 'react';
import { Palette } from '@/lib/palette';

type Props = {
  palette: Palette;
  /** Fraction of the focus interval left (1 → 0), or null for no ring. */
  ring?: number | null;
  /** 'dot' = the tiny point on load, 'full' = in-app size, 'away' = faded out (reveal / collection). */
  stage: 'dot' | 'full' | 'away';
  children?: ReactNode;
};

/**
 * The focal point. A soft planet that emanates light: its gradient stops, glow halo,
 * highlight and a slow conic shimmer all drift on different, non-repeating periods.
 * Like a real star its edge is uneven: soft lobes of light swell and fade around the rim,
 * each on its own slow rhythm, kept outside the text area so contrast holds.
 */
export default function Planet({ palette, ring = null, stage, children }: Props) {
  const style = { '--p1': palette[0], '--p2': palette[1], '--p3': palette[2] } as CSSProperties;
  const R = 150;
  const C = 2 * Math.PI * R;
  const f = ring === null ? 0 : Math.max(0, Math.min(1, ring));
  const a = (-90 + 360 * f) * (Math.PI / 180);
  const dot = { x: 260 + R * Math.cos(a), y: 260 + R * Math.sin(a) };

  return (
    <div className={`planet is-${stage}`} style={style}>
      <div className="planet-halo" aria-hidden />
      <div className="planet-body" aria-hidden />
      <div className="planet-swell" aria-hidden>
        <span /><span /><span /><span />
      </div>
      <div className="planet-flare" aria-hidden>
        <span /><span /><span /><span /><span /><span />
      </div>
      <div className="planet-shimmer" aria-hidden />
      <div className="planet-light" aria-hidden />
      {ring !== null && (
        <svg className="planet-ring" viewBox="0 0 520 520" aria-hidden>
          <circle
            cx="260"
            cy="260"
            r={R}
            fill="none"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - f)}
            transform="rotate(-90 260 260)"
          />
          {f > 0.002 && <circle cx={dot.x} cy={dot.y} r="5" fill="#fff" />}
        </svg>
      )}
      <div className="planet-content">{children}</div>
    </div>
  );
}
