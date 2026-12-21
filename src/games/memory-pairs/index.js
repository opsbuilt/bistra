// Memory pairs on the page. The template for other games: see "Adding a game" in CLAUDE.md.
import './style.css';
import { el } from '../../core/dom.js';
import { picture } from '../../core/pictures.js';
import { t } from '../../core/i18n.js';
import { createBoard, MemoryGame, rate } from './logic.js';

// How long two different cards stay visible, in milliseconds.
const SHOW = { 'kids-young': 1600, 'kids-older': 1100, adult: 900, senior: 1600 };

function pictureName(key) {
  const [kind, points] = key.split('-');
  return points ? t(`pictures.${kind}Star`, { n: Number(points) }) : t(`pictures.${key}`);
}

/** Small drawings for the three "how to play" steps. */
export function howArt() {
  const card = (key, found) => el('span', { class: `memory-card${key ? ' is-up' : ''}${found ? ' is-found' : ''}` }, key && picture(key));
  return [[card('sun'), card()], [card('fish', true), card('fish', true)], [card('sun'), card('moon')]];
}

/** Starts one round in `root`. Returns { inProgress(), destroy() }. */
export function start({ root, age, level, random, setMoves, announce, finish }) {
  const board = createBoard({ age, level, random });
  const game = new MemoryGame(board);
  let timer = 0;
  let closing = 0;

  const cards = board.keys.map((_, index) => el('button', { type: 'button', class: 'memory-card', tabindex: index ? '-1' : '0', onClick: () => turn(index) }));
  const grid = el('div', { class: 'memory', role: 'group', 'aria-label': t('games.memory-pairs.board') }, cards);
  grid.style.setProperty('--cols', board.cols);
  grid.style.setProperty('--rows', cards.length / board.cols);

  function draw(index) {
    const card = cards[index];
    const found = game.found.has(index);
    const up = found || game.up.includes(index);
    card.classList.toggle('is-up', up);
    card.classList.toggle('is-found', found);
    card.replaceChildren(...(up ? [picture(board.keys[index])] : []));
    const state = up ? pictureName(board.keys[index]) : t('games.memory-pairs.faceDown');
    card.setAttribute('aria-label', t(found ? 'games.memory-pairs.cardFound' : 'games.memory-pairs.card', { n: index + 1, state }));
  }

  function turn(index) {
    const { type, hidden } = game.flip(index);
    if (type === 'ignored') return;
    clearTimeout(timer);
    hidden.forEach(draw);
    draw(index);
    const name = pictureName(board.keys[index]);
    if (type === 'first') return announce(name);
    setMoves(game.moves);
    if (type === 'miss') {
      announce(t('games.memory-pairs.noPair', { name }));
      timer = setTimeout(() => game.hide().forEach(draw), SHOW[age]);
      return;
    }
    cards.forEach((_, i) => board.keys[i] === board.keys[index] && draw(i));
    announce(t('games.memory-pairs.pair', { name, n: game.pairsFound, total: game.pairs }));
    if (game.won) {
      closing = setTimeout(() => finish({ result: rate(game.moves, game.pairs), moves: game.moves, bestKey: `${level}-${game.pairs}` }), 600);
    }
  }

  // Arrow keys move between cards; Tab enters and leaves the board as one stop.
  grid.addEventListener('keydown', (event) => {
    const from = cards.indexOf(document.activeElement);
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -board.cols, ArrowDown: board.cols }[event.key];
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? cards.length - 1 : from + step;
    if (from < 0 || !cards[to]) return;
    event.preventDefault();
    cards[to].focus();
  });
  grid.addEventListener('focusin', (event) => {
    cards.forEach((card) => card.setAttribute('tabindex', card === event.target ? '0' : '-1'));
  });

  cards.forEach((_, index) => draw(index));
  root.replaceChildren(grid);

  return {
    inProgress: () => !game.won && (game.moves > 0 || game.up.length > 0),
    destroy() {
      clearTimeout(timer);
      clearTimeout(closing);
    },
  };
}
