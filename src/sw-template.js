// Service worker: makes Bistra work offline and installable. Written to dist/sw.js at build time
// (vite.config.js fills in VERSION, PRECACHE and LANGUAGES). Only same-origin GET requests are handled;
// nothing is ever sent anywhere.
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__; // English pages and everything every language shares
const LANGUAGES = __LANGUAGES__; // pages and texts of each other language, saved when that language is used
const WORDS = __WORDS__; // Word guess lists of each language, saved when the game is first opened
const CACHE = `bistra-${VERSION}`;

/** Home page in the language of the address: /sl/games/sudoku/ → /sl/ */
function homePage(url) {
  const code = url.pathname.split('/')[1];
  return code in LANGUAGES ? `/${code}/` : '/';
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('bistra-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

// Saves run one after another, so a second request (another tab, a new round) only adds what is still missing
// instead of writing the same files again while the first is busy.
let saving = Promise.resolve();
self.addEventListener('message', (event) => {
  // Saved on request from the page: browsers may fetch files without asking the service worker, so saving on use is not enough.
  const files = LANGUAGES[event.data?.saveLanguage] ?? WORDS[event.data?.saveWords];
  if (!files) return;
  saving = saving
    .then(async () => {
      const cache = await caches.open(CACHE);
      const saved = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
      const missing = files.filter((file) => !saved.has(file));
      if (missing.length) await cache.addAll(missing);
    })
    .catch(() => {}); // offline now: the next visit tries again
  event.waitUntil(saving);
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Pages: the network first, so updates show up; the saved copy offline (?daily pages share their game's copy).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(url.pathname, copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(url.pathname, { ignoreVary: true })) ?? (await caches.match(homePage(url), { ignoreVary: true })) ?? caches.match('/', { ignoreVary: true })),
    );
    return;
  }

  // Everything else has a content hash in its name or never changes: the saved copy first.
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then(
      (hit) =>
        hit ??
        fetch(request).then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
