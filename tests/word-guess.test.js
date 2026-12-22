import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mark, letterStates, WordGame, KEYBOARDS, LENGTH, TRIES, ALPHABETS, rate } from '../src/games/word-guess/logic.js';

const read = (file) => readFileSync(new URL(`../src/games/word-guess/words/${file}`, import.meta.url), 'utf8');
const blocked = JSON.parse(readFileSync(new URL('../scripts/words/blocked.json', import.meta.url), 'utf8'));
const skip = JSON.parse(readFileSync(new URL('../scripts/words/skip.json', import.meta.url), 'utf8'));

test('marks: right place, elsewhere, and repeated letters counted only as often as they appear', () => {
  assert.deepEqual(mark('crane', 'crane'), ['right', 'right', 'right', 'right', 'right']);
  assert.deepEqual(mark('eerie', 'there'), ['elsewhere', 'no', 'elsewhere', 'no', 'right']);
  assert.deepEqual(mark('speed', 'abide'), ['no', 'no', 'elsewhere', 'no', 'elsewhere']);
  assert.deepEqual(mark('žaba', 'baža'), ['elsewhere', 'right', 'elsewhere', 'right']);
});

test('the keyboard shows the best mark a letter has had', () => {
  const states = letterStates([{ guess: 'abc', marks: ['no', 'elsewhere', 'no'] }, { guess: 'bad', marks: ['right', 'no', 'no'] }]);
  assert.deepEqual(states, { a: 'no', b: 'right', c: 'no', d: 'no' });
});

test('a game: unknown and short words cost nothing, six tries at most', () => {
  const words = new Set(['leto', 'delo', 'svet', 'cena', 'film', 'voda', 'hiša']);
  const game = new WordGame({ answer: 'hiša', isWord: (w) => words.has(w) });
  assert.equal(game.guess('zzzz'), 'unknown');
  assert.equal(game.guess('hiš'), 'short');
  for (const word of ['leto', 'delo', 'svet', 'cena', 'film']) game.guess(word);
  assert.equal(game.rows.length, 5);
  game.guess('hiša');
  assert.ok(game.won && game.over);
  assert.equal(game.guess('voda'), 'over');
  assert.equal(TRIES, 6);
  assert.deepEqual([true, false].map(rate), ['win', 'loss']);
});

test('every keyboard has exactly the letters of its language, plus Check and Delete', () => {
  for (const [lang, rows] of Object.entries(KEYBOARDS)) {
    const keys = rows.join('');
    assert.equal(keys.replace(/[+-]/g, '').split('').sort().join(''), [...ALPHABETS[lang]].sort().join(''), lang);
    assert.ok(keys.includes('+') && keys.includes('-') && rows.every((row) => [...row].length <= 10));
  }
});

test('word lists: enough answers, right length and letters, each one an accepted guess, nothing blocked', () => {
  for (const lang of Object.keys(ALPHABETS)) {
    const answers = JSON.parse(read(`${lang}.json`));
    const letters = new RegExp(`^[${ALPHABETS[lang]}]+$`, 'u');
    for (const [level, list] of Object.entries(answers)) {
      assert.ok(list.length >= 365, `${lang} ${level}: ${list.length}`); // a year of daily puzzles
      assert.equal(new Set(list).size, list.length);
      const guesses = new Set(read(`${lang}-${LENGTH[level]}.txt`).split('\n'));
      for (const word of list) {
        assert.ok(letters.test(word) && [...word].length === LENGTH[level], `${lang} ${word}`);
        assert.ok(guesses.has(word), `${lang} ${word} is not an accepted guess`);
        assert.ok(!blocked[lang].some((bad) => word.startsWith(bad)) && !skip[lang].includes(word), `${lang} ${word} is blocked`);
      }
    }
  }
});

test('Romanian uses comma-below letters only', () => {
  for (const n of [4, 5, 6]) assert.ok(!/[şţŞŢ]/.test(read(`ro-${n}.txt`)));
});
