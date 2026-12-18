/**
 * Planet palettes from the "Gradient zen" style test: [core, mid, glow].
 * Mid tones are tuned so white text keeps ≥ 4.5:1 (WCAG AA) everywhere text sits
 * (out to 56% of the radius, including the drifting stops and the moving highlight),
 * with a margin: ~5:1 modelled, ≥ 4.6:1 measured on rendered screens.
 */
export type Palette = [string, string, string];

export const PALETTES = {
  blue: ['#273D7D', '#425E97', '#9FB2D2'],
  teal: ['#21575F', '#376366', '#A4C4C1'],
  rose: ['#713752', '#864B63', '#D8B1BD'],
  terra: ['#8A442D', '#884D33', '#DFB89F'],
  sage: ['#3A5D47', '#45624B', '#B4C5AE'],
  violet: ['#46447C', '#5A5594', '#BEB9D6'],
  amber: ['#794E17', '#735124', '#E4C796'],
} satisfies Record<string, Palette>;

export type PaletteName = keyof typeof PALETTES;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export function mixHex(a: string, b: string, t: number) {
  const A = hex(a), B = hex(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}

export function mixPalette(a: Palette, b: Palette, t: number): Palette {
  const k = Math.max(0, Math.min(1, t));
  return [mixHex(a[0], b[0], k), mixHex(a[1], b[1], k), mixHex(a[2], b[2], k)];
}

/** Focus interval: calm blue → rose in the last stretch. Gradual, never a sudden switch. */
export function timerPalette(fractionLeft: number): Palette {
  if (fractionLeft > 0.4) return PALETTES.blue;
  const t = fractionLeft > 0.1 ? (0.4 - fractionLeft) / 0.3 : 1;
  const eased = t * t * (3 - 2 * t);
  return mixPalette(PALETTES.blue, PALETTES.rose, eased);
}

export const rgba = (h: string, a: number) => {
  const [r, g, b] = hex(h);
  return `rgba(${r},${g},${b},${a})`;
};
