// Sliding puzzle on the page, with numbers or a picture.
import './style.css';
import { el, svg } from '../../core/dom.js';
import { t } from '../../core/i18n.js';
import { createPuzzle, SlidingGame, rate, solvedTiles } from './logic.js';
import { SCENES } from './scenes.js';

const ID = 'games.sliding-puzzle';

export const variants = (age) => (age.startsWith('kids') ? ['picture', 'numbers'] : ['numbers', 'picture']);

export function howArt() {
  const board = (...tiles) => el('span', { class: 'sliding-art' }, tiles.map((n) => el('span', { class: n ? null : 'is-gap' }, n)));
  return [[board(1, 2, 0, 3)], [board(1, 2, 3, 0)], [board(1, 0, 3, 2)]];
}

export function start({ root, age, level, variant, random, setInfo, announce, finish }) {
  const puzzle = createPuzzle({ age, level, random });
  const game = new SlidingGame(puzzle);
  const { side } = puzzle;
  const names = Object.keys(SCENES);
  const scene = variant === 'picture' ? names[Math.floor(random() * names.length)] : null;
  let closing = 0;

  // One button per tile. They are put in board order, so Tab and screen readers follow what is seen.
  const buttons = Array.from({ length: side * side }, (_, tile) => {
    if (!tile) return el('button', { type: 'button', class: 'is-gap', disabled: true, 'aria-hidden': 'true' });
    const part = 120 / side;
    const at = tile - 1;
    return el('button', { type: 'button', onClick: () => slide(game.tiles.indexOf(tile)) },
      scene && svg(`${(at % side) * part} ${Math.floor(at / side) * part} ${part} ${part}`, SCENES[scene]), el('span', {}, tile));
  });
  const grid = el('div', { class: `board sliding${scene ? ' sliding--picture' : ''}`, role: 'group', 'aria-label': t(`${ID}.board`) });
  grid.style.setProperty('--cols', side);
  grid.style.setProperty('--rows', side);

  function draw() {
    const focused = document.activeElement;
    grid.replaceChildren(...game.tiles.map((tile) => buttons[tile]));
    if (grid.contains(focused)) focused.focus();
    game.tiles.forEach((tile, i) => tile && buttons[tile].setAttribute('aria-label', t(`${ID}.tile`, { n: tile, row: Math.floor(i / side) + 1, col: (i % side) + 1 })));
    setInfo(t('game.moves', { n: game.moves }));
  }

  function slide(position) {
    const tile = game.tiles[position];
    if (!game.slide(position)) return announce(t(`${ID}.stuck`, { n: tile }));
    draw();
    announce(t('game.moves', { n: game.moves }));
    if (game.won) {
      closing = setTimeout(() => finish({
        result: rate(game.moves, puzzle),
        text: t('game.doneMoves', { n: game.moves }),
        best: { key: `${level}-${side}`, value: game.moves },
      }), 500);
    }
  }

  // Arrow keys push the tile next to the gap in that direction, wherever the focus is on the board.
  grid.addEventListener('keydown', (event) => {
    const gap = game.tiles.indexOf(0);
    const col = gap % side;
    const from = { ArrowLeft: col < side - 1 ? gap + 1 : -1, ArrowRight: col > 0 ? gap - 1 : -1, ArrowUp: gap + side, ArrowDown: gap - side }[event.key];
    if (from === undefined) return;
    event.preventDefault();
    if (game.tiles[from]) slide(from);
  });

  draw();
  root.replaceChildren(grid, ...(scene ? [el('p', { class: 'goal' }, el('span', {}, t(`${ID}.goal`)), svg('0 0 120 120', SCENES[scene]))] : []));

  return {
    inProgress: () => game.moves > 0 && !game.won,
    giveUp() {
      if (game.won) return false;
      game.tiles = solvedTiles(side);
      draw();
      return { text: t('game.answerShown'), board: true };
    },
    destroy: () => clearTimeout(closing),
  };
}
