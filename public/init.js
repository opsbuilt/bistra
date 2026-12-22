// Runs before the page is drawn: theme and age settings (no flash), and the first language choice.
(function () {
  var root = document.documentElement;
  var saved = {};
  try {
    saved = JSON.parse(localStorage.getItem('bistra')) || {};
  } catch (e) { /* no saved data */ }
  var dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = saved.theme === 'dark' || saved.theme === 'light' ? saved.theme : dark ? 'dark' : 'light';
  var player = (Array.isArray(saved.players) ? saved.players : []).find(function (p) { return p && p.id === saved.active; });
  root.dataset.age = player && ['kids-young', 'kids-older', 'adult', 'senior'].indexOf(player.age) >= 0 ? player.age : 'adult';

  // Only the bare address picks a language: the saved choice, else the browser's. Every other link is respected.
  if (location.pathname !== '/') return;
  var known = root.dataset.languages.split(' ');
  var wanted = known.indexOf(saved.lang) >= 0 ? saved.lang : (navigator.languages || [navigator.language])
    .map(function (code) { return String(code).slice(0, 2).toLowerCase(); })
    .find(function (code) { return known.indexOf(code) >= 0; });
  if (wanted && wanted !== 'en') location.replace('/' + wanted + '/' + location.hash);
})();
