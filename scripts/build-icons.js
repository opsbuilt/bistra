// Writes the logo and icon files into public/. Run by hand after changing src/brand/symbol.js:
// `npm run build && npm run icons`. The results are committed.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import opentype from 'opentype.js';
import { symbol, INK, PAPER } from '../src/brand/symbol.js';
import { withBrowser, root } from './browser.js';

const out = (...path) => join(root, 'public', ...path);
mkdirSync(out('brand'), { recursive: true });
mkdirSync(out('icons'), { recursive: true });
const svg = (width, height, content) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${content}</svg>`;

// The word as outlines, so the logo looks the same without the font.
const data = readFileSync(join(root, 'node_modules/@fontsource/nunito/files/nunito-latin-800-normal.woff'));
const font = opentype.parse(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
const word = font.getPath('bistra', 78, 47, 48);
const width = Math.ceil(word.getBoundingBox().x2) + 2;
const logo = (tile, color) => svg(width, 64, `${symbol(tile)}<path d="${word.toPathData(2)}" fill="${color}"/>`);

writeFileSync(out('favicon.svg'), svg(64, 64, symbol()));
writeFileSync(out('brand', 'bistra-symbol.svg'), svg(64, 64, symbol()));
writeFileSync(out('brand', 'bistra-logo.svg'), logo('rounded', INK));
writeFileSync(out('brand', 'bistra-logo-reversed.svg'), logo('none', PAPER));

// Maskable: phones may cut off the outer 10% on each side, so the symbol is smaller on a full Ink square.
const maskable = svg(64, 64, `<rect width="64" height="64" fill="${INK}"/><g transform="translate(6.4 6.4) scale(0.8)">${symbol('none')}</g>`);
const icons = [
  ['icon-192.png', 192, svg(64, 64, symbol())],
  ['icon-512.png', 512, svg(64, 64, symbol())],
  ['icon-maskable-512.png', 512, maskable],
  ['apple-touch-icon.png', 180, svg(64, 64, symbol('full'))],
];
await withBrowser(4182, async ({ openTab }) => {
  const tab = await openTab();
  await tab.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const shoot = async (file, w, h, html) => {
    await tab.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await tab.run(`document.body.style.margin = 0; document.body.innerHTML = ${JSON.stringify(html)}; new Promise((r) => setTimeout(r, 150))`);
    writeFileSync(file, Buffer.from((await tab.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  };
  for (const [name, size, image] of icons) await shoot(out('icons', name), size, size, image.replace('<svg ', `<svg width="${size}" height="${size}" style="display:block" `));
  // `--preview <file>`: everything on one sheet, to look at.
  const preview = process.argv.indexOf('--preview');
  if (preview > 0) {
    const sized = (image, h) => image.replace('<svg ', `<svg height="${h}" `);
    const row = (back, ...items) => `<div style="background:${back};padding:24px;display:flex;gap:28px;align-items:center">${items.join('')}</div>`;
    await shoot(process.argv[preview + 1], 900, 560,
      row(PAPER, sized(logo('rounded', INK), 110)) + row(INK, sized(logo('none', PAPER), 110)) +
      row('#fff', ...[128, 64, 48, 32, 24, 16].map((h) => sized(svg(64, 64, symbol()), h)), `<div style="border-radius:50%;overflow:hidden;height:110px">${sized(maskable, 110)}</div>`));
  }
});
console.log('Logo and icons written to public/brand, public/icons and public/favicon.svg.');
