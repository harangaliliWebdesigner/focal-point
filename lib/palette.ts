/**
 * Planet palettes, "Wheel" design: [light centre, body, deep rim].
 * The light centre sits behind the text (dark ink, ≥ 4.5:1 WCAG AA, measured on rendered frames);
 * the body carries the pale wheel icons (≥ 3:1 for graphics).
 */
export type Palette = [string, string, string];

export const PALETTES = {
  blue: ['#B4BDEB', '#6D7DD0', '#6979CD'],   // periwinkle: capture, focus, every full-screen layer
  teal: ['#C2BFE7', '#7E77C5', '#7972C1'],   // lilac grey: thinking, settings, account
  rose: ['#EDBDB6', '#C2675B', '#BE6256'],   // warm rose: the last moments of an interval
  terra: ['#F0C6AE', '#BC6E4A', '#B86945'],  // terracotta: time's up
  sage: ['#C3DACB', '#5B8C73', '#56876E'],   // sage: done
  violet: ['#CBBDE7', '#8A70C2', '#856BBE'], // violet: prepare tomorrow, Plus
  amber: ['#F1DAAE', '#A88237', '#A37D32'],  // amber: your first point is ready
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

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Focus interval: calm sky → lavender → warm vermilion near zero. Gradual, never a sudden switch.
 * The path goes round through violet and pink, never through muddy greys.
 */
export function timerPalette(fractionLeft: number): Palette {
  if (fractionLeft > 0.4) return PALETTES.blue;
  if (fractionLeft > 0.2) return mixPalette(PALETTES.blue, PALETTES.violet, smooth((0.4 - fractionLeft) / 0.2));
  return mixPalette(PALETTES.violet, PALETTES.rose, smooth(Math.min(1, (0.2 - fractionLeft) / 0.15)));
}

export const rgba = (h: string, a: number) => {
  const [r, g, b] = hex(h);
  return `rgba(${r},${g},${b},${a})`;
};
