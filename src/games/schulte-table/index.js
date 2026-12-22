// Schulte table on the page: find the numbers (or pictures) in order.
import './style.css';
import { el } from '../../core/dom.js';
import { gridKeys } from '../../core/grid.js';
import { picture, pictureName } from '../../core/pictures.js';
import { t } from '../../core/i18n.js';
import { createTable, SchulteGame, rate } from './logic.js';

const ID = 'games.schulte-table';

/** Small drawings for the three "how to play" steps. */
export function howArt(age) {
  const face = (item) => el('span', { class: 'find__target' }, age === 'kids-young' ? picture(['sun', 'fish', 'leaf'][item - 1]) : item);
  return [[face(1)], [face(1), face(2)], [face(3)]];
}

export function start({ root, age, level, random, setInfo, announce, seconds, finish }) {
  const table = createTable({ age, level, random });
  const game = new SchulteGame(table);
  const total = table.order.length;
  // On the easier levels, and always for ages 5-8, what you found is marked.
  const mark = table.pictures || level === 'easy' || level === 'medium';
  const name = (item) => (table.pictures ? pictureName(item) : String(item));
  const face = (item) => (table.pictures ? picture(item) : el('span', {}, item));
  const timers = new Set();
  const later = (fn, ms) => timers.add(setTimeout(fn, ms));

  const target = el('span', { class: 'find__target' });
  const cells = table.cells.map((item, i) => el('button', { type: 'button', 'aria-label': name(item), onClick: () => tap(item, i) }, face(item)));
  const grid = el('div', { class: `board schulte${table.pictures ? ' schulte--pictures' : ''}`, role: 'group', 'aria-label': t(`${ID}.board`) }, cells);
  if (table.cols > 5) grid.dataset.dense = 42; // smallest cell in px, see scripts/check-app.js
  grid.style.setProperty('--cols', table.cols);
  grid.style.setProperty('--rows', total / table.cols);

  function draw() {
    if (!game.won) target.replaceChildren(table.pictures ? picture(game.target) : String(game.target));
    setInfo(t(`${ID}.progress`, { n: game.found, total }));
  }

  function tap(item, i) {
    if (game.won) return;
    if (!game.tap(item)) {
      cells[i].classList.add('is-wrong');
      later(() => cells[i].classList.remove('is-wrong'), 500);
      return announce(t(`${ID}.notYet`, { name: name(item), target: name(game.target) }));
    }
    if (mark) {
      cells[i].classList.add('is-found');
      cells[i].setAttribute('aria-label', t(`${ID}.found`, { name: name(item) }));
    }
    draw();
    if (!game.won) return announce(t(`${ID}.next`, { target: name(game.target) }));
    const time = seconds();
    later(() => finish({
      result: rate(game.mistakes, total),
      text: game.mistakes ? t(`${ID}.mistakes`, { n: game.mistakes }) : t(`${ID}.noMistakes`),
      best: time && !game.mistakes ? { key: `time-${level}`, value: time } : null, // best time without a mistake
    }), 300);
  }

  gridKeys(grid, cells, table.cols);
  root.replaceChildren(el('p', { class: 'find' }, t(`${ID}.find`), target), grid);
  draw();
  announce(t(`${ID}.next`, { target: name(game.target) }));

  return {
    inProgress: () => game.found > 0 && !game.won,
    giveUp() {
      if (game.won) return false;
      game.found = total;
    },
    destroy: () => timers.forEach(clearTimeout),
  };
}
