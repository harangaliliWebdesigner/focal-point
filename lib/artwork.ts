/**
 * Generative artworks: calm geometric landscapes built from a focal point,
 * a horizon, perspective lines and large soft forms. Deterministic per seed.
 */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTES = [
  { sky: '#f4efe4', ground: '#e8dfcd', ink: '#1d3a30', a: '#86b49a', b: '#e2a94f', c: '#c7613b' },
  { sky: '#eef1ea', ground: '#dfe5da', ink: '#20302b', a: '#5f8f86', b: '#e0b95c', c: '#a9472f' },
  { sky: '#f6ece3', ground: '#ead8c8', ink: '#2a2622', a: '#9bb7a6', b: '#e48b5c', c: '#3e6a5a' },
  { sky: '#eaeff2', ground: '#d9e2e4', ink: '#1b2a3a', a: '#9fc3b2', b: '#f0c06a', c: '#d06a4c' },
  { sky: '#f3eef2', ground: '#e4dbe2', ink: '#2b2536', a: '#7fa99a', b: '#e8b66a', c: '#b95c56' },
  { sky: '#f2f0e6', ground: '#e2e2cf', ink: '#263326', a: '#b5c98f', b: '#d98f4e', c: '#4f6f8f' },
];

export const PALETTE_COUNT = PALETTES.length;

export function artworkSVG(seed: number): string {
  const r = rng(seed);
  const p = PALETTES[Math.floor(r() * PALETTES.length)];
  const W = 600;
  const f = (n: number) => n.toFixed(1);
  const out: string[] = [];

  const hy = 300 + r() * 130; // horizon
  const vx = 120 + r() * 360; // vanishing point x
  out.push(`<rect width="${W}" height="${W}" fill="${p.sky}"/>`);

  // Big sun/form, with a second offset form for depth
  const cx = 110 + r() * 380;
  const cy = hy - 60 - r() * 150;
  const R = 80 + r() * 100;
  out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" fill="${p.b}"/>`);
  const ox = cx + (r() - 0.5) * R * 1.2;
  const oy = cy + R * (0.25 + r() * 0.4);
  out.push(`<circle cx="${f(ox)}" cy="${f(oy)}" r="${f(R * (0.55 + r() * 0.35))}" fill="${p.a}" opacity="0.9" style="mix-blend-mode:multiply"/>`);

  // Concentric rings around the main form
  const rings = 3 + Math.floor(r() * 4);
  for (let i = 1; i <= rings; i++) {
    out.push(`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R + i * (14 + r() * 8))}" fill="none" stroke="${p.ink}" stroke-opacity="${(0.22 - i * 0.025).toFixed(3)}" stroke-width="1"/>`);
  }

  // Ground
  out.push(`<rect x="0" y="${f(hy)}" width="${W}" height="${f(W - hy)}" fill="${p.ground}"/>`);

  // Perspective rays from the focal point
  for (let x = -600; x <= 1200; x += 60 + Math.floor(r() * 20)) {
    out.push(`<line x1="${f(vx)}" y1="${f(hy)}" x2="${f(x)}" y2="${W}" stroke="${p.ink}" stroke-opacity="0.16" stroke-width="1"/>`);
  }
  // Receding horizontals
  for (let i = 1; i <= 9; i++) {
    const t = i / 9;
    const y = hy + (W - hy) * t * t;
    out.push(`<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="${p.ink}" stroke-opacity="${(0.06 + t * 0.1).toFixed(3)}" stroke-width="1"/>`);
  }

  // A plane / slab in perspective
  const sx = r() < 0.5 ? 40 + r() * 140 : 320 + r() * 200;
  const sw = 90 + r() * 120;
  const sh = 70 + r() * 110;
  const top = hy - sh;
  out.push(
    `<polygon points="${f(sx)},${f(top)} ${f(sx + sw)},${f(top + sh * 0.18)} ${f(sx + sw)},${f(hy + 8)} ${f(sx)},${f(hy + 14)}" fill="${p.c}"/>`,
  );
  out.push(
    `<polygon points="${f(sx + sw)},${f(top + sh * 0.18)} ${f(sx + sw + 26)},${f(top + sh * 0.26)} ${f(sx + sw + 26)},${f(hy + 6)} ${f(sx + sw)},${f(hy + 8)}" fill="${p.ink}" opacity="0.85"/>`,
  );

  // Half disc resting on the ground
  const hx = 60 + r() * 480;
  const hr = 30 + r() * 50;
  const hyy = hy + 40 + r() * 80;
  out.push(`<path d="M ${f(hx - hr)} ${f(hyy)} A ${f(hr)} ${f(hr)} 0 0 1 ${f(hx + hr)} ${f(hyy)} Z" fill="${p.ink}"/>`);

  // Horizon line and focal point
  out.push(`<line x1="0" y1="${f(hy)}" x2="${W}" y2="${f(hy)}" stroke="${p.ink}" stroke-opacity="0.45" stroke-width="1.2"/>`);
  out.push(`<circle cx="${f(vx)}" cy="${f(hy)}" r="14" fill="none" stroke="${p.ink}" stroke-opacity="0.5"/>`);
  out.push(`<circle cx="${f(vx)}" cy="${f(hy)}" r="5" fill="${p.c}"/>`);

  // Scattered points
  const dots = 4 + Math.floor(r() * 6);
  for (let i = 0; i < dots; i++) {
    out.push(`<circle cx="${f(r() * W)}" cy="${f(r() * hy * 0.9)}" r="${f(1.5 + r() * 2.5)}" fill="${p.ink}" opacity="0.6"/>`);
  }

  // Thin frame
  out.push(`<rect x="18" y="18" width="${W - 36}" height="${W - 36}" fill="none" stroke="${p.ink}" stroke-opacity="0.18"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${W}" preserveAspectRatio="xMidYMid slice">${out.join('')}</svg>`;
}

export const artworkLabel = (n: number) => `No. ${String(n).padStart(2, '0')}`;
