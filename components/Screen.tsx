'use client';
import { ReactNode } from 'react';
import { TILE_COUNT } from '@/lib/types';
import { GlyphPause, GlyphPlay } from './Icons';

type Props = {
  title: string;
  playing?: 'running' | 'paused' | null;
  revealed: number;
  onBattery?: () => void;
  children: ReactNode;
  screenKey?: string;
};

/** The display. Status bar like the original: play state · title · "battery" (here: how much of the artwork is revealed). */
export default function Screen({ title, playing, revealed, onBattery, children, screenKey }: Props) {
  const pct = Math.round((revealed / TILE_COUNT) * 100);
  return (
    <section className="screen" aria-label="מסך">
      <header className="status-bar">
        <span className="status-side status-play" aria-hidden>
          {playing === 'running' && <GlyphPlay size={11} />}
          {playing === 'paused' && <GlyphPause size={11} />}
        </span>
        <span className="status-title">{title}</span>
        <button className="status-side battery" onClick={onBattery} aria-label={`הציור: ${pct}% נחשף. פתיחת האוסף`}>
          <span className="battery-body">
            <span className="battery-fill" style={{ width: `${Math.max(pct, revealed ? 8 : 0)}%` }} />
          </span>
          <span className="battery-tip" />
        </button>
      </header>
      <div className="screen-body" key={screenKey}>
        {children}
      </div>
    </section>
  );
}
