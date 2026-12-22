// Daily puzzles: the same for everyone in an age group on the same day (DECISIONS #17). Free play stays adaptive.
import { seededRandom } from './random.js';

// Recipe version of the daily seed, by start date. Past dailies cannot be replayed, so a change only affects the day
// it goes live. tests/daily.test.js fingerprints one day's puzzles, so a change to any puzzle maker is noticed:
// release it just after midnight, or add a line here to start fresh puzzles from a set date.
const VERSIONS = [['2026-01-01', 1]];

/** Today on this device, as 2026-12-22. The day changes at local midnight. */
export function dayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** A day key moved by `n` days. */
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12));
}

/** Fixed level of the daily puzzle: Easy for children, Medium for adults and 65+. */
export const dailyLevel = (age) => (age.startsWith('kids') ? 'easy' : 'medium');

export function dailyVersion(day) {
  return VERSIONS.filter(([from]) => from <= day).at(-1)?.[1] ?? VERSIONS[0][1];
}

/** The random numbers of one daily puzzle. */
export const dailyRandom = (gameId, age, day) => seededRandom(`bistra|v${dailyVersion(day)}|${day}|${gameId}|${age}`);

/**
 * days: { '2026-12-22': ['sudoku', ...] }, the days with at least one finished daily.
 * current: days in a row up to today (or up to yesterday, while today is still open).
 */
export function streak(days, today = dayKey()) {
  const has = (key) => (days[key]?.length ?? 0) > 0;
  let day = has(today) ? today : addDays(today, -1);
  let current = 0;
  while (has(day)) {
    current++;
    day = addDays(day, -1);
  }
  return { current, today: has(today) };
}

/** Three games for the Today screen: today's dailies not yet done, different skills first, changing by day. */
export function suggestions(games, doneToday, day, count = 3) {
  const random = seededRandom(`today|${day}`);
  const order = [...games].map((game) => [random(), game]).sort((a, b) => a[0] - b[0]).map(([, game]) => game);
  const open = order.filter((game) => !doneToday.includes(game.id));
  const picked = [];
  for (const game of open) if (picked.length < count && !picked.some((p) => p.skill === game.skill)) picked.push(game);
  for (const game of [...open, ...order]) if (picked.length < count && !picked.includes(game)) picked.push(game);
  return picked;
}
