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
