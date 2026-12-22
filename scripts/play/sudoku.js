// Reads the givens, solves the puzzle, and fills it in. Also uses notes, a wrong number with undo, and (on Expert) a hint.
import { logicSolve } from '../../src/games/sudoku/logic.js';

export async function play({ tab, level, middle, note }) {
  const givens = await tab.run(`(() => {
    const faces = [...document.querySelectorAll('.sudoku-pad button:not(.is-tool)')].map((b) => b.innerHTML);
    return [...document.querySelectorAll('.sudoku button')].map((cell) => {
      const value = cell.querySelector('.sudoku__value');
      return value ? faces.indexOf(value.innerHTML) + 1 : 0;
    });
  })()`);
  const size = Math.sqrt(givens.length);
  const { solved, grid } = logicSolve(givens, size, 3);
  if (!solved) return note('sudoku', [`could not solve ${givens.join('')}`]);
  const open = givens.map((v, cell) => (v ? -1 : cell)).filter((cell) => cell >= 0);
  const fill = (cells) => tab.run(`(() => {
    const cells = document.querySelectorAll('.sudoku button'), keys = document.querySelectorAll('.sudoku-pad button');
    for (const [cell, n] of ${JSON.stringify(cells.map((cell) => [cell, grid[cell]]))}) { cells[cell].click(); keys[n - 1].click(); }
  })()`);
  const [first] = open;
  const tools = await tab.run(`(() => {
    const cells = document.querySelectorAll('.sudoku button'), keys = document.querySelectorAll('.sudoku-pad button');
    const notes = document.querySelector('[data-tool=notes]'), undo = document.querySelector('[data-tool=undo]');
    const found = [];
    cells[${first}].click();
    if (notes) {
      notes.click(); keys[0].click(); keys[1].click(); notes.click();
      if (cells[${first}].querySelectorAll('.sudoku__notes span:not(:empty)').length !== 2) found.push('notes not shown');
    }
    keys[${grid[first] % size}].click(); // a wrong number
    undo.click();
    if (cells[${first}].querySelector('.sudoku__value')) found.push('undo did not take the number back');
    return found;
  })()`);
  note('tools', tools);
  if (level === 'expert') {
    await tab.run("document.querySelector('[data-tool=hint]').click()");
    if (!(await tab.run(`Boolean(document.querySelector('.sudoku .is-hint'))`))) note('hint', ['no cell filled in']);
  }
  const left = await tab.run(`[...document.querySelectorAll('.sudoku button')].map((c, i) => c.querySelector('.sudoku__value') ? -1 : i).filter((i) => i >= 0)`);
  await fill(left.slice(0, -1));
  await middle();
  await fill(left.slice(-1));
}
