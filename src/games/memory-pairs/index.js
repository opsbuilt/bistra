// Memory pairs on the page. The template for other games: see "Adding a game" in CLAUDE.md.
import './style.css';
import { el } from '../../core/dom.js';
import { gridKeys } from '../../core/grid.js';
import { picture, pictureName } from '../../core/pictures.js';
import { t } from '../../core/i18n.js';
import { createBoard, MemoryGame, rate } from './logic.js';

// How long two different cards stay visible, in milliseconds.
const SHOW = { 'kids-young': 1600, 'kids-older': 1100, adult: 900, senior: 1600 };

/** Small drawings for the three "how to play" steps. */
export function howArt() {
  const card = (key, found) => el('span', { class: `memory-card${key ? ' is-up' : ''}${found ? ' is-found' : ''}` }, key && picture(key));
  return [[card('sun'), card()], [card('fish', true), card('fish', true)], [card('sun'), card('moon')]];
}

/** Starts one round in `root`. Returns { inProgress(), destroy() }. */
export function start({ root, age, level, random, setInfo, announce, finish }) {
  const board = createBoard({ age, level, random });
  const game = new MemoryGame(board);
  let timer = 0;
  let closing = 0;

  const cards = board.keys.map((_, index) => el('button', { type: 'button', class: 'memory-card', onClick: () => turn(index) }));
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
    setInfo(t('game.moves', { n: game.moves }));
    if (type === 'miss') {
      announce(t('games.memory-pairs.noPair', { name }));
      timer = setTimeout(() => game.hide().forEach(draw), SHOW[age]);
      return;
    }
    cards.forEach((_, i) => board.keys[i] === board.keys[index] && draw(i));
    announce(t('games.memory-pairs.pair', { name, n: game.pairsFound, total: game.pairs }));
    if (game.won) {
      closing = setTimeout(() => finish({
        result: rate(game.moves, game.pairs),
        text: t('game.doneMoves', { n: game.moves }),
        best: { key: `${level}-${game.pairs}`, value: game.moves },
      }), 600);
    }
  }

  gridKeys(grid, cards, board.cols);
  cards.forEach((_, index) => draw(index));
  root.replaceChildren(grid);
  setInfo(t('game.moves', { n: 0 }));

  return {
    inProgress: () => !game.won && (game.moves > 0 || game.up.length > 0),
    giveUp() {
      if (game.won) return false;
      clearTimeout(timer);
      game.keys.forEach((_, i) => game.found.add(i));
      cards.forEach((_, i) => draw(i));
      return { text: t('game.answerShown'), board: true };
    },
    destroy() {
      clearTimeout(timer);
      clearTimeout(closing);
    },
  };
}
