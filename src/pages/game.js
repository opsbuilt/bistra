// The shared game screen: help, pause, restart, difficulty, timer and the result.
// A game module only draws its board and calls finish() (see src/games/memory-pairs/).
import { refreshPage } from '../core/page.js';
import { el, openDialog } from '../core/dom.js';
import { icon } from '../core/pictures.js';
import { t, tRaw, getLocale, localPath } from '../core/i18n.js';
import { store, timerOn } from '../core/store.js';
import { LEVELS, applyResult } from '../core/adapt.js';
import { getGame, gamePath } from '../core/registry.js';
import { dayKey, dailyLevel, dailyRandom, streak } from '../core/daily.js';
import { whenVoice, speak, stopSpeaking } from '../core/speech.js';

const game = getGame(document.body.dataset.game);
const module = await game.load();

const player = store.player(); // null = opened from a shared link: standard settings, nothing saved
const age = player && game.ages.includes(player.age) ? player.age : 'adult';
const timed = timerOn(player) && Boolean(player);
// ?daily: today's puzzle, the same for the whole age group, at a fixed level. It does not move the free-play level.
const daily = new URLSearchParams(location.search).has('daily');
const day = dayKey(); // kept for the whole visit, so a puzzle started before midnight stays the same
const doneToday = () => Boolean(player && store.player()?.days[day]?.includes(game.id));
let level = daily ? dailyLevel(age) : store.game(game.id).level;
let round = null;
let roundNo = 0; // finish() of an old round (a timer still running) is ignored
let roundOver = false;

// Some games offer a choice besides difficulty, such as the size of a Sudoku. The first one is the default (and the daily's).
const variants = module.variants?.(age) ?? [];
let variant = !daily && variants.includes(store.game(game.id).variant) ? store.game(game.id).variant : variants[0];

// ---------- Clock: runs only while the board is visible
let elapsed = 0;
let since = null;
const seconds = () => Math.floor((elapsed + (since === null ? 0 : performance.now() - since)) / 1000);
const clockText = (total) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
function runClock(on) {
  if (since !== null) elapsed += performance.now() - since;
  since = on ? performance.now() : null;
}

// ---------- Page
const board = el('div', { class: 'game__board' });
const live = el('p', { class: 'visually-hidden', role: 'status' });
const info = el('span');
const clock = el('span', { role: 'timer', 'aria-label': t('game.time') });
const levelSelect = el('select', { onChange: () => changeLevel(levelSelect.value) }, LEVELS.map((id) => el('option', { value: id }, t(`levels.${id}`))));
const variantSelect = !daily && variants.length > 1 && el('select', { onChange: () => changeVariant(variantSelect.value) }, variants.map((id) => el('option', { value: id, selected: id === variant }, t(`games.${game.id}.variants.${id}`))));

document.getElementById('app').replaceChildren(
  el('div', { class: 'game__top' },
    el('a', { class: 'icon-btn', href: localPath('/'), 'aria-label': t('game.back') }, icon('back')),
    el('h1', {}, t(`games.${game.id}.name`)),
    el('button', { type: 'button', class: 'icon-btn', onClick: () => showHelp() }, icon('help'), el('span', {}, t('game.how')))),
  el('div', { class: 'game__bar' },
    daily
      ? el('div', { class: 'daily-tag' }, el('p', {}, el('strong', {}, t('daily.title')), ` · ${t(`levels.${level}`)}`), el('a', { class: 'btn', href: localPath(gamePath(game.id)) }, t('daily.freePlay')))
      : el('label', { class: 'field' }, el('span', { class: 'field__label' }, t('game.level')), levelSelect),
    variantSelect && el('label', { class: 'field' }, el('span', { class: 'field__label' }, t(`games.${game.id}.variant`)), variantSelect),
    el('div', { class: 'game__numbers' }, info, timed && clock)),
  board,
  el('div', { class: 'game__controls' },
    el('button', { type: 'button', class: 'btn', onClick: pause }, icon('pause'), t('game.pause')),
    el('button', { type: 'button', class: 'btn', onClick: () => confirmLeave(newRound) }, t('game.restart')),
    el('button', { type: 'button', class: 'btn', onClick: giveUp }, t('game.giveUp'))),
  live,
);

if (timed) setInterval(() => (clock.textContent = clockText(seconds())), 250);

/** Opens a dialog with the clock stopped and, if `cover`, the board hidden. */
function hold(options, cover = false) {
  runClock(false);
  board.classList.toggle('is-covered', cover);
  const resume = () => {
    stopSpeaking();
    board.classList.remove('is-covered');
    runClock(true);
  };
  return openDialog({
    ...options,
    onDismiss: () => { resume(); options.onDismiss?.(); },
    actions: options.actions.map((action) => ({ ...action, run: () => { resume(); action.run?.(); } })),
  });
}

function newRound() {
  round?.destroy();
  board.inert = false;
  levelSelect.value = level;
  elapsed = 0;
  since = null;
  live.textContent = '';
  info.textContent = '';
  const no = ++roundNo;
  roundOver = false;
  round = module.start({
    root: board, age, level, variant,
    finish: (end) => finish(end, no),
    random: daily ? dailyRandom(game.id, age, day) : Math.random, // a restart of the daily gives the same puzzle
    setInfo: (text) => (info.textContent = text), // short text above the board, e.g. "5 moves"
    announce: (text) => (live.textContent = text), // read by screen readers
    seconds: () => (timed ? seconds() : null),
  });
  runClock(true);
}

function setLevel(next) {
  level = next;
  store.updateGame(game.id, { level, wins: 0, losses: 0 });
}

/** Runs `action` at once, or asks first if a round would be lost. */
function confirmLeave(action, onKeep) {
  if (!round.inProgress()) return action();
  hold({
    title: t('game.restartTitle'),
    body: el('p', {}, t('game.restartText')),
    onDismiss: onKeep,
    actions: [{ label: t('game.keepPlaying'), primary: true, run: onKeep }, { label: t('game.newGame'), run: action }],
  });
}

function changeLevel(next) {
  confirmLeave(() => { setLevel(next); newRound(); }, () => (levelSelect.value = level));
}

function changeVariant(next) {
  confirmLeave(() => {
    variant = next;
    store.updateGame(game.id, { variant, wins: 0, losses: 0 });
    newRound();
  }, () => (variantSelect.value = variant));
}

/** giveUp() in a game returns false if the round is already won, nothing, or { text, board: true if the answer is now on the board }.
 * Ends the round as not solved (a loss for the difficulty suggestion; a daily still counts as done). The game may show the answer. */
function giveUp() {
  if (document.querySelector('dialog[open]') || roundOver) return;
  hold({
    title: t('game.giveUpTitle'),
    body: el('p', {}, t('game.giveUpText')),
    actions: [{ label: t('game.keepPlaying'), primary: true }, {
      label: t('game.giveUp'),
      run: () => {
        // The game may show the answer: on the board (shown for a moment before the result) or as a sentence.
        const answer = round.giveUp?.() ?? null;
        if (answer === false) return; // the round was already won
        board.inert = true; // nothing more to do on this board
        const no = roundNo;
        const end = () => finish({ result: 'loss', title: t(answer ? 'game.answerTitle' : 'game.roundOver'), text: answer?.text ?? t('game.gaveUp'), best: null }, no);
        if (answer?.board) {
          live.textContent = answer.text;
          setTimeout(end, 1500);
        } else end();
      },
    }],
  });
}

function pause() {
  if (document.querySelector('dialog[open]')) return;
  hold({ title: t('game.paused'), actions: [{ label: t('game.resume'), primary: true }] }, true);
}

function showHelp() {
  const steps = (age === 'kids-young' && tRaw(`games.${game.id}.howYoung`)) || tRaw(`games.${game.id}.how`);
  const art = module.howArt(age);
  const listen = el('button', { type: 'button', class: 'btn', hidden: true, onClick: () => speak(steps.join(' '), getLocale()) }, icon('sound'), t('game.listen'));
  whenVoice(getLocale(), () => (listen.hidden = false));
  hold({
    title: t('game.how'),
    body: [el('ol', { class: 'how' }, steps.map((step, i) => el('li', {}, el('span', { class: 'how__art', 'aria-hidden': 'true' }, art[i]), el('span', {}, step)))), listen],
    actions: [{ label: t('game.gotIt'), primary: true }],
  });
}

/**
 * Called by the game when a round is over.
 * result: 'win' | 'loss' | 'neutral' for the difficulty suggestion; text: one sentence about the round;
 * title: replaces "Nice."; body: extra nodes; best: { key, value, higher } or null, compared with earlier rounds of the same key.
 */
function finish(end, no = roundNo) {
  if (roundOver || no !== roundNo) return; // a round ends once; a timer of an old round is ignored
  if (document.querySelector('dialog[open]')) return void setTimeout(() => finish(end, no), 300); // paused in the last moment
  roundOver = true;
  const { result, text, title = t('game.done'), body: extra = [], best } = end;
  runClock(false);
  const time = seconds();
  const record = store.game(game.id);
  const before = best && record.best[best.key];
  const isBest = Boolean(player && best && best.value > 0 && (before === undefined || (best.higher ? best.value > before : best.value < before)));
  const { wins, losses, suggest } = daily ? { ...record, suggest: null } : applyResult({ ...record, level }, result);
  store.updateGame(game.id, {
    ...(daily ? {} : { level, wins, losses }),
    played: record.played + 1,
    won: record.won + (result === 'win' ? 1 : 0),
    best: isBest ? { ...record.best, [best.key]: best.value } : record.best,
  });
  if (daily && player) store.finishDaily(game.id, day);

  const body = [el('p', {}, text, isBest ? ` ${t('game.best')}` : ''), ...extra];
  if (timed) body.push(el('p', {}, `${t('game.time')}: ${clockText(time)}`));
  const home = { label: t(player ? 'game.toGames' : 'game.setUp'), run: () => location.assign(localPath('/')) };
  let actions = [{ label: t('game.again'), primary: true, run: newRound }, home];
  if (daily) {
    const days = store.player()?.days ?? {};
    body.push(el('p', {}, t('daily.doneText')), player ? el('p', { class: 'daily-streak' }, t('daily.streak', { n: streak(days, day).current })) : null);
    actions = [{ label: t('daily.freePlay'), primary: true, run: () => location.assign(localPath(gamePath(game.id))) }, home];
  }
  if (player && suggest) {
    const harder = LEVELS.indexOf(suggest) > LEVELS.indexOf(level);
    body.push(el('p', {}, t(harder ? 'game.nudgeUp' : 'game.nudgeDown', { level: t(`levels.${suggest}`) })));
    actions = [
      { label: t('game.tryLevel', { level: t(`levels.${suggest}`) }), primary: true, run: () => { setLevel(suggest); newRound(); } },
      { label: t('game.stayLevel', { level: t(`levels.${level}`) }), run: newRound },
      home,
    ];
  }
  openDialog({ title, body, actions });
}

// Leaving the tab stops a timed game, so a phone call does not cost time.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && timed && round.inProgress()) pause();
});

// A daily already finished today is not played twice.
if (daily && doneToday()) {
  board.replaceChildren(el('div', { class: 'card daily-done' },
    el('p', {}, t('daily.already')),
    el('p', { class: 'daily-streak' }, t('daily.streak', { n: streak(store.player().days, day).current })),
    el('a', { class: 'btn btn--primary', href: localPath(gamePath(game.id)) }, t('daily.freePlay'))));
  document.querySelector('.game__controls').hidden = true;
  document.querySelector('.game__numbers').hidden = true;
  round = { inProgress: () => false, destroy() {} };
} else newRound();
refreshPage();

// Help opens by itself the first time a player meets a game.
if (!player || !player.games[game.id]) {
  store.updateGame(game.id, {}); // remembers the meeting; a daily never sets the free-play level
  showHelp();
}
