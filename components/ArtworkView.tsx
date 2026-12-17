'use client';
import { useEffect, useMemo, useState } from 'react';
import { artworkSVG } from '@/lib/artwork';
import { Artwork, GRID, TILE_COUNT } from '@/lib/types';

type Props = {
  artwork: Artwork;
  /** Tiles that animate open (they start covered). */
  animateTiles?: number[];
  size: number;
  label?: string;
};

/** A circular, soft-edged artwork covered by rounded tiles that dissolve as sequences complete. */
export default function ArtworkView({ artwork, animateTiles = [], size, label }: Props) {
  const svg = useMemo(() => artworkSVG(artwork.seed), [artwork.seed]);
  const [opened, setOpened] = useState(animateTiles.length === 0);

  useEffect(() => {
    if (!animateTiles.length) return;
    const t = setTimeout(() => setOpened(true), 700);
    return () => clearTimeout(t);
  }, [animateTiles.length]);

  const revealed = new Set(artwork.revealed);
  const pending = new Set(animateTiles);
  const gap = size * (4 / 320);
  const cell = (size - gap * (GRID + 1)) / GRID;

  return (
    <div
      className="art"
      style={{ width: size, height: size }}
      role="img"
      aria-label={label ?? `Artwork, ${artwork.revealed.length} of ${TILE_COUNT} parts revealed`}
    >
      <div className="art-image" dangerouslySetInnerHTML={{ __html: svg }} />
      {Array.from({ length: TILE_COUNT }, (_, i) => {
        const isPending = pending.has(i);
        const open = revealed.has(i) && (!isPending || opened);
        const r = Math.floor(i / GRID), c = i % GRID;
        return (
          <span
            key={i}
            className={`tile${open ? ' is-open' : ''}`}
            style={{
              left: gap + c * (cell + gap),
              top: gap + r * (cell + gap),
              width: cell,
              height: cell,
              borderRadius: cell * 0.46,
              transitionDelay: isPending ? `${animateTiles.indexOf(i) * 140}ms` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}
