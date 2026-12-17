'use client';
import { ReactNode } from 'react';
import { GlyphNext, GlyphPlayPause, GlyphPrev } from './Icons';

export type WheelConfig = {
  center: { label: string; icon?: ReactNode; onClick?: () => void; disabled?: boolean };
  onMenu?: () => void;
  menuOpen?: boolean;
  onPlay?: () => void;
  playLabel?: string;
  onPrev?: () => void;
  prevLabel?: string;
  onNext?: () => void;
  nextLabel?: string;
  breathing?: boolean;
};

/** The click wheel. Physical layout is kept as on the device (⏮ left, ⏭ right) in both directions. */
export default function Wheel(c: WheelConfig) {
  return (
    <div className={`wheel${c.breathing ? ' is-breathing' : ''}`} dir="ltr">
      <div className="wheel-ripples" aria-hidden>
        <span />
        <span />
      </div>
      <div className="wheel-ring" />

      <button
        className={`wheel-key key-menu${c.menuOpen ? ' is-on' : ''}`}
        onClick={c.onMenu}
        aria-label={c.menuOpen ? 'סגירת התפריט' : 'תפריט'}
        aria-expanded={c.menuOpen}
      >
        MENU
      </button>
      <button className="wheel-key key-prev" onClick={c.onPrev} disabled={!c.onPrev} aria-label={c.prevLabel ?? 'מההתחלה'}>
        <GlyphPrev size={17} />
      </button>
      <button className="wheel-key key-next" onClick={c.onNext} disabled={!c.onNext} aria-label={c.nextLabel ?? 'אחר כך'}>
        <GlyphNext size={17} />
      </button>
      <button className="wheel-key key-play" onClick={c.onPlay} disabled={!c.onPlay} aria-label={c.playLabel ?? 'הפעלה / הפסקה'}>
        <GlyphPlayPause size={19} />
      </button>

      <button className="wheel-center" onClick={c.center.onClick} disabled={c.center.disabled || !c.center.onClick} dir="rtl">
        {c.center.icon}
        <span>{c.center.label}</span>
      </button>
    </div>
  );
}
