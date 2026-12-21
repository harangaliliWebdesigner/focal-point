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
  dial?: { minutes: number; onChange: (minutes: number) => void; label: string; unit: string; hint?: string } | null;
};

/**
 * The focal point. A soft planet that emanates light: its gradient stops, glow halo,
 * highlight and a slow conic shimmer all drift on different, non-repeating periods.
 * Like a real star its edge is uneven: soft lobes of light swell and fade around the rim,
 * each on its own slow rhythm, kept outside the text area so contrast holds.
 */
const DIAL_USED_KEY = 'focal-point:dial-used';
const HINT_MS = 4600;

/** SVG arc around (c, c) with radius r, from angle a0 to a1 in degrees (0 = 3 o'clock, clockwise positive). */
function arc(c: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [c + r * Math.cos((a * Math.PI) / 180), c + r * Math.sin((a * Math.PI) / 180)].map((v) => v.toFixed(1)).join(' ');
  const sweep = a1 > a0 ? 1 : 0;
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return `M ${p(a0)} A ${r} ${r} 0 ${large} ${sweep} ${p(a1)}`;
}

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
    if (d && d.step !== d.base) markUsed();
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
  // ───────── the dial hint: every once in a while a finger traces the rim, with a quiet line of text.
  // First a few seconds after the dial becomes available, then about every 40 s while it stays idle.
  // Once someone has turned the dial, it only comes back rarely (every few minutes).
  const [hint, setHint] = useState(0); // 0 = hidden; otherwise a counter so each showing restarts its animation
  const dialOn = !!dial && stage === 'full';
  useEffect(() => {
    if (!dialOn || dialing) {
      setHint(0);
      return;
    }
    let used = false;
    try {
      used = localStorage.getItem(DIAL_USED_KEY) === '1';
    } catch {}
    const every = used ? 240_000 : 40_000;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const show = () => {
      setHint((n) => n + 1);
      timers.push(setTimeout(() => setHint(0), HINT_MS));
      timers.push(setTimeout(show, every));
    };
    timers.push(setTimeout(show, used ? 20_000 : 3_500));
    return () => timers.forEach(clearTimeout);
  }, [dialOn, !!dialing]);
  const markUsed = () => {
    try {
      localStorage.setItem(DIAL_USED_KEY, '1');
    } catch {}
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
          {hint > 0 && !dialing && dial.hint && (
            <g className="dial-hint" key={hint} aria-hidden>
              <defs>
                {/* just outside the top of the rim, left → right, so the letters stand upright */}
                <path id="dial-hint-arc" d={arc(260, 252, 205, 335)} />
              </defs>
              <path className="dial-hint-trail" d={arc(260, DR, -125, -55)} pathLength={1} />
              <text className="dial-hint-text">
                <textPath href="#dial-hint-arc" startOffset="50%" textAnchor="middle">
                  {dial.hint}
                </textPath>
              </text>
              <g className="dial-hint-finger">
                {/* fingertip on the rim at 12 o'clock (the sides are off-screen on phones); the group turns around the centre */}
                <g transform={`translate(${260 - 10.8} ${260 - DR - 2.7}) scale(1.35)`}>
                  <path
                    d="M10 9.5V4a2 2 0 0 0-4 0v10l-1.6-1.6a2 2 0 0 0-2.8 2.8l3.6 3.6C6.7 20.3 8.4 21 11.2 21H13a8 8 0 0 0 8-8v-2a2 2 0 0 0-4 0v-1a2 2 0 0 0-4 0v-.5a2 2 0 0 0-3-1.5"
                    fill="#fff"
                    stroke="var(--ink)"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            </g>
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
