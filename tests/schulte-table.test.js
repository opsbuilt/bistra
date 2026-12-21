import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTable, SchulteGame, rate } from '../src/games/schulte-table/logic.js';
import { seededRandom } from '../src/core/random.js';
import { LEVELS } from '../src/core/adapt.js';
import { AGES } from '../src/core/store.js';

test('every table is full, without repeats, and can be finished', () => {
  for (const age of AGES) for (const level of LEVELS) for (let i = 0; i < 30; i++) {
    const table = createTable({ age, level });
    assert.equal(table.cells.length % table.cols, 0);
    assert.equal(new Set(table.cells).size, table.cells.length);
    assert.deepEqual([...table.cells].sort(), [...table.order].sort());
    const game = new SchulteGame(table);
    while (!game.won) assert.ok(game.tap(game.target));
    assert.equal(game.mistakes, 0);
  }
});

test('sizes: 3×3 pictures for ages 5-8, up to 7×7 numbers for the others', () => {
  assert.deepEqual(LEVELS.map((level) => createTable({ age: 'senior', level }).cells.length), [16, 25, 36, 49]);
  assert.deepEqual(LEVELS.map((level) => createTable({ age: 'kids-young', level }).cells.length), [9, 12, 16, 12]);
  assert.deepEqual(createTable({ age: 'adult', level: 'easy' }).order.slice(0, 3), [1, 2, 3]);
});

test('same seed, same table', () => {
  const make = () => createTable({ age: 'kids-young', level: 'hard', random: seededRandom('day') });
  assert.deepEqual(make(), make());
});

test('a wrong tap counts once; tapping something already found does not', () => {
  const game = new SchulteGame({ order: [1, 2, 3] });
  assert.equal(game.tap(3), false);
  assert.equal(game.tap(1), true);
  assert.equal(game.tap(1), false);
  assert.equal(game.mistakes, 1);
  assert.equal(game.target, 2);
});

test('rating by mistakes', () => {
  assert.deepEqual([0, 1, 2, 4, 5].map((n) => rate(n, 25)), ['win', 'win', 'neutral', 'neutral', 'loss']);
  assert.equal(rate(8, 49), 'neutral');
});
