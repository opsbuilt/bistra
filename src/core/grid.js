// Arrow keys, Home and End move between the cells of a board; Tab enters and leaves it as one stop.
export function gridKeys(grid, cells, cols) {
  cells.forEach((cell, i) => cell.setAttribute('tabindex', i ? '-1' : '0'));
  grid.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const from = cells.indexOf(document.activeElement);
    if (from < 0) return;
    const col = from % cols;
    const to = {
      ArrowLeft: col > 0 ? from - 1 : -1,
      ArrowRight: col < cols - 1 ? from + 1 : -1,
      ArrowUp: from - cols,
      ArrowDown: from + cols,
      Home: 0,
      End: cells.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    cells[to]?.focus();
  });
  grid.addEventListener('focusin', (event) => {
    if (cells.includes(event.target)) cells.forEach((cell) => cell.setAttribute('tabindex', cell === event.target ? '0' : '-1'));
  });
}
