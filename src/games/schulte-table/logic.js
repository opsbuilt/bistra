// Schulte table: rules only. Tested in tests/schulte-table.test.js.
import { shuffle } from '../../core/random.js';
import { PICTURE_SETS } from '../../core/pictures.js';

const SIDE = { easy: 4, medium: 5, hard: 6, expert: 7 };
// Ages 5-8: pictures instead of numbers; Expert has pictures that look alike.
const YOUNG = { easy: [9, 3], medium: [12, 3], hard: [16, 4], expert: [12, 3] };
const PICTURES = [...PICTURE_SETS.pictures, 'circle', 'triangle', 'square', 'cross'];

/** { cells: what is on each cell, order: the order to find them in, cols, pictures }. Numbers are 1, 2, 3... */
export function createTable({ age, level, random = Math.random }) {
  if (age === 'kids-young') {
    const [count, cols] = YOUNG[level];
    const cells = shuffle(level === 'expert' ? PICTURE_SETS.lookalikes : PICTURES, random).slice(0, count);
    return { cells, order: shuffle(cells, random), cols, pictures: true };
  }
  const cols = SIDE[level];
  const order = Array.from({ length: cols * cols }, (_, i) => i + 1);
  return { cells: shuffle(order, random), order, cols, pictures: false };
}

export class SchulteGame {
  constructor({ order }) {
    this.order = order;
    this.found = 0;
    this.mistakes = 0;
  }

  /** What to find now; undefined when finished. */
  get target() {
    return this.order[this.found];
  }

  get won() {
    return this.found === this.order.length;
  }

  /** True if this was the one to find. Tapping something found earlier is not a mistake. */
  tap(item) {
    if (this.won) return false;
    if (item === this.target) {
      this.found++;
      return true;
    }
    if (this.order.indexOf(item) > this.found) this.mistakes++;
    return false;
  }
}

/** Win or loss by mistakes, never by time. */
export function rate(mistakes, count) {
  if (mistakes <= 1) return 'win';
  return mistakes > Math.max(3, count / 6) ? 'loss' : 'neutral';
}
