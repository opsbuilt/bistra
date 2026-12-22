import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, addDays, dailyLevel, dailyRandom, dailyVersion, streak, suggestions } from '../src/core/daily.js';
import { createStore } from '../src/core/store.js';
import { games, gamesFor } from '../src/core/registry.js';
import { createSudoku } from '../src/games/sudoku/logic.js';
import { createRound } from '../src/games/mental-maths/logic.js';
import { createTable } from '../src/games/schulte-table/logic.js';
import { createPuzzle } from '../src/games/sliding-puzzle/logic.js';
import { createBoard } from '../src/games/memory-pairs/logic.js';
import { AGES } from '../src/core/store.js';

const memory = () => { const data = {}; return { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v) }; };

test('day keys: local date, month and year boundaries, leap day', () => {
  assert.equal(dayKey(new Date(2026, 11, 22, 23, 59)), '2026-12-22');
  assert.equal(dayKey(new Date(2026, 11, 23, 0, 0)), '2026-12-23');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(addDays('2026-03-29', 1), '2026-03-30'); // daylight saving change in Europe
});

test('daily puzzles: same date, game and age group give the same puzzle; another day or group a different one', () => {
  const day = '2026-12-22';
  for (const age of AGES) {
    const level = dailyLevel(age);
    const make = {
      sudoku: (random) => createSudoku({ size: age === 'kids-young' ? 4 : age === 'kids-older' ? 6 : 9, level, young: age === 'kids-young', random }).puzzle,
      maths: (random) => createRound({ age, level, random }),
      schulte: (random) => createTable({ age, level, random }),
      sliding: (random) => createPuzzle({ age, level, random }),
      memory: (random) => createBoard({ age, level, random }),
    };
    for (const [name, fn] of Object.entries(make)) {
      assert.deepEqual(fn(dailyRandom(name, age, day)), fn(dailyRandom(name, age, day)), `${name} ${age}`);
      assert.notDeepEqual(fn(dailyRandom(name, age, day)), fn(dailyRandom(name, age, addDays(day, 1))), `${name} ${age} next day`);
    }
  }
  assert.notEqual(dailyRandom('sudoku', 'adult', day)(), dailyRandom('sudoku', 'senior', day)());
  assert.deepEqual(AGES.map(dailyLevel), ['easy', 'easy', 'medium', 'medium']);
  assert.equal(dailyVersion('2026-12-22'), 1);
});

test('streak: counts days in a row, still alive until today ends', () => {
  const days = { '2026-12-19': ['sudoku'], '2026-12-20': ['sudoku'], '2026-12-21': ['word-guess'] };
  assert.deepEqual(streak(days, '2026-12-22'), { current: 3, today: false });
  assert.deepEqual(streak({ ...days, '2026-12-22': ['sudoku'] }, '2026-12-22'), { current: 4, today: true });
  assert.deepEqual(streak(days, '2026-12-23'), { current: 0, today: false });
  assert.deepEqual(streak({}, '2026-12-23'), { current: 0, today: false });
});

test('the store keeps finished days and the longest streak', () => {
  const store = createStore(memory());
  store.addPlayer({ name: 'A', avatar: 'star', age: 'adult' });
  for (const day of ['2026-12-20', '2026-12-21', '2026-12-22']) store.finishDaily('sudoku', day);
  store.finishDaily('word-guess', '2026-12-22');
  store.finishDaily('sudoku', '2026-12-25');
  const player = store.player();
  assert.deepEqual(player.days['2026-12-22'], ['sudoku', 'word-guess']);
  assert.equal(player.longest, 3);
});

test('Today: three different games, unfinished first, different skills, the same all day', () => {
  const list = gamesFor('adult');
  const a = suggestions(list, [], '2026-12-22');
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((g) => g.skill)).size, 3);
  assert.deepEqual(a, suggestions(list, [], '2026-12-22'));
  const done = a.map((g) => g.id);
  assert.ok(suggestions(list, done, '2026-12-22').every((g) => !done.includes(g.id)));
  assert.equal(suggestions(list, list.map((g) => g.id), '2026-12-22').length, 3); // all done: still three to show
  assert.equal(suggestions(gamesFor('kids-young'), [], '2026-12-22').length, 3);
  assert.ok(games.length >= 6);
});
