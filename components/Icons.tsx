type P = { size?: number };
const base = (size = 18) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const IconMenu = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 8h14M5 12h14M5 16h14" /></svg>
);
export const IconCheck = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 12.5l4.2 4.2L19 7" /></svg>
);
export const IconPause = ({ size }: P) => (
  <svg {...base(size)}><path d="M9 6v12M15 6v12" /></svg>
);
export const IconPlay = ({ size }: P) => (
  <svg {...base(size)}><path d="M8 5.5v13l10.5-6.5z" /></svg>
);
export const IconMic = ({ size }: P) => (
  <svg {...base(size)}><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V20.5" /></svg>
);
/** Points to the reading direction's "forward" (left in RTL). */
export const IconForward = ({ size }: P) => (
  <svg {...base(size)}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const IconBack = ({ size }: P) => (
  <svg {...base(size)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconPlus = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconGrid = ({ size }: P) => (
  <svg {...base(size)}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M12 4v16M4 12h16" /></svg>
);
export const IconSliders = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>
);
export const IconFocus = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" /><circle cx="12" cy="12" r="2.5" /></svg>
);
export const IconMoon = ({ size }: P) => (
  <svg {...base(size)}><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" /></svg>
);
export const IconRefresh = ({ size }: P) => (
  <svg {...base(size)}><path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4" /></svg>
);
export const IconSplit = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 4v6M12 10l-6 6M12 10l6 6M6 16v4M18 16v4" /></svg>
);
export const IconClose = ({ size }: P) => (
  <svg {...base(size)}><path d="M6 6l12 12M18 6L6 18" /></svg>
);

/* iPod click-wheel glyphs (filled) */
const glyph = (size = 16) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true });
export const GlyphPrev = ({ size }: P) => (
  <svg {...glyph(size)}><rect x="3" y="5" width="2.4" height="14" rx="0.6" /><path d="M13 12l8-6v12z" /><path d="M5.5 12l8-6v12z" /></svg>
);
export const GlyphNext = ({ size }: P) => (
  <svg {...glyph(size)}><rect x="18.6" y="5" width="2.4" height="14" rx="0.6" /><path d="M11 12l-8-6v12z" /><path d="M18.5 12l-8-6v12z" /></svg>
);
export const GlyphPlayPause = ({ size }: P) => (
  <svg {...glyph(size)} viewBox="0 0 30 24"><path d="M2 5l10 7-10 7z" /><rect x="16" y="5" width="3.6" height="14" rx="0.8" /><rect x="23" y="5" width="3.6" height="14" rx="0.8" /></svg>
);
export const GlyphPlay = ({ size }: P) => (
  <svg {...glyph(size)}><path d="M6 4.5l14 7.5-14 7.5z" /></svg>
);
export const GlyphPause = ({ size }: P) => (
  <svg {...glyph(size)}><rect x="5.5" y="4.5" width="4.5" height="15" rx="1" /><rect x="14" y="4.5" width="4.5" height="15" rx="1" /></svg>
);
export const IconChevron = ({ size }: P) => (
  <svg {...base(size)}><path d="M14.5 6l-6 6 6 6" /></svg>
);
export const IconSun = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
);
export const IconCloud = ({ size }: P) => (
  <svg {...base(size)}><path d="M7 18h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.4 9.1 4.5 4.5 0 0 0 7 18z" /></svg>
);
export const IconCopy = ({ size }: P) => (
  <svg {...base(size)}><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>
);
