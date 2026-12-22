// Sudoku: rules, a puzzle maker and a solver that works like a person. Tested in tests/sudoku.test.js.
// A grid is an array of size × size numbers, row by row; 0 is empty.
// Difficulty = the hardest technique a person needs:
//   1 singles: a cell with one possible number, or a number with one possible place in a row, column or box
//   2 + locked candidates and naked pairs
//   3 + hidden pairs, naked triples and X-wing
// Every puzzle is solved by these techniques alone, so it has exactly one solution.
import { shuffle } from '../../core/random.js';
import bank from './bank.json' with { type: 'json' };

const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] }; // rows and columns of one box

/** Rows, columns and boxes (each a list of cell indices), and the peers of every cell. */
const shapes = new Map();
export function shape(size) {
  if (shapes.has(size)) return shapes.get(size);
  const [bh, bw] = BOX[size];
  const range = Array.from({ length: size }, (_, i) => i);
  const rows = range.map((r) => range.map((c) => r * size + c));
  const cols = range.map((c) => range.map((r) => r * size + c));
  const boxes = range.map((b) => {
    const top = Math.floor(b / (size / bw)) * bh;
    const left = (b % (size / bw)) * bw;
    return range.map((i) => (top + Math.floor(i / bw)) * size + left + (i % bw));
  });
  const units = [...rows, ...cols, ...boxes];
  const cellUnits = Array.from({ length: size * size }, (_, cell) => units.filter((unit) => unit.includes(cell)));
  const peers = cellUnits.map((list, cell) => [...new Set(list.flat())].filter((other) => other !== cell));
  const boxOf = Array.from({ length: size * size }, (_, cell) => boxes.findIndex((box) => box.includes(cell)));
  const result = { size, rows, cols, boxes, units, peers, boxOf, all: (1 << size) - 1 };
  shapes.set(size, result);
  return result;
}

const bits = (mask) => {
  const list = [];
  for (let n = 1; mask; n++, mask >>= 1) if (mask & 1) list.push(n);
  return list;
};
const count = (mask) => bits(mask).length;
const bit = (n) => 1 << (n - 1);

/** A random complete grid. */
export function makeSolution(size, random = Math.random) {
  const { peers } = shape(size);
  const grid = new Array(size * size).fill(0);
  const fill = (cell) => {
    if (cell === grid.length) return true;
    for (const n of shuffle(Array.from({ length: size }, (_, i) => i + 1), random)) {
      if (peers[cell].some((p) => grid[p] === n)) continue;
      grid[cell] = n;
      if (fill(cell + 1)) return true;
    }
    grid[cell] = 0;
    return false;
  };
  fill(0);
  return grid;
}

/** Possible numbers of every empty cell, as bit masks. */
export function candidates(grid, size) {
  const { peers, all } = shape(size);
  return grid.map((value, cell) => (value ? 0 : peers[cell].reduce((mask, p) => (grid[p] ? mask & ~bit(grid[p]) : mask), all)));
}

/**
 * Solves like a person, using techniques up to `maxTier`.
 * Returns { solved, tier (hardest technique used), grid, steps (cells in the order found) }.
 */
export function logicSolve(start, size, maxTier = 3) {
  const s = shape(size);
  const grid = [...start];
  const cand = candidates(grid, size);
  let tier = 1;
  const steps = [];
  const place = (cell, n) => {
    grid[cell] = n;
    cand[cell] = 0;
    for (const p of s.peers[cell]) cand[p] &= ~bit(n);
    steps.push(cell);
  };
  const remove = (cells, mask) => {
    let changed = false;
    for (const cell of cells) if (cand[cell] & mask) cand[cell] &= ~mask, changed = true;
    return changed;
  };
  const singles = () => {
    for (let cell = 0; cell < grid.length; cell++) if (!grid[cell] && count(cand[cell]) === 1) return place(cell, bits(cand[cell])[0]), true;
    for (const unit of s.units) for (let n = 1; n <= size; n++) {
      const spots = unit.filter((cell) => cand[cell] & bit(n));
      if (spots.length === 1) return place(spots[0], n), true;
    }
    return false;
  };
  const tier2 = () => {
    // Locked candidates: in a box, the number fits only in one row or column, so not elsewhere in that line; and the other way round.
    for (let n = 1; n <= size; n++) {
      for (const [b, box] of s.boxes.entries()) {
        const spots = box.filter((cell) => cand[cell] & bit(n));
        if (spots.length < 2) continue;
        for (const lines of [s.rows, s.cols]) {
          const line = lines.find((l) => spots.every((cell) => l.includes(cell)));
          if (line && remove(line.filter((cell) => s.boxOf[cell] !== b), bit(n))) return true;
        }
      }
      for (const line of [...s.rows, ...s.cols]) {
        const spots = line.filter((cell) => cand[cell] & bit(n));
        if (spots.length < 2 || !spots.every((cell) => s.boxOf[cell] === s.boxOf[spots[0]])) continue;
        if (remove(s.boxes[s.boxOf[spots[0]]].filter((cell) => !line.includes(cell)), bit(n))) return true;
      }
    }
    return nakedSets(2);
  };
  // Naked pair/triple: k cells in a unit with only k numbers between them; those numbers go nowhere else in the unit.
  const nakedSets = (k) => {
    for (const unit of s.units) {
      const open = unit.filter((cell) => !grid[cell] && count(cand[cell]) <= k);
      for (const group of combos(open, k)) {
        const mask = group.reduce((m, cell) => m | cand[cell], 0);
        if (count(mask) === k && remove(unit.filter((cell) => !group.includes(cell)), mask)) return true;
      }
    }
    return false;
  };
  const tier3 = () => {
    // Hidden pair: two numbers that fit only in the same two cells of a unit; those cells hold nothing else.
    for (const unit of s.units) {
      const where = Array.from({ length: size }, (_, i) => unit.filter((cell) => cand[cell] & bit(i + 1)));
      for (let a = 1; a <= size; a++) for (let b = a + 1; b <= size; b++) {
        const [x, y] = [where[a - 1], where[b - 1]];
        if (x.length !== 2 || y.length !== 2 || x[0] !== y[0] || x[1] !== y[1]) continue;
        const keep = bit(a) | bit(b);
        if (remove(x, ~keep & s.all)) return true;
      }
    }
    if (nakedSets(3)) return true;
    // X-wing: in two rows a number fits only in the same two columns, so not elsewhere in those columns (and rows/columns swapped).
    for (const [lines, cross] of [[s.rows, s.cols], [s.cols, s.rows]]) for (let n = 1; n <= size; n++) {
      const spots = lines.map((line) => line.map((cell, i) => (cand[cell] & bit(n) ? i : -1)).filter((i) => i >= 0));
      for (let a = 0; a < size; a++) for (let b = a + 1; b < size; b++) {
        if (spots[a].length !== 2 || spots[b].length !== 2 || spots[a][0] !== spots[b][0] || spots[a][1] !== spots[b][1]) continue;
        const others = spots[a].flatMap((i) => cross[i].filter((cell) => !lines[a].includes(cell) && !lines[b].includes(cell)));
        if (remove(others, bit(n))) return true;
      }
    }
    return false;
  };
  for (;;) {
    if (singles()) continue;
    if (maxTier >= 2 && tier2()) { tier = Math.max(tier, 2); continue; }
    if (maxTier >= 3 && tier3()) { tier = 3; continue; }
    break;
  }
  return { solved: grid.every(Boolean), tier, grid, steps };
}

function* combos(list, k, from = 0, picked = []) {
  if (picked.length === k) return yield picked;
  for (let i = from; i < list.length; i++) yield* combos(list, k, i + 1, [...picked, list[i]]);
}

// What each level asks: the technique needed and how many given numbers stay at least.
// young: ages 5-8, a 4 × 4 board with pictures and many givens.
const LEVELS = {
  4: { easy: [1, 10], medium: [1, 8], hard: [1, 6], expert: [1, 0] },
  young: { easy: [1, 12], medium: [1, 10], hard: [1, 8], expert: [1, 6] },
  6: { easy: [1, 20], medium: [1, 14], hard: [2, 0], expert: [3, 0] },
  9: { easy: [1, 36], medium: [1, 0], hard: [2, 0], expert: [3, 0] },
};

/** Takes numbers away while the puzzle stays solvable with techniques up to `tier`. */
function dig(solution, size, tier, least, random) {
  const puzzle = [...solution];
  let given = puzzle.length;
  const half = Math.ceil(puzzle.length / 2);
  for (const cell of shuffle(Array.from({ length: half }, (_, i) => i), random)) {
    const pair = size === 4 ? [cell, puzzle.length - 1 - cell].filter((c, i, a) => a.indexOf(c) === i) : [...new Set([cell, puzzle.length - 1 - cell])]; // symmetric, like printed puzzles
    if (given - pair.length < least) continue;
    const kept = pair.map((c) => puzzle[c]);
    pair.forEach((c) => (puzzle[c] = 0));
    if (logicSolve(puzzle, size, tier).solved) given -= pair.length;
    else pair.forEach((c, i) => (puzzle[c] = kept[i]));
  }
  return puzzle;
}

/**
 * Shuffles a puzzle without changing how it is solved: renames the numbers, swaps rows inside a band, whole bands,
 * columns inside a stack, whole stacks, and (for square boxes) mirrors across the diagonal.
 */
export function reshuffle(grid, size, random = Math.random) {
  const [bh, bw] = BOX[size];
  const order = (groups, width) => shuffle(Array.from({ length: groups }, (_, i) => i), random).flatMap((g) => shuffle(Array.from({ length: width }, (_, i) => g * width + i), random));
  const rows = order(size / bh, bh);
  const cols = order(size / bw, bw);
  const names = [0, ...shuffle(Array.from({ length: size }, (_, i) => i + 1), random)];
  const flip = bh === bw && random() < 0.5;
  return grid.map((_, cell) => {
    let [r, c] = [Math.floor(cell / size), cell % size];
    if (flip) [r, c] = [c, r];
    return names[grid[rows[r] * size + cols[c]]];
  });
}

/** { size, puzzle, solution, tier }. Hard 6 × 6 and Expert come from the bank; the rest are made here, trying for one that needs the technique. */
export function createSudoku({ size, level, young = false, random = Math.random, attempts = 25, fresh = false }) {
  const [tier, least] = LEVELS[young ? 'young' : size][level];
  const banked = !fresh && bank[`${size}-${tier}`];
  if (banked) {
    const puzzle = reshuffle([...banked[Math.floor(random() * banked.length)]].map(Number), size, random);
    return { size, puzzle, solution: logicSolve(puzzle, size, tier).grid, tier };
  }
  let best = null;
  for (let attempt = 0; attempt < attempts && !(best?.tier >= tier); attempt++) {
    const solution = makeSolution(size, random);
    const puzzle = dig(solution, size, tier, least, random);
    const needed = logicSolve(puzzle, size, tier).tier;
    if (!best || needed > best.tier) best = { size, puzzle, solution, tier: needed };
  } // a fixed number of attempts, not a time limit: the same seed always gives the same puzzle
  return best;
}

/** Cells that clash with another cell in their row, column or box. */
export function clashes(grid, size) {
  const { peers } = shape(size);
  return grid.map((value, cell) => Boolean(value) && peers[cell].some((p) => grid[p] === value));
}

/** The next cell a person could find with singles, from what is filled in now (wrong entries ignored). */
export function hintCell(entries, solution, size) {
  const correct = entries.map((value, cell) => (value === solution[cell] ? value : 0));
  const { steps } = logicSolve(correct, size, 3);
  return steps.find((cell) => entries[cell] !== solution[cell]) ?? entries.findIndex((value, cell) => value !== solution[cell]);
}

/** Win without hints; with hints it counts as neither. */
export const rate = (hints) => (hints ? 'neutral' : 'win');
