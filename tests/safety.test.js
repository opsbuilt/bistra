// Guards for the security rules in CLAUDE.md: text never becomes HTML or code, nothing loads from other websites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const files = (dir) => readdirSync(join(root, dir), { recursive: true })
  .map((file) => join(dir, String(file)))
  .filter((file) => /\.(js|css|html)$/.test(file));
const shipped = [...files('src'), 'public/init.js', 'scripts/build-pages.js'];
const read = (file) => readFileSync(join(root, file), 'utf8');

test('no way for text to become HTML or code', () => {
  const unsafe = /\.innerHTML|\.outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function\(|setTimeout\(\s*['"`]|DOMParser|createContextualFragment|srcdoc/;
  for (const file of shipped.filter((f) => f.endsWith('.js'))) {
    const lines = read(file).split('\n');
    lines.forEach((line, i) => {
      if (line.trim().startsWith('//')) return;
      assert.ok(!unsafe.test(line), `${file}:${i + 1}: ${line.trim()}`);
    });
  }
});

test('no inline styles or event handlers, which the security policy would block', () => {
  for (const file of shipped) {
    const text = read(file);
    assert.ok(!/\.style\s*=|\.style\.(?!setProperty|removeProperty)[a-zA-Z]+\s*=|setAttribute\(\s*['"]style/.test(text), `${file}: inline style`);
    assert.ok(!/setAttribute\(\s*['"]on[a-z]/.test(text), `${file}: event handler attribute`);
  }
});

test('nothing is loaded from another website', () => {
  for (const file of shipped.filter((f) => !f.endsWith('build-pages.js'))) {
    const text = read(file).replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '').replace(/http:\/\/www\.w3\.org\/[^'"`\s]*/g, '');
    assert.ok(!/(https?:)?\/\/[a-z0-9-]+\.[a-z]{2,}/i.test(text), `${file}: address of another website`);
  }
});

