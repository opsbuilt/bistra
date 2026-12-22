// Home: first run, "Who is playing?", the Today screen (streak, three daily puzzles, all games) and the stats (#stats).
import '../core/page.js';
import { refreshPage, playerName, avatar } from '../core/page.js';
import { el } from '../core/dom.js';
import { icon, picture } from '../core/pictures.js';
import { t, localPath } from '../core/i18n.js';
import { store, MAX_PLAYERS } from '../core/store.js';
import { gamesFor, gamePath } from '../core/registry.js';
import { dayKey, streak, suggestions } from '../core/daily.js';
import { runSetup } from '../core/setup.js';

const app = document.getElementById('app');
const PICKED = 'bistra-picked'; // this browser session already knows who is playing

function picked(value) {
  try {
    if (value) sessionStorage.setItem(PICKED, '1');
    return sessionStorage.getItem(PICKED) === '1';
  } catch {
    return true; // storage blocked: do not ask on every page
  }
}

/** Removes "#players" and similar from the address, so reload shows the normal home page. */
const clearHash = () => history.replaceState(null, '', location.pathname);

function gameCard(game) {
  const content = [
    el('span', { class: 'skill-icon', dataset: { skill: game.skill } }, icon(game.skill)),
    el('span', { class: 'game-card__text' }, el('strong', {}, t(`games.${game.id}.name`)), el('span', { class: 'skill soft' }, t(`skills.${game.skill}`), !game.load && ` · ${t('home.soon')}`)),
  ];
  return el('li', {}, game.load ? el('a', { class: 'game-card', href: localPath(gamePath(game.id)) }, content) : el('div', { class: 'game-card' }, content));
}

/** A daily puzzle on the Today screen: opens ?daily; shows a tick once done. */
function dailyCard(game, done) {
  return el('li', {}, el('a', { class: `game-card today-card${done ? ' is-done' : ''}`, href: `${localPath(gamePath(game.id))}?daily` },
    el('span', { class: 'skill-icon', dataset: { skill: game.skill } }, icon(game.skill)),
    el('span', { class: 'game-card__text' }, el('strong', {}, t(`games.${game.id}.name`)), el('span', { class: 'skill soft' }, done ? t('home.done') : t('daily.title'))),
    done && el('span', { class: 'today-card__tick', 'aria-hidden': 'true' }, '✓')));
}

function streakCard(player, day) {
  const { current, today } = streak(player.days, day);
  const lines = current
    ? [el('strong', { class: 'streak__number' }, t('daily.streak', { n: current })), el('span', { class: 'soft' }, today ? t('home.streakSafe') : t('home.streakKeep'))]
    : [el('strong', {}, t('home.streakNone'))];
  return el('div', { class: 'card streak' }, el('span', { class: 'streak__icon', 'aria-hidden': 'true' }, picture('spark')), el('span', { class: 'streak__text' }, lines));
}

function showGames() {
  clearHash();
  picked(true);
  refreshPage();
  const player = store.player();
  const day = dayKey();
  const list = gamesFor(player.age).filter((game) => game.load);
  const done = player.days[day] ?? [];
  const heading = el('h1', { class: 'page-title', tabindex: '-1' }, t('home.hello', { name: playerName(player) }));
  app.replaceChildren(
    heading,
    streakCard(player, day),
    el('section', { 'aria-labelledby': 'today' },
      el('h2', { id: 'today' }, t('home.today')),
      el('p', { class: 'soft' }, t('home.dailyCount', { n: list.filter((game) => done.includes(game.id)).length, total: list.length })),
      el('ul', { class: 'today-list' }, suggestions(list, done, day).map((game) => dailyCard(game, done.includes(game.id))))),
    el('section', { 'aria-labelledby': 'all-games' },
      el('h2', { id: 'all-games' }, t('home.allGames')),
      el('ul', { class: 'game-list' }, gamesFor(player.age).map(gameCard))),
    el('p', { class: 'home-links' }, el('a', { class: 'btn', href: '#stats' }, icon('stats'), t('stats.title'))),
  );
  return heading;
}

/** Simple stats of the active player, from what is saved on this device. */
function showStats() {
  const player = store.player();
  const { current } = streak(player.days, dayKey());
  const heading = el('h1', { class: 'page-title', tabindex: '-1' }, t('stats.heading', { name: playerName(player) }));
  const number = (label, value) => el('div', { class: 'stat' }, el('span', { class: 'stat__value' }, value), el('span', { class: 'soft' }, label));
  const rows = gamesFor(player.age).filter((game) => game.load).map((game) => {
    const record = player.games[game.id] ?? { played: 0, won: 0 };
    return el('tr', {}, el('th', { scope: 'row' }, t(`games.${game.id}.name`)), el('td', {}, record.played), el('td', {}, record.won));
  });
  app.replaceChildren(
    el('a', { class: 'icon-btn back-link', href: localPath('/') }, icon('back'), t('stats.back')),
    heading,
    el('div', { class: 'stats-numbers' },
      number(t('stats.current'), current),
      number(t('stats.longest'), Math.max(player.longest, current)),
      number(t('stats.days'), Object.keys(player.days).length)),
    el('div', { class: 'card table-wrap' }, el('table', { class: 'stats-table' },
      el('caption', { class: 'visually-hidden' }, t('stats.perGame')),
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, t('stats.game')), el('th', { scope: 'col' }, t('stats.played')), el('th', { scope: 'col' }, t('stats.won')))),
      el('tbody', {}, rows))),
    el('p', { class: 'soft' }, t('stats.note')),
  );
  return heading;
}

function showPlayers() {
  const { players } = store.read();
  const heading = el('h1', { tabindex: '-1' }, t('player.who'));
  app.replaceChildren(el('div', { class: 'setup' }, heading,
    el('div', { class: 'players' }, players.map((player) =>
      el('button', { type: 'button', class: 'player-tile', onClick: () => { store.set('active', player.id); showGames().focus(); } }, avatar(player.avatar), playerName(player)))),
    players.length < MAX_PLAYERS && el('button', { type: 'button', class: 'btn btn--wide', onClick: addPlayer }, t('player.add'))));
  heading.focus();
}

function addPlayer() {
  runSetup(app, { steps: ['age', 'player'], onDone: () => showGames().focus(), onCancel: showPlayers });
}

function route() {
  const { players } = store.read();
  const hash = location.hash;
  if (!players.length) {
    runSetup(app, { steps: ['language', 'age', 'player'], first: hash === '#setup' ? 1 : 0, onDone: () => showGames().focus() });
  } else if (hash === '#add' && players.length < MAX_PLAYERS) addPlayer();
  else if (hash === '#players' || (players.length > 1 && !picked())) showPlayers();
  else if (hash === '#stats') showStats().focus();
  else showGames();
}

window.addEventListener('hashchange', route); // also Back from #stats to the plain address
route();
