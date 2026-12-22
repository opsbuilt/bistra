// Sliding puzzle: rules only. Tested in tests/sliding-puzzle.test.js.
// tiles[position] = tile number 1, 2, 3...; 0 is the gap. Solved: 1, 2, 3 ... with the gap last.
import { shuffle } from '../../core/random.js';

const SIDE = { easy: 3, medium: 4, hard: 4, expert: 5 };
// Mixed by this many real moves (so always solvable). Without a number: fully mixed.
const STEPS = { young: { easy: 4, medium: 8, hard: 14, expert: 24 }, standard: { medium: 40 } };

export const solvedTiles = (side) => Array.from({ length: side * side }, (_, i) => (i + 1) % (side * side));
export const isSolved = (tiles) => tiles.every((tile, i) => tile === (i + 1) % tiles.length);

/** Positions next to the gap. */
export function neighbours(position, side) {
  const col = position % side;
  return [col > 0 && position - 1, col < side - 1 && position + 1, position >= side && position - side, position < side * (side - 1) && position + side].filter((n) => n !== false);
}

/** Half of all arrangements can never be solved; this tells which. */
export function isSolvable(tiles, side) {
  const list = tiles.filter(Boolean);
  let inversions = 0;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (list[i] > list[j]) inversions++;
  if (side % 2) return inversions % 2 === 0;
  const gapRowFromBottom = side - Math.floor(tiles.indexOf(0) / side);
  return (inversions + gapRowFromBottom) % 2 === 1;
}

function mixByMoves(side, steps, random) {
  const tiles = solvedTiles(side);
  let before = -1;
  for (let i = 0; i < steps; i++) {
    const gap = tiles.indexOf(0);
    const options = neighbours(gap, side).filter((position) => position !== before); // never straight back
    const from = options[Math.floor(random() * options.length)];
    [tiles[gap], tiles[from]] = [tiles[from], tiles[gap]];
    before = gap;
  }
  return tiles;
}

function mixFully(side, random) {
  const tiles = shuffle(solvedTiles(side), random);
  if (!isSolvable(tiles, side)) {
    const [a, b] = tiles[0] && tiles[1] ? [0, 1] : [2, 3]; // swapping two tiles makes it solvable
    [tiles[a], tiles[b]] = [tiles[b], tiles[a]];
  }
  return tiles;
}

export function createPuzzle({ age, level, random = Math.random }) {
  const young = age === 'kids-young';
  const side = young ? 3 : SIDE[level];
  const steps = STEPS[young ? 'young' : 'standard'][level];
  let tiles;
  do tiles = steps ? mixByMoves(side, steps, random) : mixFully(side, random);
  while (isSolved(tiles));
  return { side, tiles, steps: steps ?? null };
}

export class SlidingGame {
  constructor({ side, tiles }) {
    this.side = side;
    this.tiles = [...tiles];
    this.moves = 0;
  }

  get won() {
    return isSolved(this.tiles);
  }

  /** Slides the tile at `position`, and all tiles between it and the gap. Returns how many tiles moved. */
  slide(position) {
    const { side, tiles } = this;
    const gap = tiles.indexOf(0);
    const [row, col, gapRow, gapCol] = [Math.floor(position / side), position % side, Math.floor(gap / side), gap % side];
    if (this.won || position === gap || (row !== gapRow && col !== gapCol)) return 0;
    const step = row === gapRow ? Math.sign(col - gapCol) : Math.sign(row - gapRow) * side;
    let count = 0;
    for (let at = gap; at !== position; at += step) {
      tiles[at] = tiles[at + step];
      count++;
    }
    tiles[position] = 0;
    this.moves += count;
    return count;
  }
}

/** Win or loss by moves, never by time. */
export function rate(moves, { side, steps }) {
  const [good, weak] = steps ? [steps * 3, steps * 8] : { 3: [90, 220], 4: [220, 500], 5: [450, 1000] }[side];
  if (moves <= good) return 'win';
  return moves > weak ? 'loss' : 'neutral';
}
