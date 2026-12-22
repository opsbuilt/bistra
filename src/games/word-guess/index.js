// Word guess on the page: round letter beads with marks, and a keyboard per language.
import './style.css';
import { el, gameMayTake } from '../../core/dom.js';
import { t, getLocale } from '../../core/i18n.js';
import { languages } from '../../i18n/languages.js';
import { WordGame, KEYBOARDS, LENGTH, TRIES, letterStates, rate } from './logic.js';

const ID = 'games.word-guess';
const lists = import.meta.glob('./words/*.txt', { query: '?raw', import: 'default' });
const answerLists = import.meta.glob('./words/*.json', { import: 'default' });
const SYMBOL = { right: '●', elsewhere: '○', no: '' };

export function howArt() {
  const bead = (letter, state) => el('span', { class: `wg-bead is-${state}` }, letter, el('i', {}, SYMBOL[state]));
  return [[bead('A', 'right')], [bead('R', 'elsewhere')], [bead('T', 'no')]];
}

export function start({ root, level, random, setInfo, announce, finish }) {
  const lang = getLocale();
  // Keep this language's word lists for offline play (see src/sw-template.js).
  navigator.serviceWorker?.ready.then((registration) => registration.active?.postMessage({ saveWords: lang }));
  const length = LENGTH[level];
  const upper = (text) => text.toLocaleUpperCase(lang);
  let game = null;
  let typed = '';
  let closing = 0;
  let gone = false;
  let ended = false; // given up

  const rows = el('div', { class: 'wg-rows', role: 'list', 'aria-label': t(`${ID}.board`) });
  const keyboard = el('div', { class: 'wg-keys', role: 'group', 'aria-label': t(`${ID}.keyboard`), 'data-dense': 28 });
  const keys = {};
  for (const line of KEYBOARDS[lang]) {
    keyboard.append(el('div', { class: 'wg-keys__row' }, [...line].map((key) => {
      if (key === '+') return el('button', { type: 'button', class: 'wg-key wg-key--wide wg-key--check', 'aria-label': t(`${ID}.check`), onClick: submit }, '✓');
      if (key === '-') return el('button', { type: 'button', class: 'wg-key wg-key--wide', 'aria-label': t(`${ID}.delete`), onClick: back }, '⌫');
      return (keys[key] = el('button', { type: 'button', class: 'wg-key', onClick: () => type(key) }, upper(key)));
    })));
  }
  const unreviewed = !languages.find((l) => l.code === lang)?.reviewed && el('p', { class: 'wg-note' }, t(`${ID}.unreviewed`));
  const busy = el('div', { class: 'wg', 'aria-busy': 'true' }, rows, keyboard, unreviewed);

  function bead(letter, state, label) {
    return el('span', { class: `wg-bead${state ? ` is-${state}` : ''}`, 'aria-hidden': 'true' }, letter ? upper(letter) : '', el('i', {}, state ? SYMBOL[state] : ''), label);
  }

  function draw() {
    const done = game.rows.map(({ guess, marks }, n) => el('div', {
      class: 'wg-row', role: 'listitem',
      'aria-label': t(`${ID}.row`, { n: n + 1, word: upper(guess), marks: [...guess].map((letter, i) => `${upper(letter)} ${t(`${ID}.marks.${marks[i]}`)}`).join(', ') }),
    }, [...guess].map((letter, i) => bead(letter, marks[i]))));
    const current = !game.over && el('div', { class: 'wg-row is-current', role: 'listitem', 'aria-label': t(`${ID}.typing`, { word: upper(typed) || '…' }) },
      Array.from({ length }, (_, i) => bead([...typed][i] ?? '', null)));
    const empty = Array.from({ length: TRIES - game.rows.length - (game.over ? 0 : 1) }, () => el('div', { class: 'wg-row is-empty', 'aria-hidden': 'true' }, Array.from({ length }, () => bead('', null))));
    rows.replaceChildren(...done, ...(current ? [current] : []), ...empty);
    if (current && game.rows.length + typed.length) { // keeps the row being typed above the keyboard on small screens
      current.style.setProperty('scroll-margin-bottom', `${keyboard.offsetHeight + 8}px`);
      current.scrollIntoView({ block: 'nearest' });
    }
    const states = letterStates(game.rows);
    for (const [letter, key] of Object.entries(keys)) {
      key.className = `wg-key${states[letter] ? ` is-${states[letter]}` : ''}`;
      key.setAttribute('aria-label', states[letter] ? `${upper(letter)}, ${t(`${ID}.marks.${states[letter]}`)}` : upper(letter));
    }
    setInfo(t(`${ID}.tries`, { n: Math.min(game.rows.length + 1, TRIES), total: TRIES }));
  }

  function type(letter) {
    if (!game || ended || game.over || [...typed].length >= length) return;
    typed += letter;
    draw();
  }

  function back() {
    if (!game || ended || game.over) return;
    typed = [...typed].slice(0, -1).join('');
    draw();
  }

  function submit() {
    if (!game || ended || game.over) return;
    const result = game.guess(typed);
    if (result === 'short') return announce(t(`${ID}.short`, { n: length }));
    if (result === 'unknown') {
      rows.querySelector('.is-current')?.classList.add('is-unknown');
      return announce(t(`${ID}.unknown`, { word: upper(typed) }));
    }
    typed = '';
    draw();
    announce(rows.children[game.rows.length - 1].getAttribute('aria-label'));
    if (!game.over) return;
    const n = game.rows.length;
    closing = setTimeout(() => finish({
      result: rate(game.won),
      title: game.won ? t('game.done') : t(`${ID}.lostTitle`),
      text: game.won ? t(`${ID}.won`, { n }) : t(`${ID}.lost`, { word: upper(game.answer) }),
      best: game.won ? { key: `guesses-${level}`, value: n } : null,
    }), 900);
  }

  // A real keyboard works too.
  const onKey = (event) => {
    if (!game || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]') || !root.isConnected || !gameMayTake(event, root)) return;
    const letter = event.key.toLocaleLowerCase(lang);
    if (keys[letter]) type(letter);
    else if (event.key === 'Backspace') back();
    else if (event.key === 'Enter' && !keyboard.contains(document.activeElement)) submit();
    else return;
    event.preventDefault();
  };
  document.addEventListener('keydown', onKey);
  root.replaceChildren(busy);

  Promise.all([lists[`./words/${lang}-${length}.txt`](), answerLists[`./words/${lang}.json`]()]).then(([text, answers]) => {
    if (gone) return;
    const words = new Set(text.split('\n'));
    const pool = answers[level];
    game = new WordGame({ answer: pool[Math.floor(random() * pool.length)], isWord: (word) => words.has(word) });
    busy.removeAttribute('aria-busy');
    draw();
  }).catch(() => {
    if (gone) return; // offline before this language's words were ever saved
    busy.removeAttribute('aria-busy');
    busy.replaceChildren(el('p', { class: 'card' }, t(`${ID}.noWords`)));
  });

  return {
    inProgress: () => Boolean(game && game.rows.length && !game.over),
    giveUp() {
      if (game?.over) return false;
      if (!game) return null;
      ended = true;
      return { text: t(`${ID}.lost`, { word: upper(game.answer) }) };
    },
    destroy() {
      gone = true;
      clearTimeout(closing);
      document.removeEventListener('keydown', onKey);
    },
  };
}
