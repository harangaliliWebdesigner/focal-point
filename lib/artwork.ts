/**
 * Generative "gradient zen" artworks: soft overlapping light fields from the planet palettes,
 * on a warm paper ground. Deterministic per seed.
 */
import { PALETTES } from './palette';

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

const GROUNDS = ['#ECE4DA', '#EFE7DC', '#E9E3E6', '#E6E7E1'];

export function artworkSVG(seed: number): string {
  const r = rng(seed);
  const all = Object.values(PALETTES);
  const pick = () => all[Math.floor(r() * all.length)];
  const S = 320;
  const f = (n: number) => n.toFixed(1);
  const defs: string[] = [];
  const layers: string[] = [];
  const ground = GROUNDS[Math.floor(r() * GROUNDS.length)];

  const blobs = 3 + Math.floor(r() * 3);
  for (let i = 0; i < blobs; i++) {
    const p = pick();
    const id = `g${seed % 9973}_${i}`;
    const cx = 15 + r() * 70, cy = 15 + r() * 70, rad = 35 + r() * 30;
    defs.push(
      `<radialGradient id="${id}" cx="${f(cx)}%" cy="${f(cy)}%" r="${f(rad)}%"><stop offset="0" stop-color="${p[0]}" stop-opacity="${(0.75 + r() * 0.25).toFixed(2)}"/><stop offset="${(0.45 + r() * 0.2).toFixed(2)}" stop-color="${p[2]}" stop-opacity="0.55"/><stop offset="1" stop-color="${p[2]}" stop-opacity="0"/></radialGradient>`,
    );
    layers.push(`<rect width="${S}" height="${S}" fill="url(#${id})"/>`);
  }
  // a few small "planets" for focal interest
  const dots = 1 + Math.floor(r() * 3);
  for (let i = 0; i < dots; i++) {
    const p = pick();
    const id = `d${seed % 9973}_${i}`;
    defs.push(`<radialGradient id="${id}"><stop offset="0" stop-color="${p[0]}"/><stop offset="0.55" stop-color="${p[1]}" stop-opacity="0.9"/><stop offset="1" stop-color="${p[2]}" stop-opacity="0"/></radialGradient>`);
    layers.push(`<circle cx="${f(40 + r() * 240)}" cy="${f(40 + r() * 240)}" r="${f(14 + r() * 34)}" fill="url(#${id})"/>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" preserveAspectRatio="xMidYMid slice"><defs>${defs.join('')}</defs><rect width="${S}" height="${S}" fill="${ground}"/>${layers.join('')}</svg>`;
}

export const artworkLabel = (n: number) => `No. ${String(n).padStart(2, '0')}`;
