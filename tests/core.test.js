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

test('saved data: damaged, old, hostile or huge values never break the app', async () => {
  const { createStore } = await import('../src/core/store.js');
  const storage = (value) => ({ getItem: () => value, setItem() {} });
  const bad = [
    '{not json', 'null', '42', '"text"', '[]', '{"players":"x"}', '{"players":[null,1,"a",[],{}]}',
    '{"players":[{"id":"p1","age":"adult","games":{"__proto__":{"level":"hard"},"sudoku":"x"},"days":{"x":1,"2026-12-22":"sudoku"}}]}',
    '{"players":[{"id":"p1","age":"adult","name":{"a":1}},{"id":"p1","age":"senior"},{"id":"../x","age":"adult"},{"id":"p2","age":"robot"}]}',
    JSON.stringify({ players: Array.from({ length: 50 }, (_, i) => ({ id: `p${i + 1}`, age: 'adult', name: 'x'.repeat(10000), days: Object.fromEntries(Array.from({ length: 2000 }, (_, d) => [`2020-01-${String(d).padStart(2, '0')}`, ['sudoku']])) })) }),
  ];
  for (const value of bad) {
    const data = createStore(storage(value)).read();
    assert.ok(Array.isArray(data.players) && data.players.length <= 4, value.slice(0, 40));
    for (const player of data.players) {
      assert.match(player.id, /^p\d+$/);
      assert.ok(player.name.length <= 16 * 4);
      assert.ok(Object.keys(player.days).length <= 400);
      assert.equal(Object.getPrototypeOf(player.games), Object.prototype);
    }
    assert.equal(new Set(data.players.map((p) => p.id)).size, data.players.length, 'one player per id');
  }
});

test('storage blocked or full: the app keeps working in memory for this visit', async () => {
  const { createStore } = await import('../src/core/store.js');
  const full = { getItem: () => null, setItem() { throw new Error('QuotaExceededError'); } };
  for (const storage of [null, full]) {
    const store = createStore(storage);
    store.addPlayer({ name: 'Ana', avatar: 'star', age: 'adult' });
    store.updateGame('sudoku', { played: 1 });
    store.finishDaily('sudoku', '2026-12-22');
    assert.equal(store.player().name, 'Ana');
    assert.equal(store.game('sudoku').played, 1);
    assert.deepEqual(store.player().days['2026-12-22'], ['sudoku']);
  }
});

test('two tabs: each change is made on the latest saved data, so neither overwrites the other', async () => {
  const { createStore } = await import('../src/core/store.js');
  const data = {};
  const shared = { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v) };
  const tabA = createStore(shared);
  const tabB = createStore(shared);
  tabA.addPlayer({ name: 'Ana', avatar: 'star', age: 'adult' });
  tabA.updateGame('sudoku', { played: 3 });
  tabB.updateGame('memory-pairs', { played: 2 });
  tabA.finishDaily('sudoku', '2026-12-22');
  tabB.finishDaily('word-guess', '2026-12-22');
  const fresh = createStore(shared);
  assert.equal(fresh.game('sudoku').played, 3);
  assert.equal(fresh.game('memory-pairs').played, 2);
  assert.deepEqual(fresh.player().days['2026-12-22'], ['sudoku', 'word-guess']);
});

test('delete everything removes the saved data, also when storage is blocked', async () => {
  const { createStore } = await import('../src/core/store.js');
  const data = {};
  const shared = { getItem: (k) => data[k] ?? null, setItem: (k, v) => (data[k] = v), removeItem: (k) => delete data[k] };
  const store = createStore(shared);
  store.addPlayer({ name: 'Ana', avatar: 'star', age: 'adult' });
  store.removeAll();
  assert.equal(data.bistra, undefined);
  assert.equal(store.read().players.length, 0);
  const blocked = createStore(null);
  blocked.addPlayer({ name: 'Ana', avatar: 'star', age: 'adult' });
  blocked.removeAll();
  assert.equal(blocked.read().players.length, 0);
});

test('the site cannot go live without a real contact address', async () => {
  const { execFileSync } = await import('node:child_process');
  const ask = (email) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', "const { launchProblems } = await import('./config/site.js'); console.log(JSON.stringify(launchProblems()))"], { env: { ...process.env, BISTRA_CONTACT_EMAIL: email }, encoding: 'utf8' }));
  assert.equal(ask('').length, 1);
  assert.equal(ask('nobody').length, 1);
  assert.equal(ask('someone@example.com').length, 0);
});
