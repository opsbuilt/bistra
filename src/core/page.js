// Shared by every page: player button in the header, saved language, theme that follows the device.
import { el } from './dom.js';
import { picture } from './pictures.js';
import { t, localPath, getLocale } from './i18n.js';
import { store } from './store.js';

const dark = window.matchMedia('(prefers-color-scheme: dark)');

// Wrapped in invisible direction marks, so a right-to-left name does not reorder the sentence around it.
export const playerName = (player) => (player.name ? `\u2068${player.name}\u2069` : t('player.unnamed', { n: player.id.slice(1) }));

export function avatar(id) {
  const node = el('span', { class: 'avatar' }, picture(id));
  return node;
}

/** Applies saved theme and age settings and redraws the player button. Call after changing them. */
export function refreshPage() {
  const { theme } = store.read();
  const player = store.player();
  document.documentElement.dataset.theme = theme ?? (dark.matches ? 'dark' : 'light');
  document.documentElement.dataset.age = player?.age ?? 'adult';
  const slot = document.getElementById('player-slot');
  slot?.replaceChildren(
    ...(player
      ? [el('a', { class: 'icon-btn player-chip', href: `${localPath('/')}#players`, 'aria-label': t('player.switch', { name: playerName(player) }) }, avatar(player.avatar), el('span', {}, playerName(player)))]
      : []),
  );
}

dark.addEventListener('change', refreshPage);
window.addEventListener('storage', refreshPage); // changed in another tab

document.addEventListener('click', (event) => {
  const link = event.target.closest?.('a[data-lang]');
  if (link) store.set('lang', link.dataset.lang);
});

refreshPage();

// Offline and install: production only (in development it would serve old files while editing).
// English and the shared files are saved at once; another language when it is used.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => getLocale() !== 'en' && registration.active?.postMessage({ saveLanguage: getLocale() }))
      .catch(() => {}); // the site works without it
  });
}
