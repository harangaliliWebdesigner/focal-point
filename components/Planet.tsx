'use client';
import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import { DEG_PER_STEP, DIAL_STEPS, nearestStep } from '@/lib/dial';
import { Palette } from '@/lib/palette';
import Wheel, { WheelButton } from './Wheel';

export type PlanetStage = 'dot' | 'seed' | 'point' | 'full' | 'away' | 'fill';

type Props = {
  palette: Palette;
  /** Fraction of the focus interval left (1 → 0), or null for no ring. */
  ring?: number | null;
  /** Shows the progress arc faintly (a focus interval that has not started). */
  ringDim?: boolean;
  /** The round controls on the circle around the text. */
  wheel?: { n?: WheelButton | null; w?: WheelButton | null; e?: WheelButton | null; s?: WheelButton | null } | null;
  /**
   * 'dot' = the tiny point on load, 'full' = in-app size, 'away' = faded out,
   * 'fill' = grown past the screen edges so its colour covers the whole screen (artwork, gallery, today's steps).
   */
  stage: PlanetStage;
  children?: ReactNode;
  /** Circular duration dial on the rim (only offered before a focus interval starts). */
  dial?: {
    minutes: number;
    onChange: (minutes: number) => void;
    label: string;
    unit: string;
    /** Values the dial snaps to (default: 3, 5, then every 5 to 90) and degrees of turn per value. */
    steps?: number[];
    degPerStep?: number;
    /** During a focus interval: the dial is grabbed by the small point on the ring, not the whole rim. */
    handle?: boolean;
  } | null;
};

/**
 * The focal point. A soft planet that emanates light: its gradient stops, glow halo,
 * highlight and a slow conic shimmer all drift on different, non-repeating periods.
 * Like a real star its edge is uneven: soft lobes of light swell and fade around the rim,
 * each on its own slow rhythm, kept outside the text area so contrast holds.
 */
export default function Planet({ palette, ring = null, ringDim = false, stage, children, dial = null, wheel = null }: Props) {
  const style = { '--p1': palette[0], '--p2': palette[1], '--p3': palette[2] } as CSSProperties;
  const R = 176; // the thin ring the wheel buttons sit inside (0.339 of the diameter)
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
      document.documentElement.style.setProperty('--fill-k', (far / (0.42 * (d / 2))).toFixed(3));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const [dialing, setDialing] = useState<null | { step: number; angle: number }>(null);
  const drag = useRef<{ last: number; acc: number; base: number; step: number } | null>(null);

  const STEPS = dial?.steps ?? DIAL_STEPS;
  const DEG = dial?.degPerStep ?? DEG_PER_STEP;
  // Turning: like a click wheel, a circular swipe anywhere on the planet changes the time.
  // A press only becomes a turn once the finger has moved a little, so taps on the buttons and
  // on the task still work; the click that ends a turn is swallowed.
  const angleAt = (x: number, y: number) => {
    const box = self.current!.getBoundingClientRect();
    return (Math.atan2(y - (box.top + box.height / 2), x - (box.left + box.width / 2)) * 180) / Math.PI;
  };
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const swallow = useRef(false);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dial || stage !== 'full' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (!dial || !p || p.id !== e.pointerId) return;
    const a = angleAt(e.clientX, e.clientY);
    let d = drag.current;
    if (!d) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 12) return;
      try {
        self.current?.setPointerCapture(e.pointerId);
      } catch {}
      const base = nearestStep(dial.minutes, STEPS);
      d = drag.current = { last: angleAt(p.x, p.y), acc: 0, base, step: base };
    }
    let delta = a - d.last;
    // Crossing the ±180° seam must not make the value jump.
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.last = a;
    d.acc += delta; // clockwise on screen = positive = longer, in both languages
    const step = Math.max(0, Math.min(STEPS.length - 1, d.base + Math.round(d.acc / DEG)));
    if (step !== d.step) {
      d.step = step;
      try {
        navigator.vibrate?.(8);
      } catch {}
    }
    setDialing({ step, angle: a });
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (press.current?.id !== e.pointerId) return;
    press.current = null;
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    swallow.current = true;
    setTimeout(() => (swallow.current = false), 0);
    setDialing(null);
    if (dial && STEPS[d.step] !== dial.minutes) dial.onChange(STEPS[d.step]);
  };
  const onDialKey = (e: React.KeyboardEvent) => {
    if (!dial) return;
    const i = nearestStep(dial.minutes, STEPS);
    const up = e.key === 'ArrowUp' || e.key === 'ArrowRight';
    const down = e.key === 'ArrowDown' || e.key === 'ArrowLeft';
    if (!up && !down) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(STEPS.length - 1, i + (up ? 1 : -1)));
    dial.onChange(STEPS[next]);
  };
  const DR = 214;
  const da = dialing ? (dialing.angle * Math.PI) / 180 : 0;

  return (
    <div
      ref={self}
      className={`planet is-${stage}${dialing ? ' is-dialing' : ''}${dial && stage === 'full' ? ' can-turn' : ''}`}
      style={style}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onClickCapture={(e) => {
        if (swallow.current) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
    >
      <div className="planet-breath" aria-hidden>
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
      <div className="planet-grain" aria-hidden />
      <div className="planet-bright" aria-hidden />
      </div>
      <svg className="planet-ring" viewBox="0 0 520 520" aria-hidden>
        {ring !== null && <circle cx="260" cy="260" r={R} fill="none" stroke="currentColor" strokeOpacity="0.13" strokeWidth="1.5" />}
        {ring !== null && (
          <g className={`ring-arc${ringDim ? ' is-dim' : ''}`}>
          <circle
            cx="260"
            cy="260"
            r={R}
            fill="none"
            className="ring-line"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - f)}
            transform="rotate(-90 260 260)"
          />
          {f > 0.002 && <circle className="ring-dot" cx={dot.x} cy={dot.y} r={dial?.handle ? 7.5 : 5.5} />}
          </g>
        )}
      </svg>
      <div className="planet-content">{children}</div>
      {wheel && stage === 'full' && <Wheel {...wheel} />}
      {dialing && (
        <div className="dial-readout" aria-hidden key={dialing.step}>
          <span className="dial-num">{STEPS[dialing.step]}</span>
          <span className="dial-unit">{dial?.unit}</span>
        </div>
      )}
      {dial && stage === 'full' && (
        <svg className="planet-dial" viewBox="0 0 520 520">
          {dialing && (
            <>
              <circle cx="260" cy="260" r={DR} fill="none" stroke="rgba(29,26,23,0.35)" strokeWidth="1.5" strokeDasharray="2 10" />
              <circle cx={260 + DR * Math.cos(da)} cy={260 + DR * Math.sin(da)} r="7" fill="#1D1A17" />
            </>
          )}
          <circle
            className={`dial-hit${dial.handle ? ' is-handle' : ''}`}
            cx={dial.handle ? dot.x : 260}
            cy={dial.handle ? dot.y : 260}
            r={dial.handle ? 26 : DR}
            fill={dial.handle ? 'transparent' : 'none'}
            stroke="transparent"
            strokeWidth={dial.handle ? 0 : 72}
            role="slider"
            tabIndex={0}
            aria-label={dial.label}
            aria-valuemin={STEPS[0]}
            aria-valuemax={STEPS[STEPS.length - 1]}
            aria-valuenow={dial.minutes}
            aria-valuetext={`${dial.minutes} ${dial.unit}`}
            onKeyDown={onDialKey}
          />
        </svg>
      )}
    </div>
  );
}
