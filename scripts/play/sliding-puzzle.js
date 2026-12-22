// Reads the board, solves it a few tiles at a time, and taps the tiles.
import { neighbours } from '../../src/games/sliding-puzzle/logic.js';

/** Shortest moves that bring `wanted` tiles home without moving the `locked` positions. Returns the positions to tap. */
function bring(tiles, side, wanted, locked) {
  const key = (state) => state.join();
  const startState = [tiles.indexOf(0), ...wanted.map((tile) => tiles.indexOf(tile))];
  const goal = wanted.map((tile) => tile - 1);
  const from = new Map([[key(startState), null]]);
  const queue = [startState];
  for (const state of queue) {
    if (goal.every((home, i) => state[i + 1] === home)) {
      const taps = [];
      for (let at = from.get(key(state)); at; at = from.get(key(at.before))) taps.unshift(at.tap);
      return taps;
    }
    for (const tap of neighbours(state[0], side)) {
      if (locked.has(tap)) continue;
      const next = [tap, ...state.slice(1).map((position) => (position === tap ? state[0] : position))];
      if (!from.has(key(next))) from.set(key(next), { before: state, tap }), queue.push(next);
    }
  }
  throw new Error('no solution found');
}

export function solve(start, side) {
  const tiles = [...start];
  const locked = new Set();
  const taps = [];
  const place = (positions) => {
    for (const tap of bring(tiles, side, positions.map((n) => n + 1), locked)) {
      const gap = tiles.indexOf(0);
      [tiles[gap], tiles[tap]] = [tiles[tap], 0];
      taps.push(tap);
    }
    positions.forEach((n) => locked.add(n));
  };
  for (let row = 0; row < side - 2; row++) {
    for (let col = 0; col < side - 2; col++) place([row * side + col]);
    place([row * side + side - 2, row * side + side - 1]);
  }
  for (let col = 0; col < side - 2; col++) place([(side - 2) * side + col, (side - 1) * side + col]);
  place([(side - 1) * side - 2, (side - 1) * side - 1, side * side - 2]);
  return taps;
}

export async function play({ tab, middle }) {
  const tiles = await tab.run("[...document.querySelectorAll('.sliding button')].map((b) => Number(b.querySelector('span')?.textContent ?? 0))");
  const taps = solve(tiles, Math.sqrt(tiles.length));
  const tap = (list) => tab.run(`${JSON.stringify(list)}.forEach((n) => document.querySelectorAll('.sliding button')[n].click())`);
  await tap(taps.slice(0, -1));
  await middle();
  await tap(taps.slice(-1));
}
