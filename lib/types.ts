export type Action = {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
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
};

export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export type TimerState = {
  status: TimerStatus;
  durationMs: number;
  endsAt: number | null;
  remainingMs: number;
};

export type TomorrowPlan = {
  forDate: string; // YYYY-MM-DD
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
  tomorrow: TomorrowPlan | null;
  prefs: { minutes: number };
  timer: TimerState;
  lastReveal: RevealEvent | null;
  updatedAt?: number;
};

export const GRID = 6;
export const TILE_COUNT = GRID * GRID;
