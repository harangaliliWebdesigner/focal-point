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
export const IconArrow = ({ size = 15 }: P) => <svg {...base(size, 1.8)} className="dir-icon"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
export const IconBack = ({ size = 14 }: P) => <svg {...base(size)} className="dir-icon"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>;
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
  <svg {...wheel(size, stroke)}><path d="M9.6 3.6A8.8 8.8 0 0 0 9.6 20.4Z" /><path d="M14.4 3.6A8.8 8.8 0 0 1 14.4 20.4Z" /></svg>
);
export const WIconDone = ({ size = 34, stroke = 2.3 }: W) => (
  <svg {...wheel(size, stroke, '0 0.3 26 26')}><path d="M5.5 13.8L10.6 18.8L20.5 7.8" /></svg>
);
export const WIconPause = ({ size = 34, stroke = 2.3 }: W) => (
  <svg {...wheel(size, stroke, '0 0 26 26')}><path d="M9.5 6.5V19.5M16.5 6.5V19.5" /></svg>
);
export const WIconPlay = ({ size = 34, stroke = 2.3 }: W) => (
  <svg {...wheel(size, stroke, '0 0 26 26')}><path d="M8 5.4V20.6L20.6 13Z" fill="currentColor" /></svg>
);
export const WIconMenu = ({ size = 30, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}><path d="M3 5H21M3 12H21M3 19H21" /></svg>
);
export const WIconLater = ({ size = 29, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)}><path d="M4 5.5H20V20.5H4Z" /><path d="M4 10.5H20" /><path d="M8.5 3V7M15.5 3V7" /><path d="M14 15.5H15.5" /></svg>
);
export const WIconNext = ({ size = 31, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)} className="dir-icon"><path d="M3.5 12H20.5" /><path d="M13.5 5L20.5 12L13.5 19" /></svg>
);
export const WIconBack = ({ size = 31, stroke = 2.4 }: W) => (
  <svg {...wheel(size, stroke)} className="dir-icon"><path d="M20.5 12H3.5" /><path d="M10.5 5L3.5 12L10.5 19" /></svg>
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
