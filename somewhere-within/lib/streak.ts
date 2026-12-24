// How a streak is counted. Kept apart from everything else so it can be tested on its own.
const at = (d: string) => { const [y, m, x] = d.split('-').map(Number); return Date.UTC(y, m - 1, x); };
export const shift = (d: string, n: number) => new Date(at(d) + n * 864e5).toISOString().slice(0, 10);
const gap = (a: string, b: string) => Math.abs(at(a) - at(b)) / 864e5;

/**
 * Days kept in a row, ending today. Today doesn't count against anyone until it's over.
 * One quiet day is forgiven, as long as the quiet days are at least a week apart. It isn't counted, it just doesn't end things.
 */
export function streak(kept: (d: string) => boolean, today: string): number {
  let d = kept(today) ? today : shift(today, -1), days = 0, quiet = '';
  for (;;) {
    if (kept(d)) days++;
    else if ((quiet && gap(quiet, d) < 7) || !kept(shift(d, -1))) return days;
    else quiet = d;
    d = shift(d, -1);
  }
}
export function longest(days: string[]): number {
  const set = new Set(days), has = (d: string) => set.has(d);
  return days.reduce((best, d) => (has(shift(d, 1)) ? best : Math.max(best, streak(has, d))), 0);
}
