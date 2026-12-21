// Memory pairs: rules only, no page elements. Tested in tests/memory-pairs.test.js.
import { shuffle } from '../../core/random.js';
import { PICTURE_SETS } from '../../core/pictures.js';

// Difficulty sets the number of cards; Expert adds pictures that look alike.
const SIZES = {
  standard: { easy: [12, 4], medium: [16, 4], hard: [20, 4], expert: [24, 4] },
  young: { easy: [6, 3], medium: [8, 4], hard: [12, 3], expert: [12, 3] }, // ages 5-8: 6 to 12 cards
};

/** Board for an age group and difficulty: { keys, cols, pairs }. `keys` lists the picture on each card. */
export function createBoard({ age, level, random = Math.random }) {
  const [cards, cols] = SIZES[age === 'kids-young' ? 'young' : 'standard'][level];
  const set = level === 'expert' ? 'lookalikes' : age.startsWith('kids') ? 'pictures' : 'shapes';
  const chosen = shuffle(PICTURE_SETS[set], random).slice(0, cards / 2);
  return { keys: shuffle([...chosen, ...chosen], random), cols, pairs: cards / 2 };
}

export class MemoryGame {
  constructor({ keys }) {
    this.keys = keys;
    this.found = new Set();
    this.up = []; // cards face up and not yet matched: 0, 1 or 2
    this.moves = 0;
  }

  get pairs() {
    return this.keys.length / 2;
  }

  get pairsFound() {
    return this.found.size / 2;
  }

  get won() {
    return this.found.size === this.keys.length;
  }

  /** Turns a card. Returns { type: 'ignored' | 'first' | 'match' | 'miss', hidden: cards turned back down }. */
  flip(index) {
    if (this.found.has(index) || this.up.includes(index) || !(index in this.keys)) return { type: 'ignored', hidden: [] };
    const hidden = this.up.length === 2 ? this.hide() : [];
    this.up.push(index);
    if (this.up.length === 1) return { type: 'first', hidden };
    this.moves++;
    const [a, b] = this.up;
    if (this.keys[a] !== this.keys[b]) return { type: 'miss', hidden };
    this.found.add(a).add(b);
    this.up = [];
    return { type: 'match', hidden };
  }

  /** Turns two unmatched cards face down again. */
  hide() {
    if (this.up.length < 2) return [];
    const cards = this.up;
    this.up = [];
    return cards;
  }
}

/** Win or loss for adaptive difficulty, by moves and never by time. In between counts as neither. */
export function rate(moves, pairs) {
  if (moves <= pairs * 2) return 'win';
  return moves > pairs * 3 ? 'loss' : 'neutral';
}
