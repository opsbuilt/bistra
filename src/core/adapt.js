// Adaptive difficulty: 3 wins in a row suggest a harder level, 2 losses in a row an easier one.
// It only suggests; the player decides.
export const LEVELS = ['easy', 'medium', 'hard', 'expert'];

/** record: { level, wins, losses }; result: 'win' | 'loss' | 'neutral'. Returns the new counts and a suggested level or null. */
export function applyResult({ level, wins = 0, losses = 0 }, result) {
  if (result === 'neutral') return { wins: 0, losses: 0, suggest: null }; // breaks the row
  const next = result === 'win' ? { wins: wins + 1, losses: 0 } : { wins: 0, losses: losses + 1 };
  const step = next.wins >= 3 ? 1 : next.losses >= 2 ? -1 : 0;
  if (!step) return { ...next, suggest: null };
  return { wins: 0, losses: 0, suggest: LEVELS[LEVELS.indexOf(level) + step] ?? null };
}
