// How many whole seconds are left of a countdown that started at `startMs` and lasts `seconds`.
// Never below 0. Kept apart from the page so it can be tested.
export function secondsLeft(startMs: number, nowMs: number, seconds = 10): number {
  const passed = Math.floor((nowMs - startMs) / 1000);
  return Math.max(0, seconds - passed);
}
