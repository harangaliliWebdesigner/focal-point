'use client';
import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import { DEG_PER_STEP, DIAL_STEPS, nearestStep } from '@/lib/dial';
import { Palette } from '@/lib/palette';

export type PlanetStage = 'dot' | 'full' | 'away' | 'fill';

type Props = {
  palette: Palette;
  /** Fraction of the focus interval left (1 → 0), or null for no ring. */
  ring?: number | null;
  /**
   * 'dot' = the tiny point on load, 'full' = in-app size, 'away' = faded out,
   * 'fill' = grown past the screen edges so its colour covers the whole screen (artwork, gallery, today's steps).
   */
  stage: PlanetStage;
  children?: ReactNode;
  /** Circular duration dial on the rim (only offered before a focus interval starts). */
  dial?: { minutes: number; onChange: (minutes: number) => void; label: string; unit: string } | null;
};

/**
 * The focal point. A soft planet that emanates light: its gradient stops, glow halo,
 * highlight and a slow conic shimmer all drift on different, non-repeating periods.
 * Like a real star its edge is uneven: soft lobes of light swell and fade around the rim,
 * each on its own slow rhythm, kept outside the text area so contrast holds.
 */
export default function Planet({ palette, ring = null, stage, children, dial = null }: Props) {
  const style = { '--p1': palette[0], '--p2': palette[1], '--p3': palette[2] } as CSSProperties;
  const R = 150;
  const C = 2 * Math.PI * R;
  const f = ring === null ? 0 : Math.max(0, Math.min(1, ring));
  const a = (-90 + 360 * f) * (Math.PI / 180);
  const dot = { x: 260 + R * Math.cos(a), y: 260 + R * Math.sin(a) };

  // How far the planet must grow so that even the farthest screen corner sits inside its dark core
  // (≤ 46% of the radius), which keeps white text on top of it at WCAG AA everywhere.
  const self = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const measure = () => {
      const el = self.current;
      if (!el) return;
      const d = el.offsetWidth || 520;
      const w = window.innerWidth, h = window.innerHeight;
      const cy = el.offsetTop || h / 2;
      const far = Math.hypot(w / 2, Math.max(cy, h - cy));
      document.documentElement.style.setProperty('--fill-k', (far / (0.46 * (d / 2))).toFixed(3));
      // Content inside the planet is designed for 520 px (phone) / 560 px (desktop); scale it up with a bigger planet.
      const pk = Math.min(1.8, Math.max(1, d / (w < 700 ? 520 : 560)));
      document.documentElement.style.setProperty('--pk', pk.toFixed(3));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const [dialing, setDialing] = useState<null | { step: number; angle: number }>(null);
  const drag = useRef<{ last: number; acc: number; base: number; step: number } | null>(null);

  const angleAt = (e: React.PointerEvent) => {
    const box = (e.currentTarget as SVGElement).closest('.planet')!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (box.top + box.height / 2), e.clientX - (box.left + box.width / 2)) * 180) / Math.PI;
  };
  const onDialDown = (e: React.PointerEvent<SVGCircleElement>) => {
    if (!dial) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const a = angleAt(e);
    const base = nearestStep(dial.minutes);
    drag.current = { last: a, acc: 0, base, step: base };
    setDialing({ step: base, angle: a });
  };
  const onDialMove = (e: React.PointerEvent<SVGCircleElement>) => {
    const d = drag.current;
    if (!d || !dial) return;
    const a = angleAt(e);
    let delta = a - d.last;
    // Crossing the ±180° seam must not make the value jump.
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.last = a;
    d.acc += delta; // clockwise on screen = positive = longer
    const step = Math.max(0, Math.min(DIAL_STEPS.length - 1, d.base + Math.round(d.acc / DEG_PER_STEP)));
    if (step !== d.step) {
      d.step = step;
      try {
        navigator.vibrate?.(8);
      } catch {}
    }
    setDialing({ step, angle: a });
  };
  const onDialUp = () => {
    const d = drag.current;
    drag.current = null;
    setDialing(null);
    if (d && dial && DIAL_STEPS[d.step] !== dial.minutes) dial.onChange(DIAL_STEPS[d.step]);
  };
  const onDialKey = (e: React.KeyboardEvent) => {
    if (!dial) return;
    const i = nearestStep(dial.minutes);
    const up = e.key === 'ArrowUp' || e.key === 'ArrowRight';
    const down = e.key === 'ArrowDown' || e.key === 'ArrowLeft';
    if (!up && !down) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(DIAL_STEPS.length - 1, i + (up ? 1 : -1)));
    dial.onChange(DIAL_STEPS[next]);
  };
  const DR = 214;
  const da = dialing ? (dialing.angle * Math.PI) / 180 : 0;

  return (
    <div ref={self} className={`planet is-${stage}${dialing ? ' is-dialing' : ''}`} style={style}>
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
      {dialing && (
        <div className="dial-readout" aria-hidden key={dialing.step}>
          <span className="dial-num">{DIAL_STEPS[dialing.step]}</span>
          <span className="dial-unit">{dial?.unit}</span>
        </div>
      )}
      {dial && stage === 'full' && (
        <svg className="planet-dial" viewBox="0 0 520 520">
          {dialing && (
            <>
              <circle cx="260" cy="260" r={DR} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="2 10" />
              <circle cx={260 + DR * Math.cos(da)} cy={260 + DR * Math.sin(da)} r="7" fill="#fff" />
            </>
          )}
          <circle
            className="dial-hit"
            cx="260"
            cy="260"
            r={DR}
            fill="none"
            stroke="transparent"
            strokeWidth="72"
            role="slider"
            tabIndex={0}
            aria-label={dial.label}
            aria-valuemin={DIAL_STEPS[0]}
            aria-valuemax={DIAL_STEPS[DIAL_STEPS.length - 1]}
            aria-valuenow={dial.minutes}
            aria-valuetext={`${dial.minutes} ${dial.unit}`}
            onPointerDown={onDialDown}
            onPointerMove={onDialMove}
            onPointerUp={onDialUp}
            onPointerCancel={onDialUp}
            onKeyDown={onDialKey}
          />
        </svg>
      )}
    </div>
  );
}
