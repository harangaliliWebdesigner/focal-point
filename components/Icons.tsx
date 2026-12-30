type P = { size?: number; stroke?: number };
const base = (size = 15, stroke = 1.6) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: stroke,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  style: { flex: 'none' as const },
});

export const IconMenu = ({ size = 18 }: P) => <svg {...base(size, 1.5)}><path d="M5 9h14M5 15h14" /></svg>;
export const IconArrow = ({ size = 15 }: P) => <svg {...base(size, 1.8)} className="dir-icon"><path d="M9 5.5l6.5 6.5L9 18.5" /></svg>;
export const IconBack = ({ size = 14 }: P) => <svg {...base(size)} className="dir-icon"><path d="M15 5.5L8.5 12l6.5 6.5" /></svg>;
export const IconPlay = ({ size = 15, stroke = 1.8 }: P) => <svg {...base(size, stroke)}><path d="M8 5.5v13l10-6.5z" /></svg>;
export const IconCheck = ({ size = 15, stroke = 1.8 }: P) => <svg {...base(size, stroke)}><path d="M4 12.5l5 5L20 6.5" /></svg>;
export const IconPause = ({ size = 14 }: P) => <svg {...base(size)}><path d="M9 5v14M15 5v14" /></svg>;
export const IconStuck = ({ size = 14 }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.4M12 17h.01" /></svg>
);
export const IconMic = ({ size = 14 }: P) => (
  <svg {...base(size)}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>
);
export const IconMoon = ({ size = 14 }: P) => <svg {...base(size)}><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>;
export const IconRefresh = ({ size = 14 }: P) => <svg {...base(size)}><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5" /></svg>;
export const IconClose = ({ size = 18 }: P) => <svg {...base(size, 1.5)}><path d="M6 6l12 12M18 6L6 18" /></svg>;
export const IconPlus = ({ size = 16 }: P) => <svg {...base(size, 1.6)}><path d="M12 5v14M5 12h14" /></svg>;
export const IconGrip = ({ size = 16 }: P) => (
  <svg {...base(size, 1.6)}><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth={2.6} /></svg>
);
/** Today's steps: a short list, each line led by a dot. */
export const IconSteps = ({ size = 15 }: P) => (
  <svg {...base(size, 1.6)}>
    <path d="M10 7h10M10 12h10M10 17h10" />
    <circle cx="5" cy="7" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="5" cy="12" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="5" cy="17" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);

/* ───────── wheel icons (the round controls around the planet) ─────────
   Each takes its size and stroke, so the same drawing serves the 30 px button and the 240 px flash. */
type W = { size?: number; stroke?: number };
const wheel = (size: number, stroke: number, vb = '0 0 24 24') => ({
  width: size,
  height: size,
  viewBox: vb,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: stroke,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  style: { overflow: 'visible' as const, flex: 'none' as const },
});
export const WIconTasks = ({ size = 30, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}>
    <path d="M9.1 5h12M9.1 12h12M9.1 19h12" />
    <circle cx="3.1" cy="5" r="0.25" /><circle cx="3.1" cy="12" r="0.25" /><circle cx="3.1" cy="19" r="0.25" />
  </svg>
);
export const WIconSplit = ({ size = 30, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}><circle cx="6.2" cy="12" r="3.7" /><circle cx="17.8" cy="12" r="3.7" /></svg>
);
export const WIconDone = ({ size = 34, stroke = 2.3 }: W) => (
  <svg {...wheel(size, stroke, '0 0.3 26 26')}><path d="M5.5 13.8L10.6 18.8L20.5 7.8" /></svg>
);
/** "I didn't do it": a plain ×, drawn to match the other wheel icons. */
export const WIconSkip = ({ size = 28, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}><path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" /></svg>
);
export const WIconPause = ({ size = 34, stroke = 2.3 }: W) => (
  <svg {...wheel(size, stroke, '0 0 26 26')}><path d="M9.5 6.5V19.5M16.5 6.5V19.5" /></svg>
);
export const WIconPlay = ({ size = 34, stroke = 2.3 }: W) => (
  <svg {...wheel(size, stroke, '0 0 26 26')}><path d="M8 5.4V20.6L20.6 13Z" fill="currentColor" /></svg>
);
/** Forward on the input screen once there is text: a play shape with round corners (mirrored in Hebrew). */
export const WIconGo = ({ size = 31, stroke = 3.6 }: W) => (
  <svg {...wheel(size, stroke, '0 0 26 26')} className="dir-icon"><path d="M9 7V19L18.8 13Z" fill="currentColor" /></svg>
);
export const WIconMenu = ({ size = 30, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}><path d="M3 5H21M3 12H21M3 19H21" /></svg>
);
export const WIconLater = ({ size = 29, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}><path d="M4 5.5H20V20.5H4Z" /><path d="M4 10.5H20" /><path d="M8.5 3V7M15.5 3V7" /><path d="M14 15.5H15.5" /></svg>
);
export const WIconNext = ({ size = 31, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)} className="dir-icon"><path d="M8.5 4.5L16 12L8.5 19.5" /></svg>
);
export const WIconBack = ({ size = 31, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)} className="dir-icon"><path d="M15.5 4.5L8 12L15.5 19.5" /></svg>
);
export const WIconVoice = ({ size = 30, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}>
    <path d="M12 2.5A3.2 3.2 0 0 0 8.8 5.7V11A3.2 3.2 0 0 0 15.2 11V5.7A3.2 3.2 0 0 0 12 2.5Z" /><path d="M5 11A7 7 0 0 0 19 11" /><path d="M12 18V21.5" />
  </svg>
);
export const WIconAdd = ({ size = 31, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}><path d="M12 3.5V20.5M3.5 12H20.5" /></svg>
);
export const WIconFocus = ({ size = 32, stroke = 2.3 }: W) => (
  <svg {...wheel(size, stroke)}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" /></svg>
);

/* ───────── menu icons: Bauhaus-like geometry — circle, square, triangle, half-circle ───────── */
type B = { size?: number };
const bh = (size = 24) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  style: { flex: 'none' as const },
});
/** back to focus: a point inside a circle */
export const BIconFocus = ({ size }: B) => <svg {...bh(size)}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" /></svg>;
/** today's steps: three points, one filled */
export const BIconSteps = ({ size }: B) => (
  <svg {...bh(size)}><circle cx="12" cy="5" r="2.6" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="2.6" /><circle cx="12" cy="19" r="2.6" /></svg>
);
/** add tasks: a square with a cross */
export const BIconAdd = ({ size }: B) => <svg {...bh(size)}><rect x="4" y="4" width="16" height="16" /><path d="M12 8v8M8 12h8" /></svg>;
/** schedule for later: a half-sun rising over a line */
/** Same calendar as the wheel's Schedule for later button, drawn at the menu's stroke. */
export const BIconLater = ({ size }: B) => <svg {...bh(size)}><path d="M4 5.5H20V20.5H4Z" /><path d="M4 10.5H20" /><path d="M8.5 3V7M15.5 3V7" /><path d="M14 15.5H15.5" /></svg>;
/** coming up: a quarter circle and a square, side by side */
export const BIconComing = ({ size }: B) => (
  <svg {...bh(size)}><path d="M3.5 20V10a8 8 0 0 1 8 8v2Z" fill="currentColor" stroke="none" /><rect x="13.5" y="12" width="7" height="8" /></svg>
);
/** split into smaller steps: one circle and two small ones */
export const BIconSplit = ({ size }: B) => (
  <svg {...bh(size)}><circle cx="8" cy="12" r="5" /><circle cx="17" cy="8" r="2.4" fill="currentColor" stroke="none" /><circle cx="17" cy="16" r="2.4" fill="currentColor" stroke="none" /></svg>
);
/** gallery: a frame holding a circle and a triangle */
export const BIconGallery = ({ size }: B) => (
  <svg {...bh(size)}><rect x="3.5" y="4.5" width="17" height="15" /><circle cx="9" cy="10" r="2.2" fill="currentColor" stroke="none" /><path d="M7 19.5l6-7 7.5 7" /></svg>
);
/** your pace: a triangle */
export const BIconPace = ({ size }: B) => <svg {...bh(size)}><path d="M12 4l8.5 15h-17Z" /><path d="M12 11.5l3.6 6.3H8.4Z" fill="currentColor" stroke="none" /></svg>;
/** account: a circle over a half-circle */
export const BIconAccount = ({ size }: B) => <svg {...bh(size)}><circle cx="12" cy="8" r="3.6" fill="currentColor" stroke="none" /><path d="M5 20a7 7 0 0 1 14 0Z" /></svg>;
/** install: a tall rectangle with a point */
export const BIconInstall = ({ size }: B) => <svg {...bh(size)}><rect x="7" y="3" width="10" height="18" rx="1" /><circle cx="12" cy="17" r="1.5" fill="currentColor" stroke="none" /></svg>;
/** language: two half-circles facing each other */
export const BIconLang = ({ size }: B) => (
  <svg {...bh(size)}><path d="M11 4a8 8 0 0 0 0 16Z" fill="currentColor" stroke="none" /><path d="M13 4a8 8 0 0 1 0 16Z" /></svg>
);
/** start over: a square turned on its corner, crossed */
export const BIconClear = ({ size }: B) => <svg {...bh(size)}><path d="M12 3.5l8.5 8.5-8.5 8.5L3.5 12Z" /><path d="M9.5 9.5l5 5M14.5 9.5l-5 5" /></svg>;
