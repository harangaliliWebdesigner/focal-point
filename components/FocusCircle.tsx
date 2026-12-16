'use client';
import { ReactNode } from 'react';

/** Interpolates the timer colour: calm green -> amber -> warm terracotta. */
function mix(a: number[], b: number[], t: number) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}
const GREEN = [46, 106, 82];
const AMBER = [192, 138, 46];
const TERRA = [192, 88, 47];

export function warmthFor(fractionLeft: number | null) {
  if (fractionLeft === null) return 0;
  if (fractionLeft > 0.4) return 0;
  if (fractionLeft > 0.15) return ((0.4 - fractionLeft) / 0.25) * 0.55;
  return 0.55 + ((0.15 - fractionLeft) / 0.15) * 0.45;
}

function ringColor(w: number) {
  const c = w <= 0.55 ? mix(GREEN, AMBER, w / 0.55) : mix(AMBER, TERRA, (w - 0.55) / 0.45);
  return `rgb(${c.join(',')})`;
}

type Props = {
  children: ReactNode;
  /** Fraction of the focus interval remaining (1 → 0). null = no active timer. */
  fractionLeft: number | null;
  breathing?: boolean;
  busy?: boolean;
};

export default function FocusCircle({ children, fractionLeft, breathing = true, busy = false }: Props) {
  const w = warmthFor(fractionLeft);
  const R = 49.2;
  const C = 2 * Math.PI * R;
  const showRing = fractionLeft !== null;

  return (
    <div className={`focus-circle${busy ? ' is-busy' : ''}`} style={{ ['--warm' as any]: w.toFixed(3) }}>
      {breathing && (
        <div className="ripples" aria-hidden>
          <span className="ripple" />
          <span className="ripple" />
          <span className="ripple" />
        </div>
      )}
      <div className="disc" />
      <svg className="timer-ring" viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r={R} className="timer-track" />
        {showRing && (
          <circle
            cx="50"
            cy="50"
            r={R}
            className="timer-progress"
            style={{
              stroke: ringColor(w),
              strokeDasharray: C,
              strokeDashoffset: C * (1 - Math.max(0, Math.min(1, fractionLeft!))),
            }}
          />
        )}
      </svg>
      <div className="disc-content">{children}</div>
    </div>
  );
}
