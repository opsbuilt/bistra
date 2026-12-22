import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRandom, shuffle } from '../src/core/random.js';
import { applyResult } from '../src/core/adapt.js';
import { createStore, timerOn, MAX_PLAYERS } from '../src/core/store.js';
import { games, gamesFor } from '../src/core/registry.js';

const memory = (initial) => {
  const data = new Map(initial ? [['bistra', initial]] : []);
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};

test('same seed, same numbers; different seed, different numbers', () => {
  const take = (seed) => Array.from({ length: 5 }, seededRandom(seed));
  assert.deepEqual(take('2026-12-21'), take('2026-12-21'));
  assert.notDeepEqual(take('2026-12-21'), take('2026-12-22'));
  assert.ok(take('x').every((n) => n >= 0 && n < 1));
});

test('shuffle keeps every item, is fair and leaves the original alone', () => {
  const list = [0, 1, 2, 3];
  const first = [0, 0, 0, 0];
  const random = seededRandom('fair');
  for (let i = 0; i < 8000; i++) {
    const mixed = shuffle(list, random);
    assert.deepEqual([...mixed].sort(), list);
    first[mixed[0]]++;
  }
  assert.deepEqual(list, [0, 1, 2, 3]);
  assert.ok(first.every((n) => n > 1800 && n < 2200), first.join());
});

test('3 wins in a row suggest harder, 2 losses easier, never past the ends', () => {
  const play = (level, results) => results.reduce((state, result) => ({ level, ...applyResult(state, result) }), { level });
  assert.equal(play('easy', ['win', 'win']).suggest, null);
  assert.equal(play('easy', ['win', 'win', 'win']).suggest, 'medium');
  assert.equal(play('easy', ['win', 'win', 'loss', 'win']).suggest, null);
  assert.equal(play('hard', ['loss', 'loss']).suggest, 'medium');
  assert.equal(play('expert', ['win', 'win', 'win']).suggest, null);
  assert.equal(play('easy', ['loss', 'loss']).suggest, null);
  assert.equal(play('easy', ['win', 'win', 'neutral', 'win']).suggest, null, 'an average game breaks the row');
});

test('players: add up to 4, switch, delete', () => {
  const store = createStore(memory());
  assert.equal(store.player(), null);
  for (let i = 0; i < MAX_PLAYERS; i++) assert.ok(store.addPlayer({ name: `N${i}`, avatar: 'star', age: 'adult' }));
  assert.equal(store.addPlayer({ name: 'Five', avatar: 'star', age: 'adult' }), null);
  assert.equal(store.player().name, 'N3');
  store.removePlayer('p4');
  assert.equal(store.player().id, 'p1');
  assert.equal(store.addPlayer({ name: 'New', avatar: 'moon', age: 'senior' }).id, 'p4');
});

test('each player has their own level and bests', () => {
  const store = createStore(memory());
  store.addPlayer({ name: 'A', avatar: 'star', age: 'adult' });
  store.updateGame('memory-pairs', { level: 'hard', best: { x: 9 } });
  store.addPlayer({ name: 'B', avatar: 'moon', age: 'kids-young' });
  assert.equal(store.game('memory-pairs').level, 'easy');
  store.set('active', 'p1');
  assert.deepEqual(store.game('memory-pairs'), { level: 'hard', variant: null, wins: 0, losses: 0, played: 0, won: 0, best: { x: 9 } });
});

test('damaged or blocked storage never breaks the page', () => {
  for (const bad of ['{', 'null', '[]', '"x"', '{"players":[null,{"id":1},{"id":"p1","age":"??"}],"active":"p9"}']) {
    assert.deepEqual(createStore(memory(bad)).read().players, []);
  }
  const player = createStore(memory('{"players":[{"id":"p1","age":"adult","avatar":"<img>","name":"' + 'x'.repeat(99) + '","games":{"a":{"level":"no","wins":-1,"best":{"k":"z"}}}}]}')).player();
  assert.equal(player.avatar, 'circle');
  assert.equal(player.name.length, 16);
  assert.deepEqual(player.games.a, { level: 'easy', variant: null, wins: 0, losses: 0, played: 0, won: 0, best: {} });
  const blocked = createStore(null);
  blocked.addPlayer({ name: 'A', avatar: 'star', age: 'adult' });
  assert.equal(blocked.player().name, 'A');
});

test('timer: never for ages 5-8, on by default only for teens and adults', () => {
  assert.equal(timerOn({ age: 'kids-young', timer: true }), false);
  assert.deepEqual(['kids-older', 'adult', 'senior'].map((age) => timerOn({ age, timer: null })), [false, true, false]);
  assert.equal(timerOn({ age: 'senior', timer: true }), true);
});

test('v1 has 6 games; ages 5-8 get 5, without Word guess', () => {
  assert.equal(games.length, 6);
  assert.deepEqual(['kids-young', 'kids-older', 'adult', 'senior'].map((age) => gamesFor(age).length), [5, 6, 6, 6]);
  assert.ok(!gamesFor('kids-young').some((game) => game.id === 'word-guess'));
});

test('names: 16 visible characters, emoji never cut in half, control characters removed', async () => {
  const { shortName } = await import('../src/core/store.js');
  assert.equal(shortName('🦊'.repeat(20)), '🦊'.repeat(16));
  assert.equal(shortName('👩‍👧'.repeat(20)), '👩‍👧'.repeat(16));
  assert.equal(shortName('  Ana\u202e\u0007 '), 'Ana');
  assert.equal(shortName(null), '');
  assert.equal(shortName('Žiga Wójcik-Novak Kowalska'), 'Žiga Wójcik-Nova');
});
