// Text must stay readable: 4.5:1 for text, 3:1 for outlines and focus rings, in both themes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const tokens = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9A-F]{6})/gi)].map((m) => [m[1], m[2]]));
const split = css.indexOf("[data-theme='dark']");
const light = tokens(css.slice(0, split));
const themes = { light, dark: { ...light, ...tokens(css.slice(split)) } };

const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};
const SKILLS = ['memory', 'attention', 'spatial', 'maths', 'logic', 'words'];
const pairs = [
  ...['bg', 'card'].flatMap((back) => ['text', 'text-soft', ...SKILLS, 'success', 'error'].map((front) => [front, back, 4.5])),
  ['on-primary', 'primary', 4.5],
  ...['bg', 'card'].flatMap((back) => [['control-line', back, 3], ['focus', back, 3]]),
  ...[1, 2, 3, 4, 5, 6].map((n) => [`p${n}`, 'face', 4.5]),
];
for (const [name, theme] of Object.entries(themes)) {
  test(`${name} theme is readable`, () => {
    for (const [front, back, minimum] of pairs) {
      const value = contrast(theme[front], theme[back]);
      assert.ok(value >= minimum, `${front} on ${back}: ${value.toFixed(2)}, needs ${minimum}`);
    }
  });
}
