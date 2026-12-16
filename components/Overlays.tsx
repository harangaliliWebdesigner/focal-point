'use client';
import { useEffect, useRef } from 'react';
import { artworkLabel } from '@/lib/artwork';
import { Artwork, RevealEvent, TILE_COUNT } from '@/lib/types';
import ArtworkView from './ArtworkView';
import { IconClose, IconForward } from './Icons';

function useEscape(onClose: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [onClose]);
}

export function RevealOverlay({ reveal, hasNext, onContinue }: { reveal: RevealEvent; hasNext: boolean; onContinue: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const t = setTimeout(() => btn.current?.focus({ preventScroll: true }), 1600);
    return () => clearTimeout(t);
  }, []);
  const n = reveal.artwork.revealed.length;
  return (
    <div className="overlay reveal" role="dialog" aria-modal="true" aria-labelledby="reveal-title">
      <div className="overlay-inner">
        <p className="mono-label">{artworkLabel(reveal.artwork.number)} · {n}/{TILE_COUNT}</p>
        <h2 id="reveal-title" className="overlay-title">
          {reveal.completed ? 'הציור הושלם.' : 'רצף הושלם.'}
        </h2>
        <p className="overlay-sub">
          {reveal.completed ? 'הוא נשמר באוסף שלך. ציור חדש מחכה.' : 'עוד חלק מהציור נחשף.'}
        </p>
        <ArtworkView artwork={reveal.artwork} animateTiles={reveal.newTiles} className="artwork-lg" />
        <button ref={btn} className="btn-primary reveal-cta" onClick={onContinue}>
          {hasNext ? 'לנקודה הבאה' : 'מה עוד?'}
          <IconForward size={18} />
        </button>
      </div>
    </div>
  );
}

export function CollectionOverlay({ current, collection, onClose }: { current: Artwork; collection: Artwork[]; onClose: () => void }) {
  useEscape(onClose);
  const fmt = (iso?: string) =>
    iso ? new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return (
    <div className="overlay collection" role="dialog" aria-modal="true" aria-labelledby="col-title">
      <div className="overlay-inner wide">
        <button className="icon-btn close" onClick={onClose} aria-label="סגירה"><IconClose size={20} /></button>
        <h2 id="col-title" className="overlay-title">האוסף</h2>
        <p className="overlay-sub">כל ציור כאן נבנה מרגעים של מיקוד.</p>

        <section className="col-current">
          <ArtworkView artwork={current} className="artwork-md" />
          <div>
            <p className="mono-label">{artworkLabel(current.number)} · בתהליך</p>
            <p className="col-progress">{current.revealed.length} מתוך {TILE_COUNT} חלקים נחשפו</p>
          </div>
        </section>

        {collection.length === 0 ? (
          <p className="col-empty">כאן יישמרו הציורים שתשלימו.</p>
        ) : (
          <ul className="col-grid">
            {collection.map((a) => (
              <li key={a.id}>
                <ArtworkView artwork={a} className="artwork-sm" />
                <p className="mono-label">{artworkLabel(a.number)}</p>
                <p className="col-date">{fmt(a.completedAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
