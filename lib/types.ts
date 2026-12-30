export type Action = {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
  /** "I didn't do it": the step is passed over and does not count toward the reveal. */
  skipped?: boolean;
};

export type Sequence = {
  id: string;
  actions: Action[];
  index: number;
};

export type Artwork = {
  id: string;
  seed: number;
  number: number;
  revealed: number[];
  completedAt?: string;
  /** Which painting from public/paintings/paintings.json. Older artworks have none and stay generative. */
  paintingId?: string;
};

export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export type TimerState = {
  status: TimerStatus;
  durationMs: number;
  endsAt: number | null;
  remainingMs: number;
};

export type TomorrowPlan = {
  id?: string;
  forDate: string; // YYYY-MM-DD
  /** HH:MM, local. The plan is ready from this time on that day. Missing = from the start of the day. */
  at?: string;
  actions: Action[];
};

export type RevealEvent = {
  artwork: Artwork;
  newTiles: number[];
  completed: boolean;
};

export type AppData = {
  version: 1;
  introSeen: boolean;
  sequence: Sequence | null;
  backlog: Action[];
  artwork: Artwork;
  artworkCount: number;
  collection: Artwork[];
  /** Old single plan (kept so older saved data loads; moved into `plans` on load). */
  tomorrow: TomorrowPlan | null;
  /** Scheduled streaks, each waiting for its day and time. */
  plans?: TomorrowPlan[];
  prefs: { minutes: number };
  timer: TimerState;
  lastReveal: RevealEvent | null;
  /** Total finished streaks, ever. Never reset, never tied to consecutive days. */
  streaksDone?: number;
  updatedAt?: number;
};

export const GRID = 6;
export const TILE_COUNT = GRID * GRID;
