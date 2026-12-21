import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, MemoryGame, rate } from '../src/games/memory-pairs/logic.js';
import { seededRandom } from '../src/core/random.js';
import { AGES } from '../src/core/store.js';
import { LEVELS } from '../src/core/adapt.js';

test('every board has exactly two of each picture and full rows', () => {
  for (const age of AGES) for (const level of LEVELS) for (let i = 0; i < 50; i++) {
    const { keys, cols, pairs } = createBoard({ age, level });
    assert.equal(keys.length, pairs * 2);
    assert.equal(keys.length % cols, 0);
    const counts = Object.values(Object.groupBy(keys, (key) => key)).map((group) => group.length);
    assert.equal(counts.length, pairs);
    assert.ok(counts.every((n) => n === 2));
  }
});

test('ages 5-8 get 6 to 12 cards; everyone else 12 to 24, the same for all ages', () => {
  const sizes = (age) => LEVELS.map((level) => createBoard({ age, level }).keys.length);
  assert.deepEqual(sizes('kids-young'), [6, 8, 12, 12]);
  for (const age of ['kids-older', 'adult', 'senior']) assert.deepEqual(sizes(age), [12, 16, 20, 24]);
});

test('the same seed gives the same board', () => {
  const board = () => createBoard({ age: 'adult', level: 'hard', random: seededRandom('2026-12-21') });
  assert.deepEqual(board(), board());
});

test('match, miss, third card, repeated clicks and winning', () => {
  const game = new MemoryGame({ keys: ['a', 'b', 'a', 'b'] });
  assert.equal(game.flip(0).type, 'first');
  assert.equal(game.flip(0).type, 'ignored');
  assert.equal(game.flip(1).type, 'miss');
  assert.equal(game.moves, 1);
  assert.deepEqual(game.flip(2), { type: 'first', hidden: [0, 1] });
  assert.equal(game.flip(0).type, 'match');
  assert.equal(game.flip(2).type, 'ignored');
  assert.equal(game.flip(9).type, 'ignored');
  assert.equal(game.won, false);
  game.flip(1);
  game.flip(3);
  assert.equal(game.won, true);
  assert.equal(game.moves, 3);
});

test('one open card is not hidden by the timer', () => {
  const game = new MemoryGame({ keys: ['a', 'b', 'a', 'b'] });
  game.flip(0);
  assert.deepEqual(game.hide(), []);
  assert.deepEqual(game.up, [0]);
});

/** Share of 300 games rated `wanted` when `play` chooses the cards. */
function share(age, level, wanted, remember) {
  const random = seededRandom(`${age}-${level}-${wanted}`);
  let hits = 0;
  for (let i = 0; i < 300; i++) {
    const { keys } = createBoard({ age, level, random });
    const game = new MemoryGame({ keys });
    const seen = new Map();
    const pick = (list) => list[Math.floor(random() * list.length)];
    const open = () => keys.map((_, n) => n).filter((n) => !game.found.has(n) && !game.up.includes(n));
    const known = () => open().filter((n) => seen.has(n));
    const fresh = () => open().filter((n) => !seen.has(n));
    while (!game.won) {
      game.hide();
      let first = pick(open());
      let second;
      if (remember) {
        const pair = known().find((n) => known().some((m) => m !== n && keys[m] === keys[n]));
        first = pair ?? pick(fresh());
      }
      game.flip(first);
      seen.set(first, true);
      if (remember) second = known().find((n) => keys[n] === keys[first]) ?? pick(fresh());
      second ??= pick(open());
      game.flip(second);
      seen.set(second, true);
    }
    if (rate(game.moves, game.pairs) === wanted) hits++;
  }
  return hits / 300;
}

test('rating: perfect memory nearly always wins, random turning mostly loses', () => {
  for (const age of ['kids-young', 'adult']) for (const level of LEVELS) {
    assert.ok(share(age, level, 'win', true) > 0.95, `${age} ${level}: perfect memory should win`);
    if (level === 'easy') continue; // no easier level exists, so a loss there changes nothing
    assert.ok(share(age, level, 'loss', false) > 0.5, `${age} ${level}: random turning should lose (${share(age, level, 'loss', false)})`);
  }
});
