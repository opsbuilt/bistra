// Settings: theme, players, and difficulty and timer for the active player.
import { refreshPage, playerName, avatar } from '../core/page.js';
import { el, openDialog } from '../core/dom.js';
import { t, localPath } from '../core/i18n.js';
import { store, AGES, MAX_PLAYERS, timerOn } from '../core/store.js';
import { LEVELS } from '../core/adapt.js';
import { gamesFor } from '../core/registry.js';
import { avatarPicker, nameField } from '../core/setup.js';

const app = document.getElementById('app');

function select(label, options, value, onChange) {
  const node = el('select', { onChange: (event) => onChange(event.target.value) }, options.map(([id, text]) => el('option', { value: id, selected: id === value }, text)));
  return el('label', { class: 'field' }, el('span', { class: 'field__label' }, label), node);
}

function editPlayer(player) {
  const fields = el('div', {}, nameField(player.name), avatarPicker(player.avatar));
  openDialog({
    title: t('player.editTitle', { name: playerName(player) }),
    body: fields,
    actions: [
      { label: t('settings.save'), primary: true, run: () => {
        store.updatePlayer(player.id, { name: fields.querySelector('[name=name]').value.trim(), avatar: fields.querySelector('[name=avatar]:checked').value });
        render();
      } },
      { label: t('settings.cancel') },
    ],
  });
}

function removePlayer(player) {
  openDialog({
    title: t('player.removeTitle', { name: playerName(player) }),
    body: el('p', {}, t('player.removeText')),
    actions: [
      { label: t('settings.cancel'), primary: true },
      { label: t('player.remove'), run: () => { store.removePlayer(player.id); render(); } },
    ],
  });
}

function playerCard(player, active) {
  const name = playerName(player);
  return el('li', { class: 'card' },
    el('div', { class: 'player-row' }, avatar(player.avatar), el('h3', {}, name), player.id === active && el('span', { class: 'soft' }, t('player.playing'))),
    select(t('settings.age'), AGES.map((id) => [id, t(`ages.${id}.name`)]), player.age, (age) => { store.updatePlayer(player.id, { age, timer: null }); render(); }),
    el('div', { class: 'row' },
      el('button', { type: 'button', class: 'btn', 'aria-label': t('player.editTitle', { name }), onClick: () => editPlayer(player) }, t('player.edit')),
      el('button', { type: 'button', class: 'btn btn--danger', 'aria-label': t('player.removeTitle', { name }), onClick: () => removePlayer(player) }, t('player.remove'))));
}

// Everything Bistra keeps on this device: saved data, offline copy and the service worker that makes it.
function removeAll() {
  openDialog({
    title: t('settings.deleteConfirmTitle'),
    body: el('p', {}, t('settings.deleteConfirmText')),
    actions: [
      { label: t('settings.cancel'), primary: true },
      { label: t('settings.deleteButton'), run: async () => {
        store.removeAll();
        try {
          await Promise.all((await caches.keys()).map((name) => caches.delete(name)));
          await Promise.all((await navigator.serviceWorker.getRegistrations()).map((registration) => registration.unregister()));
        } catch {
          // not available in this browser: nothing to remove
        }
        location.assign(localPath('/'));
      } },
    ],
  });
}

function render() {
  refreshPage();
  const { theme, players, active } = store.read();
  const player = store.player();
  app.replaceChildren(
    el('section', { class: 'card' }, el('h2', {}, t('settings.display')),
      select(t('settings.theme'), [['', t('settings.themeDevice')], ['light', t('settings.themeLight')], ['dark', t('settings.themeDark')]], theme ?? '', (value) => { store.set('theme', value || null); refreshPage(); })),
    ...(player ? [el('section', { class: 'card' }, el('h2', {}, t('settings.gamesFor', { name: playerName(player) })),
      gamesFor(player.age).filter((game) => game.load).map((game) =>
        select(t(`games.${game.id}.name`), LEVELS.map((level) => [level, t(`levels.${level}`)]), store.game(game.id).level, (level) => store.updateGame(game.id, { level, wins: 0, losses: 0 }))),
      player.age !== 'kids-young' && el('label', { class: 'choice' },
        el('input', { type: 'checkbox', checked: timerOn(player), onChange: (event) => store.updatePlayer(player.id, { timer: event.target.checked }) }), t('settings.timer')))] : []),
    el('section', {}, el('h2', {}, t('settings.players')),
      el('ul', {}, players.map((item) => playerCard(item, active))),
      players.length < MAX_PLAYERS && el('a', { class: 'btn', href: `${localPath('/')}#add` }, t('player.add')),
      el('p', { class: 'soft' }, t('settings.stored'))),
    el('section', { class: 'card' }, el('h2', {}, t('settings.offline')),
      el('p', {}, t('settings.offlineText')),
      el('p', {}, t('settings.iphone'))),
    el('section', { class: 'card' }, el('h2', {}, t('settings.deleteTitle')),
      el('p', {}, t('settings.deleteText')),
      el('button', { type: 'button', class: 'btn btn--danger', 'data-action': 'remove-all', onClick: removeAll }, t('settings.deleteButton'))),
  );
}

render();
