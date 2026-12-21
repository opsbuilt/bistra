// The Bistra symbol: a 3 × 3 grid with a spark in one cell, on a 64 × 64 grid.
// Used by the page header (scripts/build-pages.js) and the icon files (scripts/build-icons.js).
export const INK = '#1E2A5A';
export const PAPER = '#FAF7F0';
export const SPARK = '#F2B705';

const CELL = 12;
const STEP = 15.5;
const START = 10.5;
const [SPARK_COL, SPARK_ROW] = [2, 0];

const cells = [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => [col, row])).filter(([col, row]) => col !== SPARK_COL || row !== SPARK_ROW);
const cx = START + SPARK_COL * STEP + CELL / 2;
const cy = START + SPARK_ROW * STEP + CELL / 2;
const [far, near] = [8.7, 2.2];
const spark = `M${cx} ${cy - far}Q${cx + near} ${cy - near} ${cx + far} ${cy}Q${cx + near} ${cy + near} ${cx} ${cy + far}Q${cx - near} ${cy + near} ${cx - far} ${cy}Q${cx - near} ${cy - near} ${cx} ${cy - far}z`;

/** SVG content. `tile`: 'rounded' (normal), 'full' (square, for icons the phone cuts itself), 'none' (reversed, for Ink backgrounds). */
export function symbol(tile = 'rounded') {
  const back = tile === 'none' ? '' : `<rect width="64" height="64"${tile === 'rounded' ? ' rx="16"' : ''} fill="${INK}"/>`;
  const grid = cells.map(([col, row]) => `<rect x="${START + col * STEP}" y="${START + row * STEP}" width="${CELL}" height="${CELL}" rx="3.5"/>`).join('');
  return `${back}<g fill="${PAPER}">${grid}</g><path d="${spark}" fill="${SPARK}"/>`;
}
