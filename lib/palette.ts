/**
 * Planet palettes, "Soft field" (from the colour-field reference): [centre, body, neighbour].
 * Centre and body sit behind the text; the neighbour colour drifts as blurred fields round the rim.
 * Text on the planet is dark ink, so every centre/body colour (and any mix of them) keeps
 * luminance high enough for ≥ 4.5:1 (WCAG AA), checked on rendered frames.
 */
export type Palette = [string, string, string];

export const PALETTES = {
  blue: ['#7DB1EA', '#4E96DD', '#ABA8DE'],   // calm sky, lavender beside it (default, the gallery)
  teal: ['#B8B5E6', '#9F9CDA', '#7DB1EA'],   // lavender (thinking, settings)
  rose: ['#F27C55', '#EE6440', '#F2C43A'],   // vermilion (last moments of an interval)
  terra: ['#F48A5E', '#EF6E45', '#F5CB4E'],  // warm orange (interval ended)
  sage: ['#F6D468', '#F2C43A', '#F08A4B'],   // sun yellow (done)
  violet: ['#C3B3E2', '#A796D6', '#F2C43A'], // violet (plus, prepare tomorrow)
  amber: ['#F7CC5C', '#F3B43E', '#EE6440'],  // amber (your first point is ready)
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
