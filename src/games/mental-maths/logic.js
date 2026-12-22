// Mental maths: rules only. Tested in tests/mental-maths.test.js.
// A question: { a, b, op, answer }. op: 'count' (a pictures), '+', '−', '×', '÷', '%' (a % of b).
import { shuffle } from '../../core/random.js';

export const QUESTIONS = 10;

const int = (random, min, max) => min + Math.floor(random() * (max - min + 1));
const pick = (random, list) => list[Math.floor(random() * list.length)];

// Each kind makes one question. Answers are always whole numbers of 0 or more.
const KINDS = {
  count: (r, max) => ({ op: 'count', a: int(r, 1, max) }),
  add: (r, max, least = 0) => { const a = int(r, least, max - least); return { op: '+', a, b: int(r, least, max - a) }; },
  take: (r, max, least = 0) => { const a = int(r, least * 2, max); return { op: '−', a, b: int(r, least, a - least) }; },
  times: (r, max) => ({ op: '×', a: int(r, 2, max), b: int(r, 2, 10) }),
  divide: (r, max) => { const b = int(r, 2, max); return { op: '÷', a: b * int(r, 2, 10), b }; },
  bigTimes: (r) => ({ op: '×', a: int(r, 11, 49), b: int(r, 3, 9) }),
  percent: (r) => { const a = pick(r, [10, 20, 25, 50, 75]); return { op: '%', a, b: pick(r, a % 20 ? [20, 40, 60, 80, 120, 200, 400] : [10, 20, 30, 40, 50, 80, 120, 150, 300]) }; },
};

// What each age group and level asks. [kind, ...arguments] lists are mixed evenly.
const MIX = {
  young: { easy: [['count', 5]], medium: [['count', 10]], hard: [['add', 10, 1]], expert: [['add', 10, 1], ['take', 10, 1]] },
  older: { easy: [['add', 20], ['take', 20]], medium: [['add', 100, 5], ['take', 100, 5]], hard: [['times', 10], ['add', 100, 10]], expert: [['times', 10], ['divide', 10], ['take', 100, 10]] },
  grown: { easy: [['add', 100, 5], ['take', 100, 5]], medium: [['times', 10], ['divide', 10], ['add', 200, 20]], hard: [['bigTimes'], ['divide', 12], ['take', 500, 50]], expert: [['percent'], ['bigTimes'], ['divide', 15]] },
};

export function solve({ op, a, b }) {
  return { count: a, '+': a + b, '−': a - b, '×': a * b, '÷': a / b, '%': (a * b) / 100 }[op];
}

const group = (age) => (age === 'kids-young' ? 'young' : age === 'kids-older' ? 'older' : 'grown');

/** Ten questions without repeats. Ages 5-8 get 3 answers to choose from. */
export function createRound({ age, level, random = Math.random }) {
  const mix = MIX[group(age)][level];
  const seen = new Set();
  const questions = [];
  for (let tries = 0; questions.length < QUESTIONS; tries++) {
    const [kind, ...args] = mix[questions.length % mix.length];
    const question = KINDS[kind](random, ...args);
    const key = `${question.a}${question.op}${question.b}`;
    if (seen.has(key) && tries < 500) continue;
    seen.add(key);
    question.answer = solve(question);
    if (age === 'kids-young') question.choices = choices(question.answer, random);
    questions.push(question);
  }
  return shuffle(questions, random);
}

/** The right answer and two near misses, in random order. */
function choices(answer, random) {
  const near = shuffle([-2, -1, 1, 2], random).map((step) => answer + step).filter((n) => n >= 0 && n !== answer);
  return shuffle([answer, ...near.slice(0, 2)], random);
}

export class MathsGame {
  constructor(questions) {
    this.questions = questions;
    this.at = 0;
    this.right = 0;
  }

  get question() {
    return this.questions[this.at];
  }

  get done() {
    return this.at === this.questions.length;
  }

  /** True if right. Moves on either way. */
  answer(value) {
    if (this.done) return false;
    const correct = Number(value) === this.question.answer && String(value).trim() !== '';
    if (correct) this.right++;
    this.at++;
    return correct;
  }
}

/** 80% right or more is a win, under 50% a loss. */
export function rate(right, total = QUESTIONS) {
  if (right >= total * 0.8) return 'win';
  return right < total * 0.5 ? 'loss' : 'neutral';
}
