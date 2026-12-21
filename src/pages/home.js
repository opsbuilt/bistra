// Home: first run, "Who is playing?" and the list of games. Daily puzzles and streaks come in Phase 4.
import '../core/page.js';
import { refreshPage, playerName, avatar } from '../core/page.js';
import { el } from '../core/dom.js';
import { icon } from '../core/pictures.js';
import { t, localPath } from '../core/i18n.js';
import { store, MAX_PLAYERS } from '../core/store.js';
import { gamesFor, gamePath } from '../core/registry.js';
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

function showGames() {
  clearHash();
  picked(true);
  refreshPage();
  const heading = el('h1', { class: 'page-title', tabindex: '-1' }, t('home.hello', { name: playerName(store.player()) }));
  app.replaceChildren(heading, el('ul', { class: 'game-list' }, gamesFor(store.player().age).map(gameCard)));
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
  else showGames();
}

window.addEventListener('hashchange', () => location.hash && route());
route();
