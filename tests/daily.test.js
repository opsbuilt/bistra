import { test } from 'node:test';
import { createHash } from 'node:crypto';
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

// Fingerprints of the dailies of 2026-12-22. If this fails, a change altered how daily puzzles are made:
// fine if meant (see VERSIONS in src/core/daily.js), then update the fingerprints below.
const FINGERPRINTS = {
  'sudoku kids-young': '864a58b5b69d',
  'mental-maths kids-young': 'cf03bb8f3b0e',
  'schulte-table kids-young': '8a5ec41c21dd',
  'sliding-puzzle kids-young': '0879d0c4f6c8',
  'memory-pairs kids-young': '4a2bbb7e5c21',
  'word-guess kids-young': '46f00b2e0c9f',
  'sudoku kids-older': 'db8b967020f9',
  'mental-maths kids-older': '6b4534b204a1',
  'schulte-table kids-older': 'd221daab78bb',
  'sliding-puzzle kids-older': '0300c63c8dc1',
  'memory-pairs kids-older': '40ca1a265734',
  'word-guess kids-older': 'fe0013eaa21b',
  'sudoku adult': '5c2cf947e0f3',
  'mental-maths adult': 'bc1736b2d6fc',
  'schulte-table adult': '30c79c657320',
  'sliding-puzzle adult': 'a77b07d3c294',
  'memory-pairs adult': '7535930ec487',
  'word-guess adult': 'b78bc2119c8e',
  'sudoku senior': '7121dec49476',
  'mental-maths senior': '19cdea40f4e2',
  'schulte-table senior': '5e3dda19099a',
  'sliding-puzzle senior': 'e333291bfa0f',
  'memory-pairs senior': 'c7f297364847',
  'word-guess senior': 'ac73688d7680'
};

test('daily puzzles stay the same from one release to the next', () => {
  const day = '2026-12-22';
  for (const age of AGES) {
    const level = dailyLevel(age);
    const make = {
      sudoku: (random) => createSudoku({ size: age === 'kids-young' ? 4 : age === 'kids-older' ? 6 : 9, level, young: age === 'kids-young', random }).puzzle,
      'mental-maths': (random) => createRound({ age, level, random }),
      'schulte-table': (random) => createTable({ age, level, random }),
      'sliding-puzzle': (random) => createPuzzle({ age, level, random }),
      'memory-pairs': (random) => createBoard({ age, level, random }),
      'word-guess': (random) => [random(), random(), random()],
    };
    for (const [id, fn] of Object.entries(make)) {
      const print = createHash('sha256').update(JSON.stringify(fn(dailyRandom(id, age, day)))).digest('hex').slice(0, 12);
      assert.equal(print, FINGERPRINTS[`${id} ${age}`], `${id} ${age}`);
    }
  }
});
