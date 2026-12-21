// Repeatable random numbers: the same seed always gives the same sequence. Phase 4 seeds it by date.

/** Returns a function like Math.random for a text or number seed. */
export function seededRandom(seed) {
  let h = 2166136261;
  for (const char of String(seed)) h = Math.imul(h ^ char.codePointAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let x = Math.imul(h ^ (h >>> 15), 1 | h);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** New shuffled copy (Fisher-Yates). */
export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
