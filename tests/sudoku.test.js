import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSudoku, logicSolve, makeSolution, reshuffle, shape, clashes, hintCell, rate } from '../src/games/sudoku/logic.js';
import bank from '../src/games/sudoku/bank.json' with { type: 'json' };
import { seededRandom } from '../src/core/random.js';
import { LEVELS } from '../src/core/adapt.js';

const valid = (grid, size) => grid.every(Boolean) && !clashes(grid, size).some(Boolean);

/** Counts solutions by trying every number, up to 2: the honest check for "exactly one". */
function countSolutions(start, size) {
  const { peers } = shape(size);
  const grid = [...start];
  let found = 0;
  const go = () => {
    const cell = grid.indexOf(0);
    if (cell < 0) return void found++;
    for (let n = 1; n <= size && found < 2; n++) {
      if (peers[cell].some((p) => grid[p] === n)) continue;
      grid[cell] = n;
      go();
      grid[cell] = 0;
    }
  };
  go();
  return found;
}

test('complete grids follow the rules in all three sizes', () => {
  for (const size of [4, 6, 9]) for (let i = 0; i < 20; i++) assert.ok(valid(makeSolution(size), size));
});

test('every puzzle has exactly one solution, and it matches', () => {
  const random = seededRandom('unique');
  for (const size of [4, 6, 9]) for (const level of LEVELS) for (let i = 0; i < (size === 9 ? 4 : 12); i++) {
    const { puzzle, solution } = createSudoku({ size, level, random });
    assert.ok(valid(solution, size));
    assert.ok(puzzle.every((v, cell) => !v || v === solution[cell]));
    assert.equal(countSolutions(puzzle, size), 1, `${size} ${level} ${puzzle.join('')}`);
  }
});

test('difficulty: the technique needed rises with the level, and easier levels keep more numbers', () => {
  const random = seededRandom('levels');
  const tierOf = (size, level) => logicSolve(createSudoku({ size, level, random }).puzzle, size, 3).tier;
  for (let i = 0; i < 5; i++) {
    assert.equal(tierOf(9, 'easy'), 1);
    assert.equal(tierOf(9, 'medium'), 1);
    assert.equal(tierOf(9, 'hard'), 2);
    assert.equal(tierOf(9, 'expert'), 3);
    assert.equal(tierOf(6, 'expert'), 3);
    // The tier is really needed: with easier techniques alone the puzzle cannot be finished.
    const { puzzle } = createSudoku({ size: 9, level: 'expert', random });
    assert.equal(logicSolve(puzzle, 9, 2).solved, false);
  }
  const givens = (size, level, young) => createSudoku({ size, level, young, random }).puzzle.filter(Boolean).length;
  assert.ok(givens(9, 'easy') >= 36 && givens(9, 'easy') > givens(9, 'medium'));
  assert.deepEqual(LEVELS.map((level) => givens(4, level, true)), [12, 10, 8, 6]);
});

test('the bank: every puzzle is checked, and shuffling keeps it the same puzzle in disguise', () => {
  assert.ok(bank['9-3'].length >= 100 && bank['6-3'].length >= 50 && bank['6-2'].length >= 50);
  const random = seededRandom('bank');
  for (const [key, list] of Object.entries(bank)) {
    const [size, tier] = key.split('-').map(Number);
    for (const text of list.slice(0, 25)) {
      const puzzle = [...text].map(Number);
      assert.equal(countSolutions(puzzle, size), 1);
      const shuffled = reshuffle(puzzle, size, random);
      assert.equal(shuffled.filter(Boolean).length, puzzle.filter(Boolean).length);
      const result = logicSolve(shuffled, size, 3);
      assert.ok(result.solved && result.tier === tier, `${key} ${text}`);
    }
  }
});

test('same seed, same puzzle', () => {
  for (const level of LEVELS) {
    const make = () => createSudoku({ size: 9, level, random: seededRandom('day') }).puzzle;
    assert.deepEqual(make(), make());
  }
});

test('clashes and hints', () => {
  const { puzzle, solution } = createSudoku({ size: 4, level: 'expert', random: seededRandom('hint') });
  const grid = [...puzzle];
  const empty = grid.indexOf(0);
  const cell = hintCell(grid, solution, 4);
  assert.equal(grid[cell], 0);
  const row = Math.floor(empty / 4) * 4;
  const twin = [0, 1, 2, 3].map((i) => row + i).find((c) => grid[c]);
  if (twin !== undefined) {
    grid[empty] = grid[twin];
    assert.ok(clashes(grid, 4)[empty] && clashes(grid, 4)[twin]);
  }
  assert.deepEqual([0, 1, 3].map(rate), ['win', 'neutral', 'neutral']);
});
