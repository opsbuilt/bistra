// Every language must have every text, with the same {placeholders}, the right number of plural forms and the right letters.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { languages } from '../src/i18n/languages.js';
import { games } from '../src/core/registry.js';
import { PICTURE_SETS } from '../src/core/pictures.js';
import { AVATARS } from '../src/core/store.js';
import { setLanguage, t } from '../src/core/i18n.js';

const load = (code) => JSON.parse(readFileSync(new URL(`../src/i18n/${code}.json`, import.meta.url), 'utf8'));
const flatten = (node, prefix = '') => Object.entries(node).flatMap(([key, value]) => (typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[prefix + key, value]]));
const placeholders = (text) => [...new Set([...text.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort();
const english = new Map(flatten(load('en')));

for (const { code, forms } of languages) {
  const texts = new Map(flatten(load(code)));
  test(`${code}: same texts as English`, () => assert.deepEqual([...texts.keys()].sort(), [...english.keys()].sort()));
  test(`${code}: placeholders, plural forms, letters`, () => {
    for (const [key, text] of texts) {
      assert.ok(text.trim(), `${key} is empty`);
      assert.deepEqual(placeholders(text), placeholders(english.get(key)), key);
      for (const [, options] of text.matchAll(/\{\w+\|([^}]*)\}/g)) assert.equal(options.split('|').length, forms.length, key);
      assert.doesNotMatch(text, /[şţŞŢ]/, `${key}: use comma-below ș ț`);
    }
  });
  test(`${code}: plural forms exist in the language`, () => {
    const real = new Intl.PluralRules(code).resolvedOptions().pluralCategories;
    assert.ok(forms.every((form) => real.includes(form)));
  });
}

test('plurals pick the right form', () => {
  const moves = (code, n) => (setLanguage(code, load(code)), t('game.moves', { n }));
  assert.deepEqual([0, 1, 2, 3, 5, 101].map((n) => moves('sl', n)), ['0 potez', '1 poteza', '2 potezi', '3 poteze', '5 potez', '101 poteza']);
  assert.deepEqual([1, 3, 5, 12, 22].map((n) => moves('pl', n)), ['1 ruch', '3 ruchy', '5 ruchów', '12 ruchów', '22 ruchy']);
  assert.deepEqual([1, 12, 20].map((n) => moves('ro', n)), ['1 mutare', '12 mutări', '20 de mutări']);
});

test('every game and picture has a name', () => {
  for (const { id, load: ready } of games) for (const key of ready ? ['name', 'title', 'description', 'how.0'] : ['name']) assert.ok(english.has(`games.${id}.${key}`), `${id}.${key}`);
  for (const id of [...PICTURE_SETS.pictures, ...PICTURE_SETS.shapes, ...AVATARS]) assert.ok(english.has(`pictures.${id}`), id);
});

test('every text used in the code exists', () => {
  const src = new URL('../src/', import.meta.url);
  const code = readdirSync(src, { recursive: true }).filter((file) => file.endsWith('.js')).map((file) => {
    const text = readFileSync(new URL(file.replaceAll('\\', '/'), src), 'utf8');
    const id = text.match(/const ID = '(games\.[\w-]+)'/)?.[1]; // games write `${ID}.key`
    return id ? text.replace(/const ID = .*/, '').replace(/`\$\{ID\}\.([\w.]+)`/g, `'${id}.$1'`) : text;
  }).join('\n');
  const groups = Object.keys(load('en')).join('|');
  const used = [...code.matchAll(new RegExp(`'((?:${groups})\\.[\\w.-]+)'`, 'g'))].map((m) => m[1]);
  assert.ok(used.length > 50, `only ${used.length} found`);
  assert.deepEqual(used.filter((key) => !english.has(key)), []);
});

test('no health claims', () => {
  const claims = /dement|alzheimer|cognitive|smarter|\bIQ\b|brain health|kognitiv|poznawcz/i;
  for (const { code } of languages) for (const [key, text] of flatten(load(code))) assert.doesNotMatch(text, claims, `${code} ${key}`);
});
