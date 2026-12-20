/** Focus lengths the circular dial snaps to: 3, 5, then every 5 minutes up to 90. */
export const DIAL_STEPS = [3, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90];

/** One step per 30° of turn: a full turn moves 12 steps. */
export const DEG_PER_STEP = 30;

export function nearestStep(minutes: number) {
  let best = 0;
  DIAL_STEPS.forEach((m, i) => {
    if (Math.abs(m - minutes) < Math.abs(DIAL_STEPS[best] - minutes)) best = i;
  });
  return best;
}
