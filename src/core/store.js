// Everything Bistra remembers, in one localStorage entry on this device. Nothing is sent anywhere.
import { LEVELS } from './adapt.js';

export const AGES = ['kids-young', 'kids-older', 'adult', 'senior'];
export const AVATARS = ['circle', 'star', 'leaf', 'wave', 'moon', 'square', 'drop', 'sun'];
export const MAX_PLAYERS = 4;
export const NAME_LENGTH = 16;
const KEY = 'bistra';

const object = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const count = (value) => (Number.isInteger(value) && value >= 0 ? value : 0);

function cleanGame(raw) {
  const game = object(raw);
  return {
    level: LEVELS.includes(game.level) ? game.level : 'easy',
    variant: typeof game.variant === 'string' ? game.variant.slice(0, 20) : null, // e.g. the grid size of Sudoku
    wins: count(game.wins),
    losses: count(game.losses),
    best: Object.fromEntries(Object.entries(object(game.best)).filter(([, value]) => count(value) > 0)),
  };
}

function cleanPlayer(raw) {
  const player = object(raw);
  if (typeof player.id !== 'string' || !AGES.includes(player.age)) return null;
  return {
    id: player.id,
    name: String(player.name ?? '').slice(0, NAME_LENGTH),
    avatar: AVATARS.includes(player.avatar) ? player.avatar : AVATARS[0],
    age: player.age,
    timer: typeof player.timer === 'boolean' ? player.timer : null,
    games: Object.fromEntries(Object.entries(object(player.games)).map(([id, game]) => [id, cleanGame(game)])),
  };
}

/** Saved data can be old, damaged or edited by hand: keep what is valid, drop the rest. */
function clean(raw) {
  const data = object(raw);
  const players = (Array.isArray(data.players) ? data.players : []).map(cleanPlayer).filter(Boolean).slice(0, MAX_PLAYERS);
  return {
    v: 1,
    lang: typeof data.lang === 'string' ? data.lang : null,
    theme: ['light', 'dark'].includes(data.theme) ? data.theme : null,
    active: players.some((player) => player.id === data.active) ? data.active : (players[0]?.id ?? null),
    players,
  };
}

export function createStore(storage) {
  // Read fresh every time, so two open tabs do not overwrite each other with old data.
  let fallback = null; // used only when the browser blocks storage
  function read() {
    if (fallback) return clean(structuredClone(fallback));
    try {
      return clean(JSON.parse(storage.getItem(KEY)));
    } catch {
      return clean(null);
    }
  }
  function write(data) {
    try {
      storage.setItem(KEY, JSON.stringify(data));
      fallback = null;
    } catch {
      fallback = data;
    }
  }
  function change(fn) {
    const data = read();
    const result = fn(data);
    write(data);
    return result;
  }
  const activeIn = (data) => data.players.find((player) => player.id === data.active) ?? null;

  return {
    read,
    /** The active player, or null before setup. */
    player: () => activeIn(read()),
    set: (key, value) => change((data) => void (data[key] = value)),
    addPlayer: ({ name, avatar, age }) =>
      change((data) => {
        if (data.players.length >= MAX_PLAYERS) return null;
        const used = data.players.map((player) => Number(player.id.slice(1)) || 0);
        const player = cleanPlayer({ id: `p${Math.max(0, ...used) + 1}`, name, avatar, age });
        data.players.push(player);
        data.active = player.id;
        return player;
      }),
    updatePlayer: (id, changes) =>
      change((data) => {
        const player = data.players.find((item) => item.id === id);
        if (player) Object.assign(player, changes);
      }),
    removePlayer: (id) =>
      change((data) => {
        data.players = data.players.filter((player) => player.id !== id);
        if (data.active === id) data.active = data.players[0]?.id ?? null;
      }),
    /** Level, win and loss counts and personal bests of one game for the active player. */
    game: (id) => cleanGame(activeIn(read())?.games[id]),
    updateGame: (id, changes) =>
      change((data) => {
        const player = activeIn(data);
        if (player) player.games[id] = { ...cleanGame(player.games[id]), ...changes };
      }),
  };
}

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked: createStore falls back to memory
  }
}

export const store = createStore(typeof window === 'undefined' ? null : browserStorage());

/** Is the timer on for this player? Children of 5 to 8 never have one. */
export function timerOn(player) {
  const age = player?.age ?? 'adult';
  if (age === 'kids-young') return false;
  return player?.timer ?? age === 'adult';
}
