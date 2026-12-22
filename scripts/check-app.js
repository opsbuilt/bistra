// Uses the built app like a person would, in every language × age group. Every state is measured on a small phone,
// a phone and a desktop: nothing wider than the screen, no cut-off or broken words, touch targets big enough, every control named.
//   node scripts/check-app.js                      everything: first run, home, settings, players, and every game
//   node scripts/check-app.js --only sudoku,pages  only these parts (game ids, "pages", "extras", "offline", "keyboard", "robust")
//   --shots <folder>                               also saves screenshots
// How each game is played: scripts/play/<id>.js.
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { withBrowser, problemsIn, root } from './browser.js';
import { preview } from 'vite';
import { languages } from '../src/i18n/languages.js';
import { AGES, shortName } from '../src/core/store.js';
import { LEVELS } from '../src/core/adapt.js';
import { readyGames, gamesFor } from '../src/core/registry.js';
import { dayKey, dailyLevel } from '../src/core/daily.js';

const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
const only = option('--only')?.split(',');
const wanted = (part) => !only || only.includes(part);
const shots = option('--shots');
if (shots) mkdirSync(shots, { recursive: true });
const NAMES = ['<b>Žiga</b> Wójcik', '"><img src=x>', 'WWWWWWWWWWWWWWWW', 'مريم Ana 👩‍👧 ŞŢ', '🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊🦊'];
const TAP = { 'kids-young': 64, 'kids-older': 48, adult: 48, senior: 56 };
const SCREENS = { small: [320, 640, true], phone: [375, 740, true], desktop: [1280, 800, false] };
const TABS = Math.max(4, Math.min(12, Math.floor(availableParallelism() * 0.75))); // private windows open at once
const problems = [];
let screensChecked = 0;
let gamesPlayed = 0;

// Runs inside the page. `dense`: cells of large number grids cannot reach the full touch size on a phone.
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
    // A link inside a sentence is exempt, as in WCAG 2.5.8: making it taller would break the line spacing.
    if (node.localName === 'a' && node.closest('p, li') && getComputedStyle(node).display === 'inline' && node.parentElement.textContent.trim() !== node.textContent.trim()) continue;
    const dense = node.closest('[data-dense]');
    const needed = dense ? Number(dense.dataset.dense) : tap;
    if (box.height < needed - 1 || (node.localName === 'button' && box.width < needed - 1)) found.push(`${node.closest('.board') ? 'cell on the board' : name}: ${Math.round(box.width)}×${Math.round(box.height)}px, needs ${needed}`);
  }
  // Player names may break anywhere: a name of 16 letters with no space cannot fit a narrow phone otherwise.
  let names = [];
  try { names = JSON.parse(localStorage.getItem('bistra')).players.map((p) => p.name); } catch { /* no players */ }
  for (const node of scope.querySelectorAll('h1, h2, h3, button, a, .how span')) {
    for (const text of node.childNodes) {
      if (text.nodeType !== 3) continue;
      for (const { 0: word, index } of text.data.matchAll(/[^\s/<>–-]+/g)) {
        const range = document.createRange();
        range.setStart(text, index);
        range.setEnd(text, index + word.length);
        if (names.some((name) => name.includes(word.replace(/[\u2068\u2069]/g, '')))) continue;
        if (new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top))).size > 1) found.push(`word broken over two lines: "${word}"`);
      }
    }
  }
  if (document.querySelectorAll('h1').length !== 1) found.push('needs exactly one h1');
  // Headings go down one level at a time (dialogs start again at h2).
  let level = 1;
  for (const heading of scope.querySelectorAll('h1, h2, h3, h4')) {
    if (!heading.checkVisibility()) continue;
    const next = Number(heading.localName[1]);
    if (next > level + 1) found.push(`heading "${heading.textContent.trim().slice(0, 30)}" skips a level (h${level} to h${next})`);
    level = next;
  }
  // Pictures: an img needs alt; an svg is hidden from screen readers or has a name.
  for (const image of scope.querySelectorAll('img:not([alt])')) found.push(`image without alt: ${image.src}`);
  for (const picture of scope.querySelectorAll('svg')) {
    if (picture.closest('[aria-hidden=true]') || picture.getAttribute('role') === 'img' && picture.getAttribute('aria-label')) continue;
    found.push(`picture not hidden from screen readers and without a name (in ${picture.parentElement?.className || picture.parentElement?.localName})`);
  }
  // Anything that looks clickable is a real control the keyboard can reach.
  for (const node of scope.querySelectorAll('*')) {
    if (getComputedStyle(node).cursor !== 'pointer' || node.closest('a, button, label, select, input, summary') || node.closest('[tabindex]:not(main)')) continue;
    if (!node.checkVisibility()) continue;
    found.push(`<${node.localName} class="${node.className}"> looks clickable but the keyboard cannot reach it`);
  }
  // Reduced motion (the check always asks for it): nothing moves for longer than a blink.
  for (const animation of document.getAnimations()) {
    const timing = animation.effect?.getComputedTiming();
    if (animation.playState === 'running' && timing && (timing.iterations === Infinity || timing.activeDuration > 250)) found.push(`moves although reduced motion is on: ${animation.animationName ?? animation.transitionProperty ?? 'animation'} on ${animation.effect.target?.className}`);
  }
  // Contrast of every visible text against the background it sits on: 4.5:1, or 3:1 for large text.
  // rgb(0 0 0 / a) or, for mixed colours, color(srgb 0-1 0-1 0-1 / a).
  const parse = (color) => {
    const [r = 0, g = 0, b = 0, alpha = 1] = color.match(/[\d.]+/g)?.map(Number) ?? [];
    return color.startsWith('color(srgb') ? [r * 255, g * 255, b * 255, alpha] : [r, g, b, alpha];
  };
  const luminance = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = (node) => {
    for (let at = node; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (style.backgroundImage !== 'none') return null; // a picture or gradient: judged by eye
      const color = parse(style.backgroundColor);
      if ((color[3] ?? 1) > 0.9) return color;
    }
    return parse(getComputedStyle(document.body).backgroundColor);
  };
  const checked = new Set();
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const node = text.parentElement;
    if (!text.data.trim() || checked.has(node) || !node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    checked.add(node);
    if (node.closest('[disabled], [aria-disabled=true], .visually-hidden, [inert]')) continue; // disabled controls are exempt
    const style = getComputedStyle(node);
    const back = behind(node);
    if (!back) continue;
    const fore = parse(style.color);
    const ratio = (Math.max(luminance(fore), luminance(back)) + 0.05) / (Math.min(luminance(fore), luminance(back)) + 0.05);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5) - 0.05) found.push(`low contrast ${ratio.toFixed(2)}:1: "${text.data.trim().slice(0, 30)}" (${node.className || node.localName})`);
  }
  return found;
}

/** A private window with helpers for one language and age group. */
async function person(openTab, base, lang, age, part) {
  const who = `${part} ${lang} ${age}`;
  const tab = await openTab();
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: age === 'kids-older' ? 'dark' : 'light' }] });
  await tab.send('Network.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/140', acceptLanguage: `${lang},en` });
  const note = (where, list) => problems.push(...list.map((text) => `${who}, ${where}: ${text}`));
  const check = async (where, tap = TAP[age]) => {
    for (const [screen, [width, height, mobile]] of Object.entries(SCREENS)) {
      await tab.send('Emulation.setDeviceMetricsOverride', { width, height, screenWidth: width, screenHeight: height, deviceScaleFactor: 1, mobile });
      await tab.until(`screen.width === ${width}`);
      note(`${where} (${screen})`, await tab.run(`(${audit})(${tap}, ${width})`));
      screensChecked++;
      if (shots && ((lang === 'en' && screen !== 'small') || (screen === 'small' && age === 'senior'))) {
        const { data } = await tab.send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(shots, `${part}-${lang}-${age}-${screen}-${where.replace(/\W+/g, '-')}.png`), Buffer.from(data, 'base64'));
      }
    }
  };
  const finish = async (work) => {
    try {
      await work();
      note('page', problemsIn(tab.events, base));
    } catch (error) {
      note('stopped', [error.message.split('\n')[0]]);
    }
    await tab.close();
  };
  return { tab, note, check, finish, prefix: lang === 'en' ? '' : `/${lang}` };
}

/** First run, home and settings. */
async function pages(openTab, base, lang, age) {
  const { tab, note, check, finish, prefix } = await person(openTab, base, lang, age, 'pages');
  await finish(async () => {
    // The bare address must lead to the language of the browser.
    await tab.send('Page.navigate', { url: `${base}/` });
    await tab.until(`location.pathname === '${prefix}/' && document.querySelector('.setup form')`, 'first run in the browser language');
    await tab.run('document.fonts.ready.then(() => 1)');
    await check('setup language', 48);
    await tab.run("document.querySelector('.setup form').requestSubmit()");
    await check('setup age', 48);
    await tab.run(`document.querySelectorAll('.age-btn')[${AGES.indexOf(age)}].click()`);
    await check('setup player', 48);
    // Awkward names: HTML, the widest letters at full length, right-to-left text and emoji. Each must show as typed, as plain text.
    const name = NAMES[(languages.findIndex((l) => l.code === lang) + AGES.indexOf(age)) % NAMES.length];
    await tab.run(`document.querySelector('[name=name]').value = ${JSON.stringify(name)}; document.querySelector('.setup form').requestSubmit()`);
    await tab.until("document.querySelector('.game-list')");
    const shown = await tab.run("({ text: document.querySelector('h1').textContent, html: document.querySelectorAll('main img, main b, h1 *').length, saved: JSON.parse(localStorage.getItem('bistra')).players[0].name })");
    if (!shown.text.includes(`\u2068${shown.saved}\u2069`) || shown.html || shortName(name) !== shown.saved) note('home', [`name not shown as typed: ${JSON.stringify(shown)}`]);
    const listed = await tab.run("document.querySelectorAll('.game-list li').length");
    if (listed !== gamesFor(age).length) note('home', [`${listed} games listed`]);
    if ((await tab.run("document.querySelectorAll('.today-list li').length")) !== 3) note('today', ['not three daily puzzles']);
    await check('home');
    await tab.send('Page.navigate', { url: `${base}${prefix}/#stats` });
    await tab.until("document.querySelector('.stats-table')", 'stats');
    await check('stats');
    await tab.send('Page.navigate', { url: `${base}${prefix}/settings/` });
    await tab.until("document.querySelector('#app .card')");
    await check('settings');
    for (const id of ['privacy', 'terms', 'licenses']) {
      await tab.send('Page.navigate', { url: `${base}${prefix}/${id}/` });
      await tab.until("document.querySelector('.text-page h2')", id);
      await check(id);
    }
    await tab.send('Page.navigate', { url: `${base}${prefix}/settings/` });
    await tab.until("document.querySelector('#app .card')");
    await tab.run("document.querySelector('.player-row ~ .row .btn').click()");
    await check('edit player');
  });
}

/** One game: help, all difficulties (and every variant) to the end, the suggestion of a harder level, pause and restart. */
async function gameRounds(openTab, base, lang, age, id) {
  const { play, quickPauses, fixedRandom } = await import(`./play/${id}.js`);
  const { tab, note, check, finish, prefix } = await person(openTab, base, lang, age, id);
  await finish(async () => {
    await tab.send('Page.navigate', { url: `${base}/settings/` }); // any app page: it has its own icon, so the browser asks for no favicon.ico
    await tab.until("document.readyState === 'complete'");
    await tab.run(`localStorage.setItem('bistra', '${JSON.stringify({ v: 1, active: 'p1', players: [{ id: 'p1', name: 'Žiga', avatar: 'star', age, games: {} }] })}')`);
    tab.events.length = 0; // only the game page counts from here
    if (fixedRandom !== undefined) await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `Math.random = () => ${fixedRandom};` });
    if (quickPauses) await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: 'const wait = setTimeout; window.setTimeout = (fn, ms, ...rest) => wait(fn, Math.min(ms ?? 0, 80), ...rest);' });
    await tab.send('Page.navigate', { url: `${base}${prefix}/games/${id}/` });
    await tab.until("document.querySelector('dialog[open] .how')", 'help on first play');
    await tab.run('document.fonts.ready.then(() => 1)');
    await check('help');
    await tab.run("document.querySelector('dialog .btn--primary').click()");
    const noDialog = () => tab.until("!document.querySelector('dialog')", 'dialog to close');
    const choose = (index, value) => tab.run(`(() => { const s = document.querySelectorAll('.game__bar select')[${index}]; s.value = '${value}'; s.dispatchEvent(new Event('change')); })()`);
    const round = async (level, middle = async () => {}, daily = null) => {
      await tab.until("document.querySelector('.game__board').childElementCount && !document.querySelector('.game__board [aria-busy=true]')", 'board');
      await play({ tab, level, age, lang, middle, note, daily });
      await tab.until("document.querySelector('dialog[open]')", `result ${level}`);
      gamesPlayed++;
    };
    const variants = await tab.run("[...(document.querySelectorAll('.game__bar select')[1]?.options ?? [])].map((o) => o.value)");
    for (const variant of variants.length ? variants : [null]) {
      if (variant) {
        await noDialog();
        await choose(1, variant);
      }
      for (const level of LEVELS) {
        const name = [variant, level].filter(Boolean).join(' ');
        await noDialog();
        await choose(0, level);
        await tab.until("!document.querySelector('.game__board [aria-busy=true]')", 'board');
        await check(`start ${name}`);
        await round(level, () => check(`middle ${name}`));
        await check(`result ${name}`);
        await tab.run("[...document.querySelectorAll('dialog button')].at(-2).click()"); // play again, or stay on this level
      }
    }
    // Three good games in a row on Easy suggest Medium; accepting switches to it.
    await noDialog();
    await choose(0, 'easy');
    for (let i = 1; i <= 3; i++) {
      await round('easy');
      const buttons = await tab.run("document.querySelectorAll('dialog button').length");
      if (buttons !== (i === 3 ? 3 : 2)) note('suggestion', [`${buttons} buttons after win ${i}`]);
      if (i === 3) await check('suggestion');
      await tab.run("document.querySelector('dialog .btn--primary').click()");
      await noDialog();
    }
    if ((await tab.run("document.querySelector('.game__bar select').value")) !== 'medium') note('suggestion', ['accepting did not switch to Medium']);
    // Pause covers the board; restart does not ask when nothing was played.
    await tab.run("document.querySelectorAll('.game__controls button')[0].click()");
    if (await tab.run("getComputedStyle(document.querySelector('.game__board')).visibility") !== 'hidden') note('pause', ['board still visible']);
    await check('pause');
    await tab.run("document.querySelector('dialog button').click()");
    await noDialog();
    await tab.run("document.querySelectorAll('.game__controls button')[1].click()");
    if (await tab.run("Boolean(document.querySelector('dialog'))")) note('restart', ['asked although nothing was played']);
    // Give up: asks first, then ends the round with the answer and locks the board.
    await tab.until("!document.querySelector('.game__board [aria-busy=true]')", 'board');
    await tab.run("document.querySelectorAll('.game__controls button')[2].click()");
    await tab.until("document.querySelector('dialog[open]')", 'give up question');
    await check('give up');
    await tab.run("[...document.querySelectorAll('dialog button')].at(-1).click()");
    await tab.until("document.querySelector('dialog[open]') && document.querySelector('.game__board').inert", 'answer after giving up');
    await check('gave up');
    await tab.run("document.querySelector('dialog .btn--primary').click()");
    await tab.until("!document.querySelector('dialog') && !document.querySelector('.game__board').inert", 'new round after giving up');
    // Daily puzzle: fixed level, played once; the result offers free play; a second visit shows "done".
    const day = dayKey();
    await tab.send('Page.navigate', { url: `${base}${prefix}/games/${id}/?daily` });
    await tab.until("document.querySelector('.daily-tag')", 'daily page');
    await check('daily start');
    if (await tab.run("document.querySelectorAll('.game__bar select').length") !== 0) note('daily', ['level or variant can be changed']);
    await round(dailyLevel(age), () => check('daily middle'), day);
    await check('daily result');
    const daily = await tab.run(`({ done: JSON.parse(localStorage.getItem('bistra')).players[0].days['${day}'] ?? [], streak: Boolean(document.querySelector('dialog .daily-streak')) })`);
    if (!daily.done.includes(id) || !daily.streak) note('daily', [`not recorded: ${JSON.stringify(daily)}`]);
    await tab.send('Page.navigate', { url: `${base}${prefix}/games/${id}/?daily` });
    await tab.until("document.querySelector('.daily-done')", 'daily done card');
    await check('daily done');
    // Home now shows a streak of one day.
    await tab.send('Page.navigate', { url: `${base}${prefix}/` });
    await tab.until("document.querySelector('.streak')", 'today screen');
    if (!(await tab.run("Boolean(document.querySelector('.streak__number'))"))) note('today', ['no streak after a daily']);
    await check('home after daily');
  });
}

/** Things that do not depend on language or age: shared links, keyboard, restart, several players, deleting. */
async function extras(openTab, base) {
  const tab = await openTab();
  const expect = async (what, condition) => {
    if (!(await tab.run(`(async () => Boolean(await (${condition})))()`))) problems.push(`extras: ${what}`);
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
    // Restart asks during a game; keeping it changes nothing.
    await tab.run("document.querySelectorAll('.game__controls button')[1].click()");
    await expect('restart asks during a game', "document.querySelector('dialog[open]')");
    await tab.run("document.querySelector('dialog .btn--primary').click()");
    await tab.until("!document.querySelector('dialog')");
    await expect('the game goes on', "document.querySelector('.memory-card.is-up')");
    await (await import('./play/memory-pairs.js')).play({ tab, middle: async () => {} });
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
    await open('/settings/', "document.querySelectorAll('.player-row ~ .row .btn--danger').length === 2");
    await tab.run("document.querySelector('.player-row ~ .row .btn--danger').click()");
    await expect('deleting asks first', `document.querySelector('dialog[open]') && ${saved}.players.length === 2`);
    await tab.run("document.querySelectorAll('dialog button')[1].click()");
    await tab.until(`${saved}.players.length === 1`, 'player deleted');
    await expect('the right player was deleted', `${saved}.players[0].name === 'Jan' && ${saved}.active === 'p2'`);
    // Back from the stats shows the home page again.
    await open('/', "document.querySelector('.today-list')");
    // As a person would: the browser skips history steps a script made without a click.
    await tab.send('Runtime.evaluate', { expression: "document.querySelector('a[href=\"#stats\"]').click()", userGesture: true });
    await tab.until("document.querySelector('.stats-table')", 'stats');
    await tab.send('Runtime.evaluate', { expression: 'history.back()', userGesture: true });
    await tab.until("document.querySelector('.today-list')", 'home after Back');
    // Enter on Pause during Mental maths pauses; it does not answer.
    await open('/games/mental-maths/', "document.querySelector('.maths__keys')");
    await tab.run("document.querySelector('dialog[open]')?.close(); document.querySelector('.maths__keys button').click(); document.querySelector('.game__controls button').focus()");
    await key('Enter', 13, '\r');
    await tab.until("document.querySelector('dialog[open]') && !document.querySelector('.maths__feedback').textContent", 'pause by Enter');
    // Word guess without its word list (offline before it was ever saved) says so instead of waiting for ever.
    await tab.send('Network.setBlockedURLs', { urls: ['*/assets/en-4-*', '*/assets/en-5-*'] });
    await open('/games/word-guess/', "document.querySelector('.wg .card')");
    await tab.send('Network.setBlockedURLs', { urls: [] });
    tab.events.splice(0); // the blocked requests were meant
    // The chosen theme is applied before the page is drawn.
    await open('/settings/', "document.querySelector('#app select')");
    await tab.run("(() => { const s = document.querySelector('select'); s.value = 'dark'; s.dispatchEvent(new Event('change')); })()");
    await open('/settings/', "document.documentElement.dataset.theme === 'dark'");
    // Delete everything asks first, then removes the saved data and the offline copy, and starts like new.
    await tab.run("caches.open('marker').then(() => 1)");
    await tab.run("document.querySelector('[data-action=remove-all]').click()");
    await expect('delete everything asks first', `document.querySelector('dialog[open]') && ${saved}.players.length === 1`);
    await tab.run("document.querySelectorAll('dialog button')[1].click()");
    await tab.until("document.querySelector('.setup form')", 'setup after deleting everything');
    await expect('everything deleted', "!JSON.parse(localStorage.getItem('bistra') ?? '{\"players\":[]}').players.length && caches.has('marker').then((kept) => !kept)");
    problems.push(...problemsIn(tab.events, base).map((text) => `extras: ${text}`));
  } catch (error) {
    problems.push(`extras: stopped at line ${error.stack.match(/check-app\.js:(\d+)/)?.[1]}, ${error.message.split('\n')[0]}`);
  }
  await tab.close();
}

/** Hard conditions: damaged saved data, blocked or full storage, midnight during a daily. */
async function robust(openTab, base) {
  const fail = (what, text) => problems.push(`robust ${what}: ${text}`);
  const memoryRound = async (tab) => {
    await tab.run("document.querySelector('dialog[open]')?.close(); 1");
    await (await import('./play/memory-pairs.js')).play({ tab, middle: async () => {} });
    await tab.until("document.querySelector('dialog[open] .dialog__actions')", 'result');
  };
  const pagesOk = async (tab, what) => {
    for (const [path, ready] of [['/', "document.querySelector('.setup, .today-list, .players')"], ['/settings/', "document.querySelector('#app')"], ['/games/memory-pairs/', "document.querySelector('.memory-card')"], ['/games/word-guess/', "document.querySelector('.wg-key')"]]) {
      await tab.send('Page.navigate', { url: 'about:blank' });
      await tab.send('Page.navigate', { url: base + path });
      try { await tab.until(ready, path); } catch { fail(what, `${path} does not open`); }
    }
    for (const text of problemsIn(tab.events, base)) fail(what, text);
  };

  // 1. Damaged saved data of every kind: each page still opens, without an error.
  for (const value of ['{not json', 'null', '"text"', '[]', '{"players":"x","active":5}', '{"players":[{"id":"p1","age":"adult","games":{"sudoku":"x"},"days":"x"}],"active":"p1"}', '{"players":[{"id":"p1","age":"robot"}]}']) {
    const tab = await openTab();
    try {
      await tab.send('Page.navigate', { url: `${base}/settings/` });
      await tab.run(`localStorage.setItem('bistra', ${JSON.stringify(value)}); 1`);
      await pagesOk(tab, `saved data ${value.slice(0, 30)}`);
    } catch (error) {
      fail('saved data', `stopped, ${error.message.split('\n')[0]}`);
    }
    await tab.close();
  }

  // 2. Storage blocked (some private modes) or full: setup and a whole round still work.
  for (const [what, script] of [
    ['blocked', "for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(window, name, { get() { throw new DOMException('blocked', 'SecurityError'); } });"],
    ['full', "Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); };"],
  ]) {
    const tab = await openTab();
    try {
      await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: script });
      await tab.send('Page.navigate', { url: `${base}/` });
      await tab.until("document.querySelector('.setup form')", 'setup');
      await tab.run("document.querySelector('.setup form').requestSubmit()");
      await tab.until("document.querySelectorAll('.age-btn').length");
      await tab.run("document.querySelectorAll('.age-btn')[2].click(); document.querySelector('.setup form').requestSubmit()");
      await tab.until("document.querySelector('.today-list')", 'home after setup');
      // Within the page the player is kept; a game page is a new page, which starts as a visitor.
      await tab.send('Page.navigate', { url: `${base}/games/memory-pairs/` });
      await tab.until("document.querySelector('.memory-card')", 'game');
      await memoryRound(tab);
      for (const text of problemsIn(tab.events, base)) fail(`storage ${what}`, text);
    } catch (error) {
      fail(`storage ${what}`, `stopped, ${error.message.split('\n')[0]}`);
    }
    await tab.close();
  }

  // 3. Midnight during a daily: started on the 22nd, finished on the 23rd, it counts for the 22nd.
  {
    const tab = await openTab();
    try {
      const start = new Date(2026, 11, 22, 23, 59, 50).getTime();
      await tab.send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
        const Real = Date; const begin = Real.now(); const shift = () => ${start} - begin + (Number(sessionStorage.getItem('jump')) || 0);
        class Fake extends Real { constructor(...args) { super(...(args.length ? args : [Real.now() + shift()])); } static now() { return Real.now() + shift(); } }
        window.Date = Fake;
      })();` });
      await tab.send('Page.navigate', { url: `${base}/settings/` });
      await tab.run(`localStorage.setItem('bistra', '${JSON.stringify({ v: 1, active: 'p1', players: [{ id: 'p1', name: 'Ana', avatar: 'star', age: 'adult', games: { 'memory-pairs': {} } }] })}'); 1`);
      await tab.send('Page.navigate', { url: `${base}/games/memory-pairs/?daily` });
      await tab.until("document.querySelector('.memory-card')", 'daily');
      await tab.run("sessionStorage.setItem('jump', String(60 * 1000)); new Date().getDate()"); // now past midnight
      if ((await tab.run('new Date().getDate()')) !== 23) fail('midnight', 'the clock could not be moved past midnight');
      await memoryRound(tab);
      const days = await tab.run("JSON.parse(localStorage.getItem('bistra')).players[0].days");
      if (JSON.stringify(days) !== JSON.stringify({ '2026-12-22': ['memory-pairs'] })) fail('midnight', `daily recorded as ${JSON.stringify(days)}`);
      await tab.send('Page.navigate', { url: `${base}/` });
      await tab.until("document.querySelector('.streak')", 'home');
      const home = await tab.run("({ streak: document.querySelector('.streak__number')?.textContent ?? '', done: document.querySelectorAll('.today-card.is-done').length })");
      if (!home.streak.startsWith('1') || home.done) fail('midnight', `next day shows ${JSON.stringify(home)}; expected a 1-day streak and nothing done yet`);
      for (const text of problemsIn(tab.events, base)) fail('midnight', text);
    } catch (error) {
      fail('midnight', `stopped, ${error.message.split('\n')[0]}`);
    }
    await tab.close();
  }

}

/** A slow phone (processor 6 times slower): every game is ready within 3 seconds at its hardest level.
 * Runs before everything else, alone, so the timing is not slowed by the other checks. */
async function slowPhone(openTab, base) {
  const fail = (what, text) => problems.push(`robust ${what}: ${text}`);
  {
    const tab = await openTab();
    try {
      await tab.send('Emulation.setCPUThrottlingRate', { rate: 6 });
      await tab.send('Emulation.setDeviceMetricsOverride', { width: 375, height: 740, deviceScaleFactor: 1, mobile: true });
      await tab.send('Page.navigate', { url: `${base}/settings/` });
      await tab.run(`localStorage.setItem('bistra', '${JSON.stringify({ v: 1, active: 'p1', players: [{ id: 'p1', name: 'Ana', avatar: 'star', age: 'adult', games: Object.fromEntries(readyGames.map((g) => [g.id, { level: 'expert' }])) }] })}'); 1`);
      for (const game of readyGames) {
        const begin = Date.now();
        await tab.send('Page.navigate', { url: `${base}/games/${game.id}/` });
        await tab.until("document.querySelector('.game__board').childElementCount && !document.querySelector('.game__board [aria-busy=true]')", game.id);
        const took = Date.now() - begin;
        slowTimes.push(`${game.id} ${(took / 1000).toFixed(1)} s`);
        if (took > 3000) fail('slow phone', `${game.id} took ${(took / 1000).toFixed(1)} s to be ready`);
      }
      for (const text of problemsIn(tab.events, base)) fail('slow phone', text);
    } catch (error) {
      fail('slow phone', `stopped, ${error.message.split('\n')[0]}`);
    }
    await tab.close();
  }
}
const slowTimes = [];

/** Keyboard and large text on every page: Tab reaches every control with a visible focus ring; at 200% text size
 * nothing spills off the screen or gets cut off. One adult player, English, desktop size. */
async function keyboard(openTab, base) {
  const tab = await openTab();
  const fail = (path, text) => problems.push(`keyboard ${path}: ${text}`);
  await tab.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await tab.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await tab.send('Page.navigate', { url: `${base}/settings/` });
  await tab.until("document.querySelector('#app')");
  await tab.run(`localStorage.setItem('bistra', '${JSON.stringify({ v: 1, active: 'p1', players: [{ id: 'p1', name: 'Ana', avatar: 'star', age: 'adult', games: Object.fromEntries(readyGames.map((g) => [g.id, { level: 'easy' }])) }] })}')`);
  const tabKey = async (shift) => {
    await tab.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 });
    await tab.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 });
  };
  for (const path of ['/', '/#stats', '/settings/', '/privacy/', '/terms/', '/licenses/', ...readyGames.map((g) => `/games/${g.id}/`)]) {
    try {
      await tab.send('Page.navigate', { url: 'about:blank' });
      await tab.send('Page.navigate', { url: base + path });
      await tab.until("document.querySelector('main') && document.readyState === 'complete' && !document.querySelector('.game__board [aria-busy=true]') && (!document.querySelector('.game') || document.querySelector('.game__board').childElementCount)", path);
      await tab.run("document.querySelector('dialog[open]')?.close(); document.activeElement?.blur(); 1");
      // Every visible control outside the board, in the order Tab reaches it.
      const name = "(n) => n.localName + '|' + n.className + '|' + (n.getAttribute('aria-label') ?? n.textContent).trim().slice(0, 40) + '|' + [...document.querySelectorAll('*')].indexOf(n)";
      const wanted = await tab.run(`[...document.querySelectorAll('a[href], button, select, input, [tabindex="0"]')].filter((n) => n.checkVisibility() && !n.disabled && !n.closest('[inert], .game__board') && n.type !== 'radio' && !n.matches('.skip-link')).map(${name})`);
      const reached = new Set();
      for (let i = 0; i < 150; i++) {
        await tabKey();
        const at = await tab.run(`(() => {
          const n = document.activeElement;
          if (!n || n === document.body) return null;
          const ring = (x) => { const s = getComputedStyle(x); return (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none'; };
          const box = n.getBoundingClientRect();
          return { id: (${name})(n),
            board: Boolean(n.closest('.game__board')), ring: ring(n) || ring(n.closest('label, .choice') ?? n),
            seen: box.width > 0 && box.height > 0 };
        })()`);
        if (!at) continue;
        if (reached.has(at.id)) break; // went round once
        reached.add(at.id);
        if (!at.ring) fail(path, `no visible focus ring on ${at.id.split('|').slice(0, 3).join(' ')}`);
        if (!at.seen) fail(path, `focus on something invisible: ${at.id.split('|').slice(0, 3).join(' ')}`);
      }
      for (const id of wanted.filter((id) => !reached.has(id))) fail(path, `Tab never reaches ${id.split('|').slice(0, 3).join(' ')}`);
      // 200% text size.
      await tab.run("document.documentElement.style.setProperty('font-size', '200%'); new Promise((r) => setTimeout(r, 100))");
      for (const text of await tab.run(`(${audit})(0, 1280)`)) if (!/word broken|low contrast/.test(text)) fail(path, `at 200% text: ${text}`);
      problems.push(...problemsIn(tab.events, base).map((text) => `keyboard ${path}: ${text}`));
    } catch (error) {
      fail(path, `stopped, ${error.message.split('\n')[0]}`);
    }
  }
  await tab.close();
}

/** After one visit the app works without internet: home, settings, a daily, Word guess and a second language.
 * Uses its own copy of the site and then stops it, so the site is really gone (the browser's offline switch misses the service worker). */
async function offline(openTab) {
  const port = Number(option('--port') ?? 4180) + 50;
  const server = await preview({ root, preview: { host: '127.0.0.1', port, strictPort: true, open: false }, logLevel: 'silent' });
  const base = `http://127.0.0.1:${port}`;
  const tab = await openTab();
  const open = async (path, ready) => {
    await tab.send('Page.navigate', { url: 'about:blank' });
    await tab.send('Page.navigate', { url: base + path });
    await tab.until(ready, path);
  };
  // Every file of a list, fully saved (its content readable), as named in the built service worker.
  const worker = readFileSync(join(root, 'dist', 'sw.js'), 'utf8');
  const list = (name) => JSON.parse(worker.match(new RegExp(`const ${name} = ([[{][\\s\\S]*?\\n[\\]}]);`))[1]);
  const allSaved = (files) => `Promise.all(${JSON.stringify(files)}.map((f) => caches.match(f, { ignoreVary: true }).then((r) => r && r.text().then(() => true)))).then((all) => all.every(Boolean))`;
  try {
    await open('/', "document.querySelector('.setup form')");
    await tab.run("document.querySelector('.setup form').requestSubmit()");
    await tab.until("document.querySelectorAll('.age-btn').length");
    await tab.run("document.querySelectorAll('.age-btn')[2].click(); document.querySelector('.setup form').requestSubmit()");
    await tab.until("document.querySelector('.today-list')");
    await tab.until('navigator.serviceWorker.ready.then(() => Boolean(navigator.serviceWorker.controller))', 'service worker');
    await tab.until(allSaved(list('PRECACHE')), 'shared files saved');
    await open('/games/word-guess/?daily', "document.querySelector('.wg-key')");
    await tab.until(allSaved(list('WORDS').en), 'English word lists saved');
    await open('/sl/', "document.querySelector('.today-list')");
    await tab.until(allSaved(list('LANGUAGES').sl), 'Slovenian saved');
    await tab.send('Page.navigate', { url: 'about:blank' });
    server.httpServer.closeAllConnections?.();
    await server.close();
    tab.events.splice(0);
    await tab.send('Page.navigate', { url: base + '/' });
    await tab.until("document.readyState === 'complete'");
    if (await tab.run("fetch('/robots.txt').then(() => true, () => false)")) problems.push('offline: the site is still reachable');
    for (const [path, ready] of [['/', "document.querySelector('.today-list')"], ['/settings/', "document.querySelector('select')"],
      ['/games/sudoku/?daily', "document.querySelector('.sudoku__value')"], ['/games/word-guess/', "document.querySelector('.wg-key') && document.querySelector('.game__board').childElementCount && !document.querySelector('.game__board [aria-busy=true]')"],
      ['/sl/games/memory-pairs/?daily', "document.querySelector('.memory-card') && document.documentElement.lang === 'sl'"]]) {
      try {
        await open(path, ready);
      } catch {
        const seen = await tab.run("JSON.stringify({ at: location.pathname, lang: document.documentElement.lang, text: document.body?.innerText.slice(0, 80) })").catch(() => '?');
        problems.push(`offline: ${path} does not open without internet (${seen})`);
      }
    }
    // The browser also tries the network for some files before the service worker answers, and logs that as failed;
    // a file that is really missing shows up above as a page that does not open.
    problems.push(...problemsIn(tab.events, base).filter((text) => !/ERR_FAILED|ERR_CONNECTION_REFUSED/.test(text)).map((text) => `offline: ${text}`));
  } catch (error) {
    problems.push(`offline: stopped, ${error.message.split('\n')[0]}`);
  }
  await tab.close();
  await server.close().catch(() => {});
}

const started = Date.now();
if (option('--url')) process.env.BISTRA_CHECK_URL = option('--url');
await withBrowser(Number(option('--port') ?? 4180), async ({ base, openTab }) => {
  const queue = [];
  if (wanted('extras')) queue.push(() => extras(openTab, base));
  if (wanted('offline')) queue.push(() => offline(openTab));
  if (wanted('keyboard')) queue.push(() => keyboard(openTab, base));
  if (wanted('robust')) {
    await slowPhone(openTab, base);
    queue.push(() => robust(openTab, base));
  }
  for (const { code } of languages) for (const age of AGES) {
    if (wanted('pages')) queue.push(() => pages(openTab, base, code, age));
    for (const { id, ages } of readyGames) {
      if (!wanted(id) || !ages.includes(age)) continue;
      if (!existsSync(join(import.meta.dirname, 'play', `${id}.js`))) throw new Error(`Missing scripts/play/${id}.js`);
      queue.push(() => gameRounds(openTab, base, code, age, id));
    }
  }
  await Promise.all(Array.from({ length: TABS }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await next();
  }));
});
// The same problem on many screens is shown once, with a count.
const groups = Object.entries(Object.groupBy(problems, (text) => text.slice(text.indexOf(': ') + 2)));
console.log(`${gamesPlayed} games played to the end, ${screensChecked} screens checked in ${Math.round((Date.now() - started) / 1000)} s.`);
if (slowTimes.length) console.log(`Ready on a slow phone: ${slowTimes.join(", ")}.`);
console.log(groups.length ? `Problems (${groups.length}):\n  ${groups.slice(0, 60).map(([text, list]) => `${text} [${list.length}×, first: ${list[0].split(': ')[0]}]`).join('\n  ')}` : 'No problems.');
process.exit(groups.length ? 1 : 0);
