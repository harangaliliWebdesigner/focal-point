'use client';
import { useEffect, useMemo, useState } from 'react';
import { artworkSVG } from '@/lib/artwork';
import { Artwork, GRID, TILE_COUNT } from '@/lib/types';

type Props = {
  artwork: Artwork;
  /** Tiles that should animate open (they start covered). */
  animateTiles?: number[];
  className?: string;
  label?: string;
};

export default function ArtworkView({ artwork, animateTiles = [], className = '', label }: Props) {
  const svg = useMemo(() => artworkSVG(artwork.seed), [artwork.seed]);
  const [opened, setOpened] = useState(animateTiles.length === 0);

  useEffect(() => {
    if (!animateTiles.length) return;
    const t = setTimeout(() => setOpened(true), 650);
    return () => clearTimeout(t);
  }, [animateTiles.length]);

  const revealed = new Set(artwork.revealed);
  const pending = new Set(animateTiles);

  return (
    <div className={`artwork ${className}`} role="img" aria-label={label ?? `ציור, ${artwork.revealed.length} מתוך ${TILE_COUNT} חלקים גלויים`}>
      <div className="artwork-image" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="artwork-covers" style={{ gridTemplateColumns: `repeat(${GRID}, 1fr)` }}>
        {Array.from({ length: TILE_COUNT }, (_, i) => {
          const isPending = pending.has(i);
          const open = revealed.has(i) && (!isPending || opened);
          const order = isPending ? animateTiles.indexOf(i) : 0;
          return (
            <span
              key={i}
              className={`cover${open ? ' is-open' : ''}${isPending ? ' is-new' : ''}`}
              style={isPending ? { transitionDelay: `${order * 140}ms` } : undefined}
            />
          );
        })}
      </div>
    </div>
  );
}
