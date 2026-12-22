// Mental maths on the page. Ages 5-8 count pictures and pick one of three answers; the others type on a keypad.
import './style.css';
import { el, gameMayTake } from '../../core/dom.js';
import { picture, pictureName, PICTURE_SETS } from '../../core/pictures.js';
import { t } from '../../core/i18n.js';
import { createRound, MathsGame, rate } from './logic.js';

const ID = 'games.mental-maths';
const PAUSE = { 'kids-young': 1600, 'kids-older': 1200, adult: 900, senior: 1400 }; // time to read the feedback
const MAX_DIGITS = 4;

export function howArt(age) {
  if (age === 'kids-young') {
    const row = (n) => el('span', { class: 'maths-art' }, Array.from({ length: n }, () => picture('star')));
    return [[row(3)], [el('span', { class: 'maths-art maths-art--keys' }, ['2', '3', '4'].map((n) => el('span', {}, n)))], [el('span', { class: 'maths-art maths-art--keys' }, el('span', { class: 'is-right' }, '3'))]];
  }
  const keys = (...list) => el('span', { class: 'maths-art maths-art--keys' }, list.map((n) => el('span', {}, n)));
  return [[el('span', { class: 'maths-art maths-art--sum' }, '7 + 5')], [keys('1', '2')], [keys('OK')]];
}

/** "23 + 45", "25 % of 80": the operator signs come from the translation file. */
export function sumText({ op, a, b }) {
  return op === '%' ? t(`${ID}.percentOf`, { a, b }) : `${a} ${t(`${ID}.ops.${op}`)} ${b}`;
}

export function start({ root, age, level, random, setInfo, announce, finish }) {
  const young = age === 'kids-young';
  const game = new MathsGame(createRound({ age, level, random }));
  const total = game.questions.length;
  const timers = new Set();
  const later = (fn, ms) => timers.add(setTimeout(fn, ms));
  let typed = '';
  let waiting = false; // feedback is showing

  const question = el('div', { class: 'maths__question', role: 'img' });
  const display = el('output', { class: 'maths__answer', 'aria-live': 'off' });
  const feedback = el('p', { class: 'maths__feedback' });
  const answers = el('div', { class: young ? 'maths__choices' : 'maths__keys', role: 'group', 'aria-label': t(`${ID}.answers`) });

  if (!young) {
    const key = (label, value, name) => el('button', { type: 'button', class: value === 'ok' ? 'is-ok' : null, 'aria-label': name, onClick: () => press(value) }, label);
    answers.append(...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => key(n, n)), key('⌫', 'back', t(`${ID}.delete`)), key('0', '0'), key(t(`${ID}.ok`), 'ok', t(`${ID}.ok`)));
  }

  function showQuestion() {
    const q = game.question;
    feedback.textContent = '';
    feedback.className = 'maths__feedback';
    typed = '';
    setInfo(t(`${ID}.progress`, { n: game.at + 1, total, right: game.right }));
    if (young) {
      const id = PICTURE_SETS.pictures[Math.floor(random() * PICTURE_SETS.pictures.length)];
      const name = pictureName(id);
      const pictures = (n, gone = 0) => el('span', { class: 'maths__pictures' }, Array.from({ length: n }, (_, i) => el('span', { class: i >= n - gone ? 'is-gone' : null }, picture(id))));
      if (q.op === 'count') question.replaceChildren(el('p', { class: 'maths__ask' }, t(`${ID}.howMany`)), pictures(q.a));
      else if (q.op === '+') question.replaceChildren(el('p', { class: 'maths__ask' }, t(`${ID}.howManyTogether`)), el('span', { class: 'maths__groups' }, pictures(q.a), el('b', {}, '+'), pictures(q.b)));
      else question.replaceChildren(el('p', { class: 'maths__ask' }, t(`${ID}.howManyLeft`)), pictures(q.a, q.b));
      const label = { count: 'sayCount', '+': 'sayAdd', '−': 'sayTake' }[q.op];
      question.setAttribute('aria-label', t(`${ID}.${label}`, { a: q.a, b: q.b, name }));
      answers.replaceChildren(...q.choices.map((n) => el('button', { type: 'button', onClick: (event) => choose(n, event.currentTarget) }, n)));
    } else {
      question.replaceChildren(el('span', { class: 'maths__sum' }, sumText(q), ' = '), display);
      question.setAttribute('aria-label', `${sumText(q)} = ?`);
      drawTyped();
    }
    announce(question.getAttribute('aria-label'));
  }

  function drawTyped() {
    display.textContent = typed || '?';
    display.classList.toggle('is-empty', !typed);
  }

  function press(value) {
    if (waiting || game.done) return;
    if (value === 'ok') return typed && check(typed);
    if (value === 'back') typed = typed.slice(0, -1);
    else if (typed.length < MAX_DIGITS) typed = typed === '0' ? value : typed + value;
    drawTyped();
  }

  function choose(value, button) {
    if (waiting) return;
    button.classList.add('is-chosen');
    check(value);
  }

  function check(value) {
    const { answer } = game.question;
    const right = game.answer(value);
    waiting = true;
    feedback.className = `maths__feedback ${right ? 'is-right' : 'is-wrong'}`;
    feedback.textContent = right ? t(`${ID}.right`) : t(`${ID}.wrong`, { answer });
    if (young) [...answers.children].forEach((button) => button.textContent === String(answer) && button.classList.add('is-answer'));
    announce(feedback.textContent);
    setInfo(t(`${ID}.progress`, { n: game.at, total, right: game.right }));
    later(() => {
      waiting = false;
      if (!game.done) return showQuestion();
      finish({
        result: rate(game.right, total),
        text: t(`${ID}.score`, { n: game.right, total }),
        best: game.right ? { key: `right-${level}`, value: game.right, higher: true } : null,
      });
    }, right ? PAUSE[age] * 0.6 : PAUSE[age]);
  }

  // Typing works too: digits, Backspace and Enter, from anywhere on the page.
  const onKey = (event) => {
    if (young || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]') || !root.isConnected || !gameMayTake(event, root)) return;
    const value = /^[0-9]$/.test(event.key) ? event.key : { Backspace: 'back', Enter: 'ok' }[event.key];
    if (!value || (value === 'ok' && answers.contains(document.activeElement))) return; // Enter on a key presses that key
    event.preventDefault();
    press(value);
  };
  document.addEventListener('keydown', onKey);

  root.replaceChildren(el('div', { class: `maths${young ? ' maths--young' : ''}` }, question, feedback, answers));
  showQuestion();

  return {
    inProgress: () => game.at > 0 && !game.done,
    giveUp() {
      if (game.done) return false;
      timers.forEach(clearTimeout);
      waiting = true;
      game.at = total;
    },
    destroy() {
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', onKey);
    },
  };
}
