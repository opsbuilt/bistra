// The shared game screen: help, pause, restart, difficulty, timer and the result.
// A game module only draws its board and calls finish() (see src/games/memory-pairs/).
import { refreshPage } from '../core/page.js';
import { el, openDialog } from '../core/dom.js';
import { icon } from '../core/pictures.js';
import { t, tRaw, getLocale, localPath } from '../core/i18n.js';
import { store, timerOn } from '../core/store.js';
import { LEVELS, applyResult } from '../core/adapt.js';
import { getGame } from '../core/registry.js';
import { whenVoice, speak, stopSpeaking } from '../core/speech.js';

const game = getGame(document.body.dataset.game);
const module = await game.load();

const player = store.player(); // null = opened from a shared link: standard settings, nothing saved
const age = player && game.ages.includes(player.age) ? player.age : 'adult';
const timed = timerOn(player) && Boolean(player);
let level = store.game(game.id).level;
let round = null;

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
const moves = el('span');
const clock = el('span', { role: 'timer', 'aria-label': t('game.time') });
const levelSelect = el('select', { onChange: () => changeLevel(levelSelect.value) }, LEVELS.map((id) => el('option', { value: id }, t(`levels.${id}`))));

document.getElementById('app').replaceChildren(
  el('div', { class: 'game__top' },
    el('a', { class: 'icon-btn', href: localPath('/'), 'aria-label': t('game.back') }, icon('back')),
    el('h1', {}, t(`games.${game.id}.name`)),
    el('button', { type: 'button', class: 'icon-btn', onClick: () => showHelp() }, icon('help'), el('span', {}, t('game.how')))),
  el('div', { class: 'game__bar' },
    el('label', { class: 'field' }, el('span', { class: 'field__label' }, t('game.level')), levelSelect),
    el('div', { class: 'game__numbers' }, moves, timed && clock)),
  board,
  el('div', { class: 'game__controls' },
    el('button', { type: 'button', class: 'btn', onClick: pause }, icon('pause'), t('game.pause')),
    el('button', { type: 'button', class: 'btn', onClick: () => confirmLeave(newRound) }, t('game.restart'))),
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

function setMoves(n) {
  moves.textContent = t('game.moves', { n });
}

function newRound() {
  round?.destroy();
  levelSelect.value = level;
  elapsed = 0;
  since = null;
  live.textContent = '';
  setMoves(0);
  round = module.start({ root: board, age, level, random: Math.random, setMoves, announce: (text) => (live.textContent = text), finish });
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

function pause() {
  if (document.querySelector('dialog[open]')) return;
  hold({ title: t('game.paused'), actions: [{ label: t('game.resume'), primary: true }] }, true);
}

function showHelp() {
  const steps = tRaw(`games.${game.id}.how`);
  const art = module.howArt();
  const listen = el('button', { type: 'button', class: 'btn', hidden: true, onClick: () => speak(steps.join(' '), getLocale()) }, icon('sound'), t('game.listen'));
  whenVoice(getLocale(), () => (listen.hidden = false));
  hold({
    title: t('game.how'),
    body: [el('ol', { class: 'how' }, steps.map((step, i) => el('li', {}, el('span', { class: 'how__art', 'aria-hidden': 'true' }, art[i]), el('span', {}, step)))), listen],
    actions: [{ label: t('game.gotIt'), primary: true }],
  });
}

function finish({ result, moves: used, bestKey }) {
  if (document.querySelector('dialog[open]')) return void setTimeout(() => finish({ result, moves: used, bestKey }), 300); // paused in the last moment
  runClock(false);
  const time = seconds();
  const record = store.game(game.id);
  const isBest = player && !(record.best[bestKey] <= used);
  const { wins, losses, suggest } = applyResult({ ...record, level }, result);
  store.updateGame(game.id, { level, wins, losses, best: isBest ? { ...record.best, [bestKey]: used } : record.best });

  const body = [el('p', {}, t('game.doneMoves', { n: used }), isBest ? ` ${t('game.best')}` : '')];
  if (timed) body.push(el('p', {}, `${t('game.time')}: ${clockText(time)}`));
  const home = { label: t(player ? 'game.toGames' : 'game.setUp'), run: () => location.assign(localPath('/')) };
  let actions = [{ label: t('game.again'), primary: true, run: newRound }, home];
  if (player && suggest) {
    const harder = LEVELS.indexOf(suggest) > LEVELS.indexOf(level);
    body.push(el('p', {}, t(harder ? 'game.nudgeUp' : 'game.nudgeDown', { level: t(`levels.${suggest}`) })));
    actions = [
      { label: t('game.tryLevel', { level: t(`levels.${suggest}`) }), primary: true, run: () => { setLevel(suggest); newRound(); } },
      { label: t('game.stayLevel', { level: t(`levels.${level}`) }), run: newRound },
      home,
    ];
  }
  openDialog({ title: t('game.done'), body, actions });
}

// Leaving the tab stops a timed game, so a phone call does not cost time.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && timed && round.inProgress()) pause();
});

newRound();
refreshPage();

// Help opens by itself the first time a player meets a game.
if (!player || !player.games[game.id]) {
  store.updateGame(game.id, { level });
  showHelp();
}
