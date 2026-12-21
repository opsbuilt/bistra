// Uses the built app like a person would, in every language × age group:
// first run, all 4 difficulties of Memory pairs played to the end, the suggestion of a harder level, settings, home.
// Every state is measured on a small phone, a phone and a desktop: nothing wider than the screen, no cut-off text, touch targets big enough, every control named.
// `node scripts/check-app.js --shots <folder>` also saves screenshots.
import { writeFileSync, mkdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { withBrowser, problemsIn } from './browser.js';
import { languages } from '../src/i18n/languages.js';
import { AGES } from '../src/core/store.js';
import { LEVELS } from '../src/core/adapt.js';

const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shots) mkdirSync(shots, { recursive: true });
const TAP = { 'kids-young': 64, 'kids-older': 48, adult: 48, senior: 56 };
const SCREENS = { small: [320, 640, true], phone: [375, 740, true], desktop: [1280, 800, false] };
const TABS = Math.max(4, Math.min(12, Math.floor(availableParallelism() * 0.75))); // private windows open at once
const problems = [];
let screensChecked = 0;
let gamesPlayed = 0;

// Runs inside the page.
function audit(tap, screenWidth) {
  const found = [];
  const width = Math.min(document.documentElement.clientWidth, screenWidth);
  if (document.documentElement.scrollWidth > width) found.push(`page is ${document.documentElement.scrollWidth}px wide on a ${width}px screen`);
  const scope = document.querySelector('dialog[open]') ?? document.body;
  for (const node of scope.querySelectorAll('a, button, select, input, label')) {
    if (node.classList.contains('visually-hidden') || node.classList.contains('skip-link') || !node.checkVisibility({ visibilityProperty: true })) continue;
    const box = node.getBoundingClientRect();
    const label = (node.getAttribute('aria-label') ?? node.textContent).trim() || node.closest('label')?.textContent.trim();
    const name = `<${node.localName} class="${node.className}"> "${(label ?? '').slice(0, 30)}"`;
    if (node.localName !== 'label' && !label && !node.labels?.length) found.push(`${name}: no name for screen readers`);
    if (box.left < -1 || box.right > width + 1) found.push(`${name}: outside the screen`);
    if (node.scrollWidth > node.clientWidth + 1 && !['select', 'input'].includes(node.localName) && !node.matches('.player-chip')) found.push(`${name}: text cut off`);
    if (['radio', 'checkbox'].includes(node.type) || (node.localName === 'label' && !node.matches('.choice, .avatars label'))) continue; // the whole row is the target
    if (box.height < tap - 1 || (node.matches('.memory-card, .icon-btn') && box.width < tap - 1)) found.push(`${name}: ${Math.round(box.width)}×${Math.round(box.height)}px, needs ${tap}`);
  }
  for (const node of scope.querySelectorAll('h1, h2, h3, button, a, option, .how span')) {
    for (const text of node.childNodes) {
      if (text.nodeType !== 3) continue;
      for (const { 0: word, index } of text.data.matchAll(/[^\s/<>–-]+/g)) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        if (new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top))).size > 1) found.push(`word broken over two lines: "${word}"`);
      }
    }
  }
  if (document.querySelectorAll('h1').length !== 1) found.push('needs exactly one h1');
  return found;
}

// Runs inside the page: plays with a perfect memory, reading the cards only through their screen reader names.
async function play(leave) {
  const cards = [...document.querySelectorAll('.memory .memory-card')];
  const name = (card) => card.getAttribute('aria-label').split(', ').slice(1).join(', ');
  const seen = new Map();
  let first = null;
  const left = () => cards.filter((card) => !card.classList.contains('is-found'));
  for (let i = 0; i < 200 && left().length > leave; i++) {
    const partner = first && left().find((card) => card !== first && seen.get(card) === seen.get(first));
    const card = partner ?? left().find((item) => item !== first && !seen.has(item)) ?? left().find((item) => item !== first);
    card.click();
    if (!card.classList.contains('is-found')) seen.set(card, name(card));
    first = first ? null : card;
  }
  return { cards: cards.length, left: left().length };
}

async function person(openTab, base, lang, age) {
  const who = `${lang} ${age}`;
  const prefix = lang === 'en' ? '' : `/${lang}`;
  const tab = await openTab();
  const note = (where, list) => problems.push(...list.map((text) => `${who}, ${where}: ${text}`));
  const check = async (where, tap = TAP[age]) => {
    for (const [screen, [width, height, mobile]] of Object.entries(SCREENS)) {
      await tab.send('Emulation.setDeviceMetricsOverride', { width, height, screenWidth: width, screenHeight: height, deviceScaleFactor: 1, mobile });
      await tab.until(`screen.width === ${width}`);
      note(`${where} (${screen})`, await tab.run(`(${audit})(${tap}, ${width})`));
      screensChecked++;
      if (shots && ((lang === 'en' && screen !== 'small') || (screen === 'small' && age === 'senior'))) {
        const { data } = await tab.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(shots, `${lang}-${age}-${screen}-${where.replace(/\W+/g, '-')}.png`), Buffer.from(data, 'base64'));
      }
    }
  };
  try {
    await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: age === 'kids-older' ? 'dark' : 'light' }] });
    // The bare address must lead to the language of the browser.
    await tab.send('Network.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/140', acceptLanguage: `${lang},en` });
    await tab.send('Page.navigate', { url: `${base}/` });
    await tab.until(`location.pathname === '${prefix}/' && document.querySelector('.setup form')`, 'first run in the browser language');
    await tab.run('document.fonts.ready.then(() => 1)');
    await check('setup language', 48);
    await tab.run("document.querySelector('.setup form').requestSubmit()");
    await check('setup age', 48);
    await tab.run(`document.querySelectorAll('.age-btn')[${AGES.indexOf(age)}].click()`);
    await check('setup player', 48);
    await tab.run("document.querySelector('[name=name]').value = '<b>Žiga</b> Wójcik'; document.querySelector('.setup form').requestSubmit()");
    await tab.until("document.querySelector('.game-list')");
    if (!(await tab.run("document.querySelector('h1').textContent")).includes('<b>Žiga</b>')) note('home', ['name is not shown as plain text']);
    const listed = await tab.run("document.querySelectorAll('.game-list li').length");
    if (listed !== (age === 'kids-young' ? 5 : 6)) note('home', [`${listed} games listed`]);
    await check('home');

    await tab.run("document.querySelector('a.game-card').click()");
    await tab.until("document.querySelector('dialog[open] .how')", 'help on first play');
    await check('help');
    await tab.run("document.querySelector('dialog .btn--primary').click()");
    for (const level of LEVELS) {
      await tab.until("!document.querySelector('dialog')");
      await tab.run(`(() => { const s = document.querySelector('.game__bar select'); s.value = '${level}'; s.dispatchEvent(new Event('change')); })()`);
      await check(`board ${level}`);
      await tab.run(`(${play})(2)`);
      await check(`board one pair left ${level}`);
      const { cards, left } = await tab.run(`(${play})(0)`);
      if (left) note(`board ${level}`, [`${left} of ${cards} cards left`]);
      await tab.until("document.querySelector('dialog[open]')", 'result');
      await check(`result ${level}`);
      gamesPlayed++;
      await tab.run("[...document.querySelectorAll('dialog button')].at(-2).click()"); // play again or stay on this level
    }
    // Three good games in a row on Easy suggest Medium; accepting switches to it.
    await tab.until("!document.querySelector('dialog')");
    await tab.run("(() => { const s = document.querySelector('.game__bar select'); s.value = 'easy'; s.dispatchEvent(new Event('change')); })()");
    for (let i = 1; i <= 3; i++) {
      await tab.run(`(${play})(0)`);
      await tab.until("document.querySelector('dialog[open]')", 'result');
      const buttons = await tab.run("document.querySelectorAll('dialog button').length");
      if (buttons !== (i === 3 ? 3 : 2)) note('suggestion', [`${buttons} buttons after win ${i}`]);
      if (i === 3) await check('suggestion');
      gamesPlayed++;
      await tab.run("document.querySelector('dialog .btn--primary').click()");
      await tab.until("!document.querySelector('dialog')");
    }
    if ((await tab.run("document.querySelector('.game__bar select').value")) !== 'medium') note('suggestion', ['accepting did not switch to Medium']);
    // Pause covers the board; restart asks only when there is something to lose.
    await tab.until("!document.querySelector('dialog')");
    await tab.run("document.querySelectorAll('.game__controls button')[0].click()");
    if (await tab.run("getComputedStyle(document.querySelector('.game__board')).visibility") !== 'hidden') note('pause', ['board still visible']);
    await check('pause');
    await tab.run("document.querySelector('dialog button').click()");
    await tab.until("!document.querySelector('dialog')");
    await tab.run("document.querySelectorAll('.game__controls button')[1].click()");
    if (await tab.run("Boolean(document.querySelector('dialog'))")) note('restart', ['asked although nothing was played']);
    await tab.run("document.querySelector('.memory-card').click(); document.querySelectorAll('.game__controls button')[1].click()");
    if (!(await tab.run("Boolean(document.querySelector('dialog'))"))) note('restart', ['did not ask during a game']);
    await check('restart');

    await tab.send('Page.navigate', { url: `${base}${prefix}/settings/` });
    await tab.until("document.querySelector('#app .card')");
    await check('settings');
    await tab.run("document.querySelector('.player-row ~ .row .btn').click()");
    await check('edit player');
    problems.push(...problemsIn(tab.events, base).map((text) => `${who}: ${text}`));
  } catch (error) {
    problems.push(`${who}: stopped, ${error.message.split('\n')[0]}`);
  }
  await tab.close();
}

/** Things that do not depend on language or age: shared links, keyboard, several players, deleting. */
async function extras(openTab, base) {
  const tab = await openTab();
  const expect = async (what, condition) => {
    if (!(await tab.run(`Boolean(${condition})`))) problems.push(`extras: ${what}`);
  };
  const key = async (name, code, text) => {
    await tab.send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key: name, code: name, windowsVirtualKeyCode: code, text });
    await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code });
  };
  const open = async (path, ready) => {
    await tab.send('Page.navigate', { url: 'about:blank' });
    await tab.send('Page.navigate', { url: base + path });
    await tab.until(ready);
  };
  const saved = "JSON.parse(localStorage.getItem('bistra'))";
  try {
    // A new visitor with a shared link plays at once; nothing is saved for them.
    await open('/pl/games/memory-pairs/', "document.querySelector('dialog[open] .how')");
    await expect('shared link keeps its language', "location.pathname === '/pl/games/memory-pairs/'");
    await key('Escape', 27);
    await tab.until("!document.querySelector('dialog')");
    // Keyboard only: arrows move, Enter turns a card.
    await tab.run("document.querySelector('.memory-card').focus()");
    await key('ArrowRight', 39);
    await key('ArrowDown', 40);
    await expect('arrow keys move to card 6', "[...document.querySelectorAll('.memory-card')].indexOf(document.activeElement) === 5");
    await key('Enter', 13, '\r');
    await expect('Enter turns the card', "document.activeElement.classList.contains('is-up')");
    await tab.run(`(${play})(0)`);
    await tab.until("document.querySelector('dialog[open]')", 'result');
    await expect('visitor has no saved player', `!(${saved}?.players?.length)`);

    // Two players: levels stay separate, the next visit asks who is playing, deleting removes only one.
    const addPlayer = async (age, name) => {
      await tab.until("document.querySelector('.age-btn')");
      await tab.run(`document.querySelectorAll('.age-btn')[${age}].click()`);
      await tab.run(`document.querySelector('[name=name]').value = '${name}'; document.querySelector('.setup form').requestSubmit()`);
      await tab.until("document.querySelector('.game-list')");
    };
    await open('/', "document.querySelector('.setup form')");
    await tab.run("document.querySelector('.setup form').requestSubmit()");
    await addPlayer(2, 'Ana');
    await open('/#add', "document.querySelector('.age-btn')");
    await addPlayer(3, 'Jan');
    await expect('age group sets the large text', "document.documentElement.dataset.age === 'senior'");
    await tab.run('sessionStorage.clear()');
    await open('/', "document.querySelectorAll('.player-tile').length === 2");
    await tab.run("document.querySelector('.player-tile').click()");
    await expect('switching player works', `${saved}.active === 'p1' && document.documentElement.dataset.age === 'adult'`);
    await open('/settings/', "document.querySelectorAll('.btn--danger').length === 2");
    await tab.run("document.querySelector('.btn--danger').click()");
    await expect('deleting asks first', `document.querySelector('dialog[open]') && ${saved}.players.length === 2`);
    await tab.run("document.querySelectorAll('dialog button')[1].click()");
    await tab.until(`${saved}.players.length === 1`, 'player deleted');
    await expect('the right player was deleted', `${saved}.players[0].name === 'Jan' && ${saved}.active === 'p2'`);
    // The chosen theme is applied before the page is drawn.
    await tab.run("(() => { const s = document.querySelector('select'); s.value = 'dark'; s.dispatchEvent(new Event('change')); })()");
    await open('/settings/', "document.documentElement.dataset.theme === 'dark'");
    problems.push(...problemsIn(tab.events, base).map((text) => `extras: ${text}`));
  } catch (error) {
    problems.push(`extras: stopped, ${error.message.split('\n')[0]}`);
  }
  await tab.close();
}

const started = Date.now();
await withBrowser(4180, async ({ base, openTab }) => {
  const queue = languages.flatMap(({ code }) => AGES.map((age) => [code, age]));
  await Promise.all([extras(openTab, base), ...Array.from({ length: TABS }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await person(openTab, base, ...next);
  })]);
  });
// The same problem on many screens is shown once, with a count.
const groups = Object.entries(Object.groupBy(problems, (text) => text.slice(text.indexOf(': ') + 2)));
console.log(`${gamesPlayed} games played to the end, ${screensChecked} screens checked in ${Math.round((Date.now() - started) / 1000)} s.`);
console.log(groups.length ? `Problems (${groups.length}):\n  ${groups.slice(0, 60).map(([text, list]) => `${text} [${list.length}×, first: ${list[0].split(': ')[0]}]`).join('\n  ')}` : 'No problems.');
process.exit(groups.length ? 1 : 0);
