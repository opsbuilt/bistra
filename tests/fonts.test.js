// Every letter the four languages need must be in the fonts we ship. Reads the real character map
// (cmap table) of the font files, so a font update that drops a letter fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

const LETTERS = 'čšžćđąęłńóśźżăâîșțČŠŽĆĐĄĘŁŃÓŚŹŻĂÂÎȘȚ„”“’–×';
const FONTS = [
  ['nunito', ['700', '800']],
  ['atkinson-hyperlegible-next', ['400', '700']],
];

/** Set of character codes in a WOFF2 file. */
function characters(path) {
  const file = readFileSync(path);
  const tables = file.readUInt16BE(12);
  const compressed = file.readUInt32BE(20);
  let at = 48;
  const base128 = () => {
    let value = 0;
    for (;;) {
      const byte = file[at++];
      value = value * 128 + (byte & 127);
      if (!(byte & 128)) return value;
    }
  };
  let offset = 0;
  let cmapAt = -1;
  for (let i = 0; i < tables; i++) {
    const flags = file[at++];
    const index = flags & 63;
    if (index === 63) at += 4;
    let length = base128();
    const version = flags >> 6;
    const glyphData = index === 10 || index === 11; // glyf, loca: "transformed" means version 0
    if (glyphData ? version === 0 : version !== 0) length = base128();
    if (index === 0) cmapAt = offset;
    offset += length;
  }
  const cmap = brotliDecompressSync(file.subarray(at, at + compressed)).subarray(cmapAt);
  const found = new Set();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const sub = cmap.subarray(cmap.readUInt32BE(8 + i * 8));
    const format = sub.readUInt16BE(0);
    if (format === 4) {
      const size = sub.readUInt16BE(6);
      for (let s = 0; s < size; s += 2) {
        const end = sub.readUInt16BE(14 + s);
        const start = sub.readUInt16BE(16 + size + s);
        for (let c = start; c <= end && c !== 0xffff; c++) found.add(c);
      }
    } else if (format === 12) {
      for (let g = 0; g < sub.readUInt32BE(12); g++) {
        const end = sub.readUInt32BE(20 + g * 12);
        for (let c = sub.readUInt32BE(16 + g * 12); c <= end; c++) found.add(c);
      }
    }
  }
  return found;
}

for (const [font, weights] of FONTS) {
  for (const weight of weights) {
    test(`${font} ${weight} has every letter for SL, PL and RO`, () => {
      const dir = new URL(`../node_modules/@fontsource/${font}/files/`, import.meta.url);
      const found = new Set(['latin', 'latin-ext'].flatMap((part) => [...characters(new URL(`${font}-${part}-${weight}-normal.woff2`, dir))]));
      const missing = [...LETTERS].filter((letter) => !found.has(letter.codePointAt(0)));
      assert.deepEqual(missing, []);
    });
  }
}
