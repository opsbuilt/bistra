// Sudoku on the page: board, number pad, notes, undo and hints.
import './style.css';
import { el } from '../../core/dom.js';
import { gridKeys } from '../../core/grid.js';
import { picture, pictureName } from '../../core/pictures.js';
import { t } from '../../core/i18n.js';
import { createSudoku, shape, clashes, hintCell, rate } from './logic.js';

const ID = 'games.sudoku';
const PICTURES = ['sun', 'fish', 'leaf', 'heart']; // ages 5-8: pictures instead of 1-4
const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };

export const variants = (age) => ({ 'kids-young': [], 'kids-older': ['6', '4', '9'] }[age] ?? ['9', '6', '4']);

export function howArt(age) {
  const young = age === 'kids-young';
  const face = (n) => (young ? picture(PICTURES[n - 1]) : String(n));
  const row = (...list) => el('span', { class: 'sudoku-art' }, list.map((n) => el('span', { class: n ? null : 'is-empty' }, n ? face(n) : '')));
  return [[row(1, 2, 0, 4)], [row(1, 2, 3, 4)], [el('span', { class: 'sudoku-art sudoku-art--col' }, [1, 3, 2].map((n) => el('span', {}, face(n))))]];
}

export function start({ root, age, level, variant, random, setInfo, announce, seconds, finish }) {
  const young = age === 'kids-young';
  const size = young ? 4 : Number(variant ?? 9);
  const { puzzle, solution } = createSudoku({ size, level, young, random });
  const { peers } = shape(size);
  const [bh, bw] = BOX[size];
  const entries = [...puzzle];
  const notes = new Array(size * size).fill(0); // bit masks
  const history = [];
  let selected = puzzle.indexOf(0);
  let notesOn = false;
  let hints = 0;
  let closing = 0;
  const hinted = new Set();
  const wrongShown = new Set(); // marked by a hint
  const name = (n) => (young ? pictureName(PICTURES[n - 1]) : String(n));
  const face = (n) => (young ? picture(PICTURES[n - 1]) : String(n));

  const cells = puzzle.map((_, cell) => el('button', {
    type: 'button',
    class: [(cell % size) % bw === bw - 1 && cell % size < size - 1 && 'box-right', Math.floor(cell / size) % bh === bh - 1 && cell < size * (size - 1) && 'box-bottom', puzzle[cell] && 'is-given'].filter(Boolean).join(' '),
    onClick: () => select(cell),
  }));
  const grid = el('div', { class: `board sudoku sudoku--${size}${young ? ' sudoku--young' : ''}`, role: 'group', 'aria-label': t(`${ID}.board`) }, cells);
  grid.style.setProperty('--cols', size);
  grid.style.setProperty('--rows', size);
  if (size === 9) grid.dataset.dense = 32; // smallest cell in px on a small phone, see scripts/check-app.js
  if (size === 6) grid.dataset.dense = 44;

  const keys = Array.from({ length: size }, (_, i) => el('button', { type: 'button', 'aria-label': name(i + 1), onClick: () => enter(i + 1) }, face(i + 1)));
  const erase = el('button', { type: 'button', class: 'is-tool', 'aria-label': t(`${ID}.erase`), onClick: () => enter(0) }, '⌫');
  const pad = el('div', { class: `sudoku-pad sudoku-pad--${size}`, role: 'group', 'aria-label': t(`${ID}.pad`) }, keys, erase);
  const notesButton = !young && el('button', { type: 'button', class: 'btn', 'data-tool': 'notes', 'aria-pressed': 'false', onClick: () => toggleNotes() }, t(`${ID}.notes`));
  const undoButton = el('button', { type: 'button', class: 'btn', 'data-tool': 'undo', disabled: true, onClick: undo }, t(`${ID}.undo`));
  const hintButton = el('button', { type: 'button', class: 'btn', 'data-tool': 'hint', onClick: hint }, t(`${ID}.hint`));
  const tools = el('div', { class: 'sudoku-tools' }, notesButton, undoButton, hintButton);

  const won = () => entries.every((value, cell) => value === solution[cell]);

  function draw() {
    const clash = clashes(entries, size);
    const chosen = entries[selected];
    cells.forEach((button, cell) => {
      const value = entries[cell];
      const wrong = (young && value && value !== solution[cell]) || wrongShown.has(cell);
      button.classList.toggle('is-selected', cell === selected);
      button.classList.toggle('is-near', cell !== selected && peers[selected].includes(cell));
      button.classList.toggle('is-same', Boolean(value) && value === chosen && cell !== selected);
      button.classList.toggle('is-clash', clash[cell] && !puzzle[cell]);
      button.classList.toggle('is-wrong', Boolean(wrong));
      button.classList.toggle('is-hint', hinted.has(cell));
      const row = Math.floor(cell / size) + 1;
      const col = (cell % size) + 1;
      if (value) {
        button.replaceChildren(el('span', { class: 'sudoku__value' }, face(value)));
        button.setAttribute('aria-label', t(`${ID}.cell`, { row, col, value: name(value) }) + (puzzle[cell] ? `, ${t(`${ID}.given`)}` : '') + (clash[cell] ? `, ${t(`${ID}.clash`)}` : ''));
      } else if (notes[cell]) {
        const list = Array.from({ length: size }, (_, i) => i + 1).filter((n) => notes[cell] & (1 << (n - 1)));
        button.replaceChildren(el('span', { class: 'sudoku__notes' }, Array.from({ length: size }, (_, i) => el('span', {}, list.includes(i + 1) ? String(i + 1) : ''))));
        button.setAttribute('aria-label', t(`${ID}.cellNotes`, { row, col, notes: list.join(', ') }));
      } else {
        button.replaceChildren();
        button.setAttribute('aria-label', t(`${ID}.cellEmpty`, { row, col }));
      }
    });
    keys.forEach((key, i) => key.classList.toggle('is-done', entries.filter((v) => v === i + 1).length >= size));
    undoButton.disabled = !history.length;
    const left = entries.filter((value) => !value).length;
    setInfo(hints ? t(`${ID}.leftHints`, { n: left, hints }) : t(`${ID}.left`, { n: left }));
  }

  function select(cell) {
    selected = cell;
    draw();
  }

  function remember() {
    history.push({ entries: [...entries], notes: [...notes], selected });
    if (history.length > 300) history.shift();
  }

  function enter(n) {
    if (won()) return;
    if (puzzle[selected]) return announce(t(`${ID}.fixed`));
    if (notesOn && n) {
      if (entries[selected]) return;
      remember();
      notes[selected] ^= 1 << (n - 1);
      draw();
      return announce(t(`${ID}.cellNotes`, { row: Math.floor(selected / size) + 1, col: (selected % size) + 1, notes: Array.from({ length: size }, (_, i) => i + 1).filter((v) => notes[selected] & (1 << (v - 1))).join(', ') }));
    }
    if (entries[selected] === n && !(n === 0 && notes[selected])) return;
    remember();
    entries[selected] = n;
    wrongShown.delete(selected);
    hinted.delete(selected);
    if (n) for (const p of peers[selected]) notes[p] &= ~(1 << (n - 1)); // a placed number clears that note nearby
    else notes[selected] = 0;
    draw();
    announce(n ? name(n) : t(`${ID}.erased`));
    check();
  }

  function check() {
    if (entries.some((value) => !value)) return;
    if (!won()) return announce(t(`${ID}.notYet`));
    const time = seconds();
    grid.classList.add('is-won');
    closing = setTimeout(() => finish({
      result: rate(hints),
      text: hints ? t(`${ID}.solvedHints`, { n: hints }) : t(`${ID}.solved`),
      best: time && !hints ? { key: `time-${size}-${level}`, value: time } : null,
    }), 700);
  }

  function undo() {
    const last = history.pop();
    if (!last || won()) return;
    entries.splice(0, entries.length, ...last.entries);
    notes.splice(0, notes.length, ...last.notes);
    selected = last.selected;
    wrongShown.clear();
    draw();
    cells[selected].focus();
    announce(t(`${ID}.undone`));
  }

  // A hint first points at a wrong number; if there is none, it fills in the cell that is easiest to find next.
  function hint() {
    if (won()) return;
    hints++;
    const wrong = entries.findIndex((value, cell) => value && value !== solution[cell] && !wrongShown.has(cell));
    if (wrong >= 0) {
      wrongShown.add(wrong);
      selected = wrong;
      draw();
      cells[wrong].focus();
      return announce(t(`${ID}.hintWrong`, { row: Math.floor(wrong / size) + 1, col: (wrong % size) + 1 }));
    }
    const cell = hintCell(entries, solution, size);
    remember();
    entries[cell] = solution[cell];
    notes[cell] = 0;
    for (const p of peers[cell]) notes[p] &= ~(1 << (solution[cell] - 1));
    hinted.add(cell);
    selected = cell;
    draw();
    cells[cell].focus();
    announce(t(`${ID}.hintPlaced`, { row: Math.floor(cell / size) + 1, col: (cell % size) + 1, value: name(solution[cell]) }));
    check();
  }

  function toggleNotes() {
    notesOn = !notesOn;
    notesButton.setAttribute('aria-pressed', String(notesOn));
    pad.classList.toggle('is-notes', notesOn);
    announce(t(notesOn ? `${ID}.notesOn` : `${ID}.notesOff`));
  }

  // Keyboard: arrows move (see grid.js), numbers fill in, Backspace or Delete erases, N switches notes.
  grid.addEventListener('focusin', (event) => {
    const cell = cells.indexOf(event.target);
    if (cell >= 0 && cell !== selected) select(cell);
  });
  grid.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const n = Number(event.key);
    if (Number.isInteger(n) && n >= 1 && n <= size) enter(n);
    else if (['Backspace', 'Delete', '0'].includes(event.key)) enter(0);
    else if (event.key.toLowerCase() === 'n' && notesButton) toggleNotes();
    else return;
    event.preventDefault();
  });

  gridKeys(grid, cells, size);
  cells.forEach((cell, i) => cell.setAttribute('tabindex', i === selected ? '0' : '-1'));
  root.replaceChildren(grid, pad, tools);
  draw();

  return {
    inProgress: () => history.length > 0 && !won(),
    giveUp() {
      if (won()) return false;
      clearTimeout(closing);
      entries.splice(0, entries.length, ...solution);
      wrongShown.clear();
      draw();
      return { text: t(`${ID}.solution`), board: true };
    },
    destroy: () => clearTimeout(closing),
  };
}
