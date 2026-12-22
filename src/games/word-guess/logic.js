// Word guess: rules only. Tested in tests/word-guess.test.js. Word lists: ./words/ (built by scripts/build-words.js).
export const TRIES = 6;
export const ALPHABETS = {
  en: 'abcdefghijklmnopqrstuvwxyz',
  sl: 'abcčdefghijklmnoprsštuvzž',
  pl: 'aąbcćdeęfghijklłmnńoóprsśtuwyzźż',
  ro: 'aăâbcdefghiîjklmnopqrsștțuvwxyz',
};
export const LENGTH = { easy: 4, medium: 5, hard: 5, expert: 6 };

// On-screen keyboards: each language's letters, close to the usual layout, at most 10 keys a row.
export const KEYBOARDS = {
  en: ['qwertyuiop', 'asdfghjkl', '+zxcvbnm-'],
  sl: ['ertzuiopš', 'asdfghjkl', '+cvbnmčž-'],
  pl: ['eęrtyuioó', 'paąsśdfgh', 'jklłzżźcć', '+bnńmw-'],
  ro: ['qwertyuio', 'paăâsșdfg', 'hjklzxcvb', '+nmîț-'],
}; // + is Check, - is Delete

/**
 * Marks for one guess: 'right' (right place), 'elsewhere' (in the word, another place) or 'no'.
 * A letter counts as often as it is in the hidden word: with one E hidden, a second E in the guess is 'no'.
 */
export function mark(guess, answer) {
  const g = [...guess];
  const a = [...answer];
  const marks = g.map((letter, i) => (letter === a[i] ? 'right' : 'no'));
  const left = {};
  a.forEach((letter, i) => marks[i] !== 'right' && (left[letter] = (left[letter] ?? 0) + 1));
  g.forEach((letter, i) => {
    if (marks[i] === 'right' || !left[letter]) return;
    marks[i] = 'elsewhere';
    left[letter]--;
  });
  return marks;
}

/** What is known about each letter so far, for the keyboard: the best mark it got. */
export function letterStates(rows) {
  const rank = { no: 1, elsewhere: 2, right: 3 };
  const states = {};
  for (const { guess, marks } of rows) [...guess].forEach((letter, i) => {
    if (!states[letter] || rank[marks[i]] > rank[states[letter]]) states[letter] = marks[i];
  });
  return states;
}

export class WordGame {
  constructor({ answer, isWord }) {
    this.answer = answer;
    this.isWord = isWord;
    this.rows = [];
  }

  get won() {
    return this.rows.at(-1)?.guess === this.answer;
  }

  get over() {
    return this.won || this.rows.length >= TRIES;
  }

  /** 'short', 'unknown', 'over' or the marks of an accepted guess. Unknown words do not use up a try. */
  guess(word) {
    if (this.over) return 'over';
    if ([...word].length !== [...this.answer].length) return 'short';
    if (!this.isWord(word)) return 'unknown';
    const marks = mark(word, this.answer);
    this.rows.push({ guess: word, marks });
    return marks;
  }
}

/** Guessed is a win, not guessed a loss. */
export const rate = (won) => (won ? 'win' : 'loss');
