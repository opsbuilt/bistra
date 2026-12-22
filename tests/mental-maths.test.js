import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRound, MathsGame, rate, solve, QUESTIONS } from '../src/games/mental-maths/logic.js';
import { seededRandom } from '../src/core/random.js';
import { LEVELS } from '../src/core/adapt.js';
import { AGES } from '../src/core/store.js';

test('every answer is a whole number of 0 or more, sums do not repeat', () => {
  for (const age of AGES) for (const level of LEVELS) for (let i = 0; i < 200; i++) {
    const round = createRound({ age, level });
    assert.equal(round.length, QUESTIONS);
    const sums = round.filter((q) => q.op !== 'count'); // counting up to 5 has only five questions
    assert.equal(new Set(sums.map((q) => `${q.a}${q.op}${q.b}`)).size, sums.length);
    for (const q of round) {
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0, JSON.stringify(q));
      assert.equal(q.answer, solve(q));
    }
  }
});

test('ages 5-8: pictures only up to 10, three different answers with the right one among them', () => {
  for (const level of LEVELS) for (let i = 0; i < 200; i++) for (const q of createRound({ age: 'kids-young', level })) {
    assert.ok(['count', '+', '−'].includes(q.op));
    assert.ok(q.a <= 10 && (q.b ?? 0) <= 10 && q.answer <= 10);
    if (q.op !== 'count') assert.ok(q.a >= 1 && q.b >= 1, 'nothing to add or take is confusing');
    assert.equal(new Set(q.choices).size, 3);
    assert.ok(q.choices.includes(q.answer) && q.choices.every((n) => n >= 0));
  }
});

test('harder levels ask harder things; percentages only on Expert for grown-ups', () => {
  const ops = (age, level) => new Set(createRound({ age, level, random: seededRandom(level) }).map((q) => q.op));
  assert.deepEqual([...ops('adult', 'easy')].sort(), ['+', '−']);
  assert.ok(ops('adult', 'expert').has('%'));
  for (const age of ['kids-older', 'senior']) for (const level of ['easy', 'medium', 'hard']) assert.ok(!ops(age, level).has('%'));
  assert.deepEqual([...ops('kids-young', 'easy')], ['count']);
});

test('same seed, same questions', () => {
  const make = () => createRound({ age: 'senior', level: 'hard', random: seededRandom('day') });
  assert.deepEqual(make(), make());
});

test('answers: typed text is compared as a number, an empty answer is wrong', () => {
  const game = new MathsGame([{ answer: 12 }, { answer: 0 }, { answer: 3 }]);
  assert.equal(game.answer('12'), true);
  assert.equal(game.answer(''), false);
  assert.equal(game.answer(3), true);
  assert.ok(game.done);
  assert.equal(game.right, 2);
  assert.equal(game.answer(1), false);
});

test('rating: 8 of 10 is a win, under 5 a loss', () => {
  assert.deepEqual([10, 8, 7, 5, 4].map((n) => rate(n)), ['win', 'win', 'neutral', 'neutral', 'loss']);
});
