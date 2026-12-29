'use client';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';

/** An icon drawn at a given size and stroke, so one drawing serves the button and the big flash. */
export type WheelIcon = (p: { size?: number; stroke?: number }) => ReactNode;

export type WheelButton = {
  label: string;
  icon: WheelIcon;
  onClick: () => void;
  /** Size of the icon in the button (the drawings differ a little in weight). */
  size?: number;
  pressed?: boolean;
  /** Draws the eye: the icon swells softly, e.g. the forward arrow once there is something to send. */
  attention?: boolean;
  /** No big icon on press (e.g. Done, which has its own moment). */
  quiet?: boolean;
  /** A soft, slow shimmer that says "tap here to begin" (the play button at the start of a streak). */
  hint?: boolean;
  /** A quick, smooth hop now and then (the forward button once there is text). */
  bounce?: boolean;
};

/**
 * The big pale copy of a pressed icon that blooms over the centre and fades (0.8 s).
 * Shared by the wheel and by the full-screen layers' round buttons.
 */
export function useFlash() {
  const [icon, setIcon] = useState<WheelIcon | null>(null);
  const el = useRef<HTMLDivElement | null>(null);
  const anim = useRef<Animation | null>(null);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!icon || !el.current) return;
    anim.current?.cancel();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frames = still
      ? [{ opacity: 0.8 }, { opacity: 0 }]
      : [
          { opacity: 0, transform: 'scale(0.94)' },
          { opacity: 0.8, transform: 'scale(1)', offset: 0.14 },
          { opacity: 0, transform: 'scale(1.07)' },
        ];
    const a = el.current.animate(frames, { duration: 800, easing: 'ease-out' });
    anim.current = a;
    a.onfinish = () => setIcon(null);
    return () => a.cancel();
  }, [icon, n]);

  const flash = useCallback((i: WheelIcon) => {
    setIcon(() => i);
    setN((x) => x + 1);
  }, []);

  const node = icon ? (
    <div className="flash" ref={el} aria-hidden>
      {icon({ size: 240, stroke: 1.7 })}
    </div>
  ) : null;

  return { flash, node };
}

type Props = {
  /** top · inline start (left in English, right in Hebrew) · inline end · bottom */
  n?: WheelButton | null;
  w?: WheelButton | null;
  e?: WheelButton | null;
  s?: WheelButton | null;
};

/**
 * Four round icon buttons sitting on the planet, on a circle around the text: the controls of the
 * current screen. Pressing one blooms a big pale copy of its icon over the centre.
 */
export default function Wheel({ n, w, e, s }: Props) {
  const { flash, node } = useFlash();
  const btn = (b: WheelButton | null | undefined, pos: string) =>
    b ? (
      <button
        key={pos}
        type="button"
        className={`wheel-btn is-${pos}${b.pressed ? ' is-pressed' : ''}${b.attention ? ' is-attn' : ''}${b.hint ? ' is-hint' : ''}${b.bounce ? ' is-bounce' : ''}`}
        aria-label={b.label}
        aria-pressed={b.pressed}
        onClick={() => {
          if (!b.quiet) flash(b.icon);
          try {
            navigator.vibrate?.(8);
          } catch {}
          b.onClick();
        }}
      >
        {b.icon({ size: b.size })}
      </button>
    ) : null;
  return (
    <div className="wheel">
      {node}
      {btn(n, 'n')}
      {btn(w, 'w')}
      {btn(e, 'e')}
      {btn(s, 's')}
    </div>
  );
}
