import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPuzzle, SlidingGame, isSolvable, isSolved, neighbours, solvedTiles, rate } from '../src/games/sliding-puzzle/logic.js';
import { seededRandom } from '../src/core/random.js';
import { LEVELS } from '../src/core/adapt.js';
import { solve } from '../scripts/play/sliding-puzzle.js';
import { AGES } from '../src/core/store.js';

test('the solvable rule is right: checked against every 3×3 position that can really be reached', () => {
  const reached = new Set([solvedTiles(3).join('')]);
  let edge = [...reached];
  while (edge.length) {
    const next = [];
    for (const key of edge) {
      const tiles = [...key].map(Number);
      const gap = tiles.indexOf(0);
      for (const from of neighbours(gap, 3)) {
        const copy = [...tiles];
        [copy[gap], copy[from]] = [copy[from], 0];
        const id = copy.join('');
        if (!reached.has(id)) reached.add(id), next.push(id);
      }
    }
    edge = next;
  }
  assert.equal(reached.size, 181440); // exactly half of 9!
  const random = seededRandom('rule');
  for (let i = 0; i < 5000; i++) {
    const tiles = solvedTiles(3).sort(() => random() - 0.5);
    assert.equal(isSolvable(tiles, 3), reached.has(tiles.join('')), tiles.join());
  }
});

test('real moves never change solvability on 4×4 and 5×5', () => {
  for (const side of [4, 5]) {
    const game = new SlidingGame({ side, tiles: solvedTiles(side) });
    const random = seededRandom(`walk${side}`);
    for (let i = 0; i < 3000; i++) {
      const options = neighbours(game.tiles.indexOf(0), side);
      if (game.won) game.tiles = (([a, b]) => { const s = solvedTiles(side); [s[a], s[b]] = [s[b], s[a]]; return s; })([side * side - 2, side * side - 1]);
      else game.slide(options[Math.floor(random() * options.length)]);
      assert.ok(isSolvable(game.tiles, side));
    }
    const swapped = solvedTiles(side);
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    assert.equal(isSolvable(swapped, side), false);
  }
});

test('every puzzle is solvable, complete and not already solved', () => {
  for (const age of AGES) for (const level of LEVELS) for (let i = 0; i < 200; i++) {
    const { side, tiles } = createPuzzle({ age, level });
    assert.deepEqual([...tiles].sort((a, b) => a - b), Array.from({ length: side * side }, (_, n) => n));
    assert.ok(isSolvable(tiles, side) && !isSolved(tiles));
  }
  assert.deepEqual(LEVELS.map((level) => createPuzzle({ age: 'adult', level }).side), [3, 4, 4, 5]);
  assert.deepEqual(LEVELS.map((level) => createPuzzle({ age: 'kids-young', level }).side), [3, 3, 3, 3]);
});

test('same seed, same puzzle', () => {
  const make = () => createPuzzle({ age: 'adult', level: 'expert', random: seededRandom('day') });
  assert.deepEqual(make(), make());
});

test('sliding: one tile, a whole row, and moves that are not possible', () => {
  const game = new SlidingGame({ side: 3, tiles: [1, 2, 3, 4, 5, 6, 0, 7, 8] });
  assert.equal(game.slide(1), 0);
  assert.equal(game.slide(6), 0);
  assert.equal(game.slide(8), 2);
  assert.deepEqual(game.tiles, [1, 2, 3, 4, 5, 6, 7, 8, 0]);
  assert.ok(game.won);
  assert.equal(game.slide(5), 0);
  assert.equal(game.moves, 2);
});

test('the solver of the browser check really solves 3×3 to 5×5', () => {
  for (const level of LEVELS) for (let i = 0; i < 10; i++) {
    const puzzle = createPuzzle({ age: 'adult', level });
    const game = new SlidingGame(puzzle);
    for (const tap of solve(puzzle.tiles, puzzle.side)) game.slide(tap);
    assert.ok(game.won);
  }
});

test('rating by moves', () => {
  assert.deepEqual([12, 13, 33].map((n) => rate(n, { side: 3, steps: 4 })), ['win', 'neutral', 'loss']);
  assert.deepEqual([90, 100, 221].map((n) => rate(n, { side: 3, steps: null })), ['win', 'neutral', 'loss']);
});
