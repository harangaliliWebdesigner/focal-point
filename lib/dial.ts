/** Focus lengths the circular dial snaps to: 3, 5, then every 5 minutes up to 90. */
export const DIAL_STEPS = [3, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90];

/** One step per 30° of turn: a full turn moves 12 steps. */
export const DEG_PER_STEP = 30;

export function nearestStep(minutes: number, steps: number[] = DIAL_STEPS) {
  let best = 0;
  steps.forEach((m, i) => {
    if (Math.abs(m - minutes) < Math.abs(steps[best] - minutes)) best = i;
  });
  return best;
}

/** During a focus interval the time left changes one minute at a time, 12° of turn per minute. */
export const MINUTE_STEPS = Array.from({ length: 90 }, (_, i) => i + 1);
export const DEG_PER_MINUTE = 12;
