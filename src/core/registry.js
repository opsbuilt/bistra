// The list of games. Adding a game: see "Adding a game" in CLAUDE.md.
// id = address (/games/<id>/) and key of its texts (src/i18n/*.json, games.<id>).
// `load` present = the game is built; without it the home page shows "Soon".
const ALL = ['kids-young', 'kids-older', 'adult', 'senior'];

export const games = [
  { id: 'memory-pairs', skill: 'memory', ages: ALL, load: () => import('../games/memory-pairs/index.js') },
  { id: 'schulte-table', skill: 'attention', ages: ALL, load: () => import('../games/schulte-table/index.js') },
  { id: 'sliding-puzzle', skill: 'spatial', ages: ALL, load: () => import('../games/sliding-puzzle/index.js') },
  { id: 'mental-maths', skill: 'maths', ages: ALL, load: () => import('../games/mental-maths/index.js') },
  { id: 'sudoku', skill: 'logic', ages: ALL, load: () => import('../games/sudoku/index.js') },
  { id: 'word-guess', load: () => import('../games/word-guess/index.js'), skill: 'words', ages: ['kids-older', 'adult', 'senior'] },
];

export const readyGames = games.filter((game) => game.load);
export const getGame = (id) => games.find((game) => game.id === id);
export const gamesFor = (age) => games.filter((game) => game.ages.includes(age));
export const gamePath = (id) => `/games/${id}/`;
