// Makes src/games/sudoku/bank.json: puzzles that need a given technique and are slow to find on a phone.
// The game shuffles them (numbers, rows, columns, bands), so each one looks new. Run: npm run sudoku-bank (a few minutes).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';

const WANTED = { '6-2': 120, '6-3': 60, '9-3': 200 }; // size-tier: how many

if (isMainThread) {
  const { logicSolve } = await import('../src/games/sudoku/logic.js');
  const found = Object.fromEntries(Object.keys(WANTED).map((key) => [key, new Set()]));
  const done = () => Object.entries(WANTED).every(([key, n]) => found[key].size >= n);
  const workers = Array.from({ length: Math.max(2, availableParallelism() - 2) }, (_, i) => new Worker(new URL(import.meta.url), { workerData: { keys: Object.keys(WANTED), seed: i } }));
  let shown = 0;
  await new Promise((finish, fail) => {
    for (const worker of workers) {
      worker.on('error', fail); // a crash in a worker stops everything, instead of waiting for ever
      worker.on('message', ({ key, puzzle }) => {
        if (found[key].size < WANTED[key]) found[key].add(puzzle);
        if (found[key].size >= WANTED[key]) workers.forEach((w) => w.postMessage(key)); // enough of this kind
        const total = Object.values(found).reduce((n, set) => n + set.size, 0);
        if (total >= shown + 50) console.log(`${(shown = total)} puzzles...`);
        if (done()) finish();
      });
    }
  });
  await Promise.all(workers.map((worker) => worker.terminate()));
  // Check every puzzle once more before saving.
  for (const [key, set] of Object.entries(found)) for (const text of set) {
    const [size, tier] = key.split('-').map(Number);
    const result = logicSolve([...text].map(Number), size, tier);
    if (!result.solved || result.tier !== tier) throw new Error(`bad puzzle ${key} ${text}`);
  }
  const bank = Object.fromEntries(Object.entries(found).map(([key, set]) => [key, [...set].sort()]));
  writeFileSync(new URL('../src/games/sudoku/bank.json', import.meta.url), `${JSON.stringify(bank, null, 0).replaceAll('],', '],\n')}\n`);
  console.log(Object.entries(bank).map(([key, list]) => `${key}: ${list.length}`).join(', '));
} else {
  const { createSudoku } = await import('../src/games/sudoku/logic.js');
  const { seededRandom } = await import('../src/core/random.js');
  const random = seededRandom(`bank-${workerData.seed}`);
  const keys = [...workerData.keys];
  parentPort.on('message', (full) => keys.includes(full) && keys.length > 1 && keys.splice(keys.indexOf(full), 1));
  for (let round = 0; ; round++) {
    await new Promise((next) => setImmediate(next)); // lets messages from the main thread in
    const key = keys[round % keys.length];
    const [size, tier] = key.split('-').map(Number);
    const level = tier === 3 ? 'expert' : 'hard';
    const sudoku = createSudoku({ size, level, random, budget: 2000, fresh: true });
    if (sudoku.tier === tier) parentPort.postMessage({ key, puzzle: sudoku.puzzle.join('') });
  }
}
