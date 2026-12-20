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

  // A painting sits on a sheet of paper (a white margin all round); fit sheet + painting into the box.
  const margin = painting ? Math.round(Math.min(width, height) * 0.055) : 0;
  let w = width - margin * 2, h = height - margin * 2;
  if (painting) {
    if (w / h > painting.ratio) w = Math.round(h * painting.ratio);
    else h = Math.round(w / painting.ratio);
  } else {
    w = h = Math.min(width, height);
  }

  const revealed = new Set(artwork.revealed);
  const pending = new Set(animateTiles);
  // Paintings: square white tiles that meet edge to edge (thin lines between them).
  // Older generative artworks keep their rounded, spaced tiles.
  const gap = painting ? 0 : Math.max(1.5, Math.min(w, h) * (3 / 320));
  const cw = (w - gap * (GRID + 1)) / GRID;
  const ch = (h - gap * (GRID + 1)) / GRID;
  const logoSize = Math.max(8, Math.min(15, w * 0.05));

  const art = (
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
              borderRadius: painting ? 0 : Math.min(cw, ch) * 0.46,
              transitionDelay: isPending ? `${animateTiles.indexOf(i) * 160}ms` : undefined,
            }}
          >
            {painting && (
              // The cover carries the small focal point mark, centred on the whole painting:
              // each tile shows its own piece of it, so it breaks apart as the painting is revealed.
              <span className="tile-cover" style={{ width: w, height: h, left: -c * cw, top: -r * ch }} aria-hidden>
                <span className="cover-logo logotype" style={{ fontSize: logoSize }}>
                  focal point
                  <span className="brand-dot" style={{ width: logoSize * 0.9, height: logoSize * 0.9 }} />
                </span>
              </span>
            )}
          </span>
        );
      })}
    </div>
  );

  return painting ? (
    <div className="paper" style={{ padding: margin }}>
      {art}
    </div>
  ) : (
    art
  );
}
