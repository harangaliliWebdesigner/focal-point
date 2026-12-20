'use client';
import { useEffect, useMemo, useState } from 'react';
import { artworkSVG } from '@/lib/artwork';
import { getPainting, paintingSrc } from '@/lib/paintings';
import { Artwork, GRID, TILE_COUNT } from '@/lib/types';

type Props = {
  artwork: Artwork;
  /** Tiles that animate open (they start covered). */
  animateTiles?: number[];
  /** The largest box the artwork may take; a painting keeps its own proportions inside it. */
  width: number;
  height?: number;
  label?: string;
};

/**
 * A painting covered by soft tiles that dissolve, a region at a time, as streaks are finished.
 * Artworks from before the paintings existed have no painting and keep their generative circle.
 */
export default function ArtworkView({ artwork, animateTiles = [], width, height = width, label }: Props) {
  const painting = getPainting(artwork.paintingId);
  const [broken, setBroken] = useState(false);
  const svg = useMemo(() => (painting && !broken ? '' : artworkSVG(artwork.seed)), [painting, broken, artwork.seed]);
  const [opened, setOpened] = useState(animateTiles.length === 0);

  useEffect(() => {
    if (!animateTiles.length) return;
    const t = setTimeout(() => setOpened(true), 1500);
    return () => clearTimeout(t);
  }, [animateTiles.length]);

  // fit the painting's proportions into the box
  let w = width, h = height;
  if (painting) {
    if (width / height > painting.ratio) w = Math.round(height * painting.ratio);
    else h = Math.round(width / painting.ratio);
  } else {
    w = h = Math.min(width, height);
  }

  const revealed = new Set(artwork.revealed);
  const pending = new Set(animateTiles);
  const gap = Math.max(1.5, Math.min(w, h) * (3 / 320));
  const cw = (w - gap * (GRID + 1)) / GRID;
  const ch = (h - gap * (GRID + 1)) / GRID;

  return (
    <div
      className={`art${painting ? ' is-painting' : ''}`}
      style={{ width: w, height: h }}
      role="img"
      aria-label={label ?? `${artwork.revealed.length} / ${TILE_COUNT}`}
    >
      {painting && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="art-img" src={paintingSrc(painting)} alt="" draggable={false} onError={() => setBroken(true)} />
      ) : (
        <div className="art-image" dangerouslySetInnerHTML={{ __html: svg }} />
      )}
      {Array.from({ length: TILE_COUNT }, (_, i) => {
        const isPending = pending.has(i);
        const open = revealed.has(i) && (!isPending || opened);
        const r = Math.floor(i / GRID), c = i % GRID;
        return (
          <span
            key={i}
            className={`tile${open ? ' is-open' : ''}`}
            style={{
              left: gap + c * (cw + gap),
              top: gap + r * (ch + gap),
              width: cw,
              height: ch,
              borderRadius: Math.min(cw, ch) * (painting ? 0.28 : 0.46),
              transitionDelay: isPending ? `${animateTiles.indexOf(i) * 160}ms` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}
