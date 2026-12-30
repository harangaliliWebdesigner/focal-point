import { pickPainting } from './paintings';
import { Action, AppData, Artwork, GRID, Sequence, TILE_COUNT, TimerState } from './types';

export const STORAGE_KEY = 'focal-point:v1';

export const uid = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36));

export const idleTimer = (minutes: number): TimerState => ({
  status: 'idle',
  durationMs: minutes * 60_000,
  endsAt: null,
  remainingMs: minutes * 60_000,
});

/** A new painting to reveal, chosen at random from the ones not used yet (`used`: newest first). */
export const newArtwork = (number: number, used: (string | undefined)[] = []): Artwork => ({
  id: uid(),
  seed: Math.floor(Math.random() * 2 ** 31),
  number,
  revealed: [],
  paintingId: pickPainting(used),
});

/** Earlier versions drew generative artworks; give the one in progress a painting, keeping its revealed tiles. */
export function withPainting(d: AppData): AppData {
  if (d.artwork.paintingId) return d;
  return { ...d, artwork: { ...d.artwork, paintingId: pickPainting(d.collection.map((a) => a.paintingId)) } };
}

export const freshData = (introSeen = false): AppData => ({
  version: 1,
  introSeen,
  sequence: null,
  backlog: [],
  artwork: newArtwork(1),
  artworkCount: 1,
  collection: [],
  tomorrow: null,
  plans: [],
  prefs: { minutes: 5 },
  timer: idleTimer(5),
  lastReveal: null,
});

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshData();
    const parsed = JSON.parse(raw) as AppData;
    if (parsed?.version !== 1) return freshData();
    const d = withPainting({ ...freshData(), ...parsed });
    // one saved plan (older versions) → the list of scheduled streaks
    if (d.tomorrow) {
      d.plans = [...(d.plans ?? []), { ...d.tomorrow, id: d.tomorrow.id ?? uid() }];
      d.tomorrow = null;
    }
    d.plans = d.plans ?? [];
    return d;
  } catch {
    return freshData();
  }
}

export function saveData(d: AppData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* storage full or disabled */
  }
}

export const toActions = (list: { title: string; minutes: number }[]): Action[] =>
  list.map((a) => ({ id: uid(), title: a.title, minutes: a.minutes, done: false }));

/** Sequences hold ~4–6 actions. */
function sequenceSize(n: number) {
  if (n <= 6) return n;
  if (n === 7) return 4;
  return 5;
}

function takeSequence(list: Action[]): [Sequence | null, Action[]] {
  if (!list.length) return [null, []];
  const size = sequenceSize(list.length);
  return [{ id: uid(), actions: list.slice(0, size), index: 0 }, list.slice(size)];
}

/** Reveal a connected region of tiles so the reward reads as "a part of the picture". */
function growRegion(revealed: number[], count: number): number[] {
  const taken = new Set(revealed);
  const free = Array.from({ length: TILE_COUNT }, (_, i) => i).filter((i) => !taken.has(i));
  if (free.length <= count) return free;

  const neighbours = (i: number) => {
    const r = Math.floor(i / GRID), c = i % GRID;
    const out: number[] = [];
    if (r > 0) out.push(i - GRID);
    if (r < GRID - 1) out.push(i + GRID);
    if (c > 0) out.push(i - 1);
    if (c < GRID - 1) out.push(i + 1);
    return out;
  };

  // Prefer starting next to what is already visible, so the image grows organically.
  const edge = free.filter((i) => neighbours(i).some((n) => taken.has(n)));
  const pool = edge.length ? edge : free;
  const start = pool[Math.floor(Math.random() * pool.length)];

  const picked: number[] = [start];
  const pickedSet = new Set(picked);
  while (picked.length < count) {
    const frontier = picked
      .flatMap(neighbours)
      .filter((n) => !taken.has(n) && !pickedSet.has(n));
    const next = frontier.length
      ? frontier[Math.floor(Math.random() * frontier.length)]
      : free.find((i) => !pickedSet.has(i))!;
    picked.push(next);
    pickedSet.add(next);
  }
  return picked;
}

export type Act =
  | { type: 'hydrate'; data: AppData }
  | { type: 'introSeen' }
  | { type: 'addActions'; actions: Action[] }
  | { type: 'timerStart' }
  | { type: 'timerPause' }
  | { type: 'timerResume' }
  | { type: 'timerFinish' }
  | { type: 'timerExtend' }
  | { type: 'timerSet'; minutes: number }
  | { type: 'later' }
  | { type: 'complete'; skipped?: boolean }
  | { type: 'stuck'; actions: Action[] }
  | { type: 'clearReveal' }
  | { type: 'setMinutes'; minutes: number }
  | { type: 'saveTomorrow'; forDate: string; at?: string; actions: Action[]; id?: string }
  | { type: 'deletePlan'; id: string }
  | { type: 'activateTomorrow'; id?: string }
  | { type: 'reorder'; ids: string[] }
  | { type: 'editAction'; id: string; title: string }
  | { type: 'deleteAction'; id: string }
  | { type: 'insertAction'; title: string; at: number }
  | { type: 'clearTasks' }
  | { type: 'resetAll' };

/** Stamps every user change so the newest copy wins when syncing between devices. */
export function rootReducer(s: AppData, a: Act): AppData {
  if (a.type === 'hydrate') return withPainting(a.data);
  const next = reducer(s, a);
  if (a.type === 'introSeen') return next;
  return next === s ? s : { ...next, updatedAt: Date.now() };
}

export function reducer(s: AppData, a: Act): AppData {
  const now = Date.now();
  switch (a.type) {
    case 'hydrate':
      return a.data;

    case 'introSeen':
      return { ...s, introSeen: true };

    case 'addActions': {
      if (!a.actions.length) return s;
      if (!s.sequence) {
        const [seq, rest] = takeSequence([...s.backlog, ...a.actions]);
        // a new streak starts right away: the first step's timer is already running
        const ms = s.prefs.minutes * 60_000;
        return { ...s, sequence: seq, backlog: rest, timer: { status: 'running', durationMs: ms, endsAt: now + ms, remainingMs: ms } };
      }
      return { ...s, backlog: [...s.backlog, ...a.actions] };
    }

    case 'timerStart': {
      const ms = s.prefs.minutes * 60_000;
      return { ...s, timer: { status: 'running', durationMs: ms, endsAt: now + ms, remainingMs: ms } };
    }
    case 'timerPause': {
      if (s.timer.status !== 'running' || !s.timer.endsAt) return s;
      return { ...s, timer: { ...s.timer, status: 'paused', endsAt: null, remainingMs: Math.max(0, s.timer.endsAt - now) } };
    }
    case 'timerResume':
      return { ...s, timer: { ...s.timer, status: 'running', endsAt: now + s.timer.remainingMs } };
    case 'timerFinish':
      return { ...s, timer: { ...s.timer, status: 'finished', endsAt: null, remainingMs: 0 } };
    // the time left, changed by turning the point on the ring during a focus interval
    case 'timerSet': {
      const ms = Math.max(1, Math.min(90, Math.round(a.minutes))) * 60_000;
      const t = s.timer;
      if (t.status === 'running') return { ...s, timer: { ...t, durationMs: Math.max(t.durationMs, ms), endsAt: now + ms, remainingMs: ms } };
      if (t.status === 'paused') return { ...s, timer: { ...t, durationMs: Math.max(t.durationMs, ms), remainingMs: ms } };
      return s;
    }
    case 'timerExtend': {
      const ms = s.prefs.minutes * 60_000;
      return { ...s, timer: { status: 'running', durationMs: ms, endsAt: now + ms, remainingMs: ms } };
    }

    case 'later': {
      const seq = s.sequence;
      if (!seq || seq.actions.length - seq.index < 2) return s;
      const cur = seq.actions[seq.index];
      const actions = [...seq.actions.slice(0, seq.index), ...seq.actions.slice(seq.index + 1), cur];
      return { ...s, sequence: { ...seq, actions }, timer: idleTimer(s.prefs.minutes) };
    }

    case 'complete': {
      const seq = s.sequence;
      if (!seq) return s;
      const actions = seq.actions.map((x, i) => (i === seq.index ? { ...x, done: true, ...(a.skipped ? { skipped: true } : {}) } : x));
      const index = seq.index + 1;
      if (index < actions.length) {
        // the next step starts right away: no second decision between steps of one streak
        const ms = s.prefs.minutes * 60_000;
        return { ...s, sequence: { ...seq, actions, index }, timer: { status: 'running', durationMs: ms, endsAt: now + ms, remainingMs: ms } };
      }
      // Sequence complete -> reveal a meaningful part of the artwork, sized by the steps really done.
      // Steps marked "I didn't do it" don't count; a streak with none done reveals nothing.
      const doneCount = actions.filter((x) => !x.skipped).length;
      if (!doneCount) {
        const [nextSeq, rest] = takeSequence(s.backlog);
        const ms = s.prefs.minutes * 60_000;
        const timer: TimerState = nextSeq ? { status: 'running', durationMs: ms, endsAt: now + ms, remainingMs: ms } : idleTimer(s.prefs.minutes);
        return { ...s, sequence: nextSeq, backlog: rest, timer };
      }
      const count = Math.min(8, Math.max(doneCount === actions.length ? 3 : 1, Math.round(doneCount * 1.2)));
      const newTiles = growRegion(s.artwork.revealed, count);
      const revealed = [...s.artwork.revealed, ...newTiles];
      const completed = revealed.length >= TILE_COUNT;
      const art: Artwork = completed
        ? { ...s.artwork, revealed, completedAt: new Date().toISOString() }
        : { ...s.artwork, revealed };
      const [nextSeq, rest] = takeSequence(s.backlog);
      return {
        ...s,
        sequence: nextSeq,
        backlog: rest,
        timer: idleTimer(s.prefs.minutes),
        artwork: completed ? newArtwork(s.artworkCount + 1, [art.paintingId, ...s.collection.map((c) => c.paintingId)]) : art,
        artworkCount: completed ? s.artworkCount + 1 : s.artworkCount,
        collection: completed ? [art, ...s.collection] : s.collection,
        lastReveal: { artwork: art, newTiles, completed },
        streaksDone: (s.streaksDone ?? 0) + 1,
      };
    }

    case 'stuck': {
      const seq = s.sequence;
      if (!seq || !a.actions.length) return s;
      const actions = [...seq.actions.slice(0, seq.index), ...a.actions, ...seq.actions.slice(seq.index + 1)];
      return { ...s, sequence: { ...seq, actions }, timer: idleTimer(s.prefs.minutes) };
    }

    case 'clearReveal': {
      // closing the reveal: if the next streak is waiting, its first step starts right away
      if (s.sequence && s.timer.status === 'idle') {
        const ms = s.prefs.minutes * 60_000;
        return { ...s, lastReveal: null, timer: { status: 'running', durationMs: ms, endsAt: now + ms, remainingMs: ms } };
      }
      return { ...s, lastReveal: null };
    }

    case 'setMinutes': {
      const minutes = Math.min(90, Math.max(1, Math.round(a.minutes)));
      const timer = s.timer.status === 'idle' ? idleTimer(minutes) : s.timer;
      return { ...s, prefs: { ...s.prefs, minutes }, timer };
    }

    case 'saveTomorrow': {
      // with an id: an edited streak replaces the saved one
      const plan = { id: a.id ?? uid(), forDate: a.forDate, at: a.at, actions: a.actions };
      const plans = [...(s.plans ?? []).filter((p) => p.id !== plan.id), plan].sort((x, y) => planKey(x).localeCompare(planKey(y)));
      return { ...s, tomorrow: null, plans };
    }

    case 'deletePlan':
      return { ...s, plans: (s.plans ?? []).filter((p) => p.id !== a.id) };

    // a scheduled streak becomes today's: by id (Coming up → Start now), or the first one that is due
    case 'activateTomorrow': {
      const plans = s.plans ?? [];
      const plan = a.id ? plans.find((p) => p.id === a.id) : plans.find((p) => planDue(p));
      if (!plan) return s;
      return reducer({ ...s, tomorrow: null, plans: plans.filter((p) => p !== plan) }, { type: 'addActions', actions: plan.actions });
    }

    // Streak screen: the user reorders, rewords or removes the steps that are still ahead.
    case 'reorder': {
      const seq = s.sequence;
      if (!seq) return s;
      const ahead = seq.actions.slice(seq.index);
      const byId = new Map(ahead.map((x) => [x.id, x]));
      const ordered = a.ids.map((id) => byId.get(id)).filter(Boolean) as Action[];
      if (ordered.length !== ahead.length) return s;
      const actions = [...seq.actions.slice(0, seq.index), ...ordered];
      const currentChanged = ahead[0]?.id !== ordered[0]?.id;
      return {
        ...s,
        sequence: { ...seq, actions },
        timer: currentChanged && s.timer.status !== 'idle' ? idleTimer(s.prefs.minutes) : s.timer,
      };
    }

    case 'editAction': {
      const seq = s.sequence;
      const title = a.title.trim();
      if (!seq || !title) return s;
      return { ...s, sequence: { ...seq, actions: seq.actions.map((x) => (x.id === a.id ? { ...x, title } : x)) } };
    }

    // A step the user adds by hand, placed at a position among the steps still ahead (0 = the current one).
    case 'insertAction': {
      const seq = s.sequence;
      const title = a.title.trim();
      if (!seq || !title) return s;
      const at = seq.index + Math.max(0, Math.min(seq.actions.length - seq.index, a.at));
      const step: Action = { id: uid(), title, minutes: 5, done: false };
      const actions = [...seq.actions.slice(0, at), step, ...seq.actions.slice(at)];
      const currentChanged = at === seq.index;
      return {
        ...s,
        sequence: { ...seq, actions },
        timer: currentChanged && s.timer.status !== 'idle' ? idleTimer(s.prefs.minutes) : s.timer,
      };
    }

    case 'deleteAction': {
      const seq = s.sequence;
      if (!seq) return s;
      const pos = seq.actions.findIndex((x) => x.id === a.id);
      if (pos < seq.index) return s; // finished steps stay
      const actions = seq.actions.filter((x) => x.id !== a.id);
      const wasCurrent = pos === seq.index;
      if (actions.length <= seq.index) {
        // Nothing left in this sequence: move on quietly (no reveal for removed steps).
        const [nextSeq, rest] = takeSequence(s.backlog);
        return { ...s, sequence: nextSeq, backlog: rest, timer: idleTimer(s.prefs.minutes) };
      }
      return {
        ...s,
        sequence: { ...seq, actions },
        timer: wasCurrent ? idleTimer(s.prefs.minutes) : s.timer,
      };
    }

    case 'clearTasks':
      return { ...s, sequence: null, backlog: [], timer: idleTimer(s.prefs.minutes) };

    case 'resetAll':
      return freshData(true);
  }
}

export const localDate = (d = new Date()) => {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

export const tomorrowDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return localDate(d);
};

/** Sort key and due check for scheduled streaks (local date + HH:MM). */
export const planKey = (p: { forDate: string; at?: string }) => `${p.forDate}T${p.at ?? '00:00'}`;
export const planDue = (p: { forDate: string; at?: string; actions: unknown[] }, now = new Date()) => {
  if (!p.actions.length) return false;
  const z = (n: number) => String(n).padStart(2, '0');
  return planKey(p) <= `${localDate(now)}T${z(now.getHours())}:${z(now.getMinutes())}`;
};
