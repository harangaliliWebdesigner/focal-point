/**
 * The paintings Focal Point reveals, read from public/paintings/paintings.json.
 * Swap or add art by editing that file and dropping the image next to it.
 */
import list from '@/public/paintings/paintings.json';
import type { Lang } from './i18n';

export type Painting = {
  id: string;
  file: string;
  /** width / height */
  ratio: number;
  year: string;
  circa?: boolean;
  title: Record<Lang, string>;
  artist: Record<Lang, string>;
  commons?: string;
};

export const PAINTINGS: Painting[] = (list as { paintings: Painting[] }).paintings;

export const getPainting = (id?: string | null) => (id ? PAINTINGS.find((p) => p.id === id) ?? null : null);

export const paintingSrc = (p: Painting) => `/paintings/${p.file}`;

export const paintingYear = (p: Painting, lang: Lang) => (p.circa ? (lang === 'he' ? `בערך ${p.year}` : `c. ${p.year}`) : p.year);

/** A random painting the person has not had yet; once all are used, any but the one just finished. */
export function pickPainting(used: (string | undefined)[], rand = Math.random): string | undefined {
  if (!PAINTINGS.length) return undefined;
  const seen = new Set(used.filter(Boolean));
  let pool = PAINTINGS.filter((p) => !seen.has(p.id));
  if (!pool.length) pool = PAINTINGS.filter((p) => p.id !== used[0]);
  if (!pool.length) pool = PAINTINGS;
  return pool[Math.floor(rand() * pool.length)].id;
}
