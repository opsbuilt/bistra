// Writes the HTML pages: home, settings, 404, privacy, terms, licences and one page per finished game, in every language.
// Each has its own address, title and description. Runs before `npm run dev` and `npm run build`; output is not committed.
import { writeFileSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { t, tRaw, languages, setLanguage, localPath, getLocale } from '../src/core/i18n.js';
import { games, readyGames, gamePath } from '../src/core/registry.js';
import { ICONS } from '../src/core/pictures.js';
import { symbol } from '../src/brand/symbol.js';
import { headersFile } from '../config/security-headers.js';
import { SITE_URL, LIVE, IS_RELEASE, OPERATOR, CONTACT_EMAIL, LEGAL_UPDATED, launchProblems } from '../config/site.js';

// A published site needs everything the legal pages promise (a real contact).
if ((LIVE || IS_RELEASE) && launchProblems().length) throw new Error(`Not ready to go live:\n  ${launchProblems().join('\n  ')}`);

const root = resolve(import.meta.dirname, '..');
const codes = languages.map((lang) => lang.code);
const LOCALES = { en: 'en_GB', sl: 'sl_SI', pl: 'pl_PL', ro: 'ro_RO' };
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const font = (name, weight) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff2" />`;

/** `path` has no language prefix. `index: false` keeps a page out of search engines for good. */
function page(lang, { path, title, description, script, content, body = '', index = true }) {
  const alternates = [...codes.map((code) => [code, code]), ['x-default', 'en']]
    .map(([hreflang, code]) => `<link rel="alternate" hreflang="${hreflang}" href="${SITE_URL}${localPath(path, code)}" />`);
  // Share preview for public pages (absolute addresses, as link previews need).
  const share = index ? [
    '<meta property="og:type" content="website" />', '<meta property="og:site_name" content="Bistra" />',
    `<meta property="og:title" content="${esc(title)}" />`, `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${SITE_URL}${localPath(path)}" />`, `<meta property="og:locale" content="${LOCALES[lang]}" />`,
    `<meta property="og:image" content="${SITE_URL}/og-image.png" />`, '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />',
    `<meta property="og:image:alt" content="${esc(t('site.shareAlt'))}" />`, '<meta name="twitter:card" content="summary_large_image" />',
  ] : [];
  const search = index && LIVE ? [`<link rel="canonical" href="${SITE_URL}${localPath(path)}" />`, ...alternates] : ['<meta name="robots" content="noindex" />', ...(index ? alternates : [])];
  const links = languages
    .map(({ code, name }) => `<li><a href="${localPath(path, code)}" data-lang="${code}" lang="${code}" hreflang="${code}"${code === lang ? ' aria-current="true"' : ''}>${esc(name)}</a></li>`)
    .join('');
  return `<!doctype html>
<html lang="${lang}" data-languages="${codes.join(' ')}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    ${search.join('\n    ')}
    ${share.join('\n    ')}
    <meta name="theme-color" content="#FAF7F0" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#1E2A5A" media="(prefers-color-scheme: dark)" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <link rel="manifest" href="${lang === 'en' ? '/manifest.webmanifest' : `/manifest-${lang}.webmanifest`}" />
    <script src="/init.js"></script>
    ${font('nunito', 800)}
    ${font('atkinson-hyperlegible-next', 400)}
    <link rel="stylesheet" href="/src/styles/main.css" />
    <script type="module" src="/src/i18n/use-${lang}.js"></script>
    <script type="module" src="${script}"></script>
  </head>
  <body${body}>
    <a class="skip-link" href="#main">${esc(t('site.skip'))}</a>
    <header class="site-header">
      <div class="container">
        <a class="wordmark" href="${localPath('/')}" aria-label="${esc(t('header.home'))}"><svg class="wordmark__symbol" viewBox="0 0 64 64" aria-hidden="true">${symbol()}</svg><span>bistra</span></a>
        <div id="player-slot"></div>
        <a class="icon-btn" href="${localPath('/settings/')}" aria-label="${esc(t('header.settings'))}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS.settings}"/></svg></a>
      </div>
    </header>
    <main id="main" tabindex="-1">
      <div class="container">
        ${content}
        <noscript><p>${esc(t('site.noscript'))}</p></noscript>
      </div>
    </main>
    <footer class="site-footer">
      <div class="container">
        <p>${esc(t('footer.line'))}</p>
        <nav aria-label="${esc(t('footer.legal'))}"><ul>${['privacy', 'terms', 'licenses'].map((id) => `<li><a href="${localPath(`/${id}/`)}"${path === `/${id}/` ? ' aria-current="page"' : ''}>${esc(t(`footer.${id}`))}</a></li>`).join('')}</ul></nav>
        <nav aria-label="${esc(t('header.language'))}"><ul>${links}</ul></nav>
      </div>
    </footer>
  </body>
</html>
`;
}

// ---------- Privacy, terms and licences
// Texts may contain [text](address) links and {email} / {operator}; everything else is escaped.
function rich(text) {
  return esc(text)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, label, href) => {
      const outside = /^https?:/.test(href);
      const ours = /^\/(privacy|terms|licenses|settings)\/$/.test(href); // our own pages exist in every language
      return `<a href="${ours ? localPath(href) : href}"${outside ? ' rel="noopener noreferrer"' : ''}>${label}</a>`;
    })
    .replace(/\{email\}/g, `<a href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>`)
    .replace(/\{operator\}/g, esc(OPERATOR));
}
const block = (item) => (typeof item === 'string' ? `<p>${rich(item)}</p>` : `<ul>${item.list.map((line) => `<li>${rich(line)}</li>`).join('')}</ul>`);

function legalContent(id) {
  const date = new Intl.DateTimeFormat(LOCALES[getLocale()].replace('_', '-'), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(LEGAL_UPDATED));
  // Translated pages point to the English original, which applies.
  const original = getLocale() === 'en' ? '' : `<p class="soft">${esc(t('legal.translation'))} <a href="/${id}/" lang="en" hreflang="en">English</a></p>`;
  const top = `<h1 class="page-title">${esc(t(`legal.${id}.title`))}</h1><p class="lead">${rich(t(`legal.${id}.lead`))}</p><p class="soft">${esc(t('legal.updated', { date }))}</p>${original}`;
  if (id !== 'licenses') return `<article class="text-page">${top}${tRaw(`legal.${id}.sections`).map((s) => `<section><h2>${esc(s.heading)}</h2>${s.body.map(block).join('')}</section>`).join('')}</article>`;
  const rows = tRaw('legal.licenses.rows').map((row) => `<tr>${row.map((cell, i) => (i ? `<td>${rich(cell)}</td>` : `<th scope="row">${rich(cell)}</th>`)).join('')}</tr>`).join('');
  return `<article class="text-page">${top}
    <table class="licence-table"><thead><tr><th scope="col">${esc(t('legal.licenses.tableName'))}</th><th scope="col">${esc(t('legal.licenses.tableUse'))}</th><th scope="col">${esc(t('legal.licenses.tableLicense'))}</th></tr></thead><tbody>${rows}</tbody></table>
    <section><h2>${esc(t('legal.licenses.changesHeading'))}</h2><p>${rich(t('legal.licenses.changes'))}</p></section>
    <section><h2>${esc(t('legal.licenses.ownHeading'))}</h2><p>${rich(t('legal.licenses.own'))}</p><p>${rich(t('legal.licenses.fullTexts'))}</p></section></article>`;
}

function writeLanguage(lang, base) {
  const write = (file, options) => {
    mkdirSync(join(base, file, '..'), { recursive: true });
    writeFileSync(join(base, file), page(lang, options));
  };
  // Replaced by the app; search engines and people without JavaScript see this version.
  const list = games.map((game) => `<li>${game.load ? `<a href="${localPath(gamePath(game.id))}">${esc(t(`games.${game.id}.name`))}</a>` : esc(t(`games.${game.id}.name`))}</li>`).join('');
  write('index.html', {
    path: '/', title: t('site.homeTitle'), description: t('site.homeDescription'), script: '/src/pages/home.js',
    content: `<div id="app"><h1>${esc(t('site.tagline'))}</h1><p>${esc(t('site.lead'))}</p><h2>${esc(t('home.games'))}</h2><ul>${list}</ul></div>`,
  });
  write('settings/index.html', {
    path: '/settings/', title: `${t('settings.title')} | Bistra`, description: t('settings.title'), script: '/src/pages/settings.js', index: false,
    content: `<h1 class="page-title">${esc(t('settings.title'))}</h1><div id="app"></div>`,
  });
  write('404.html', {
    path: '/', title: `${t('notFound.title')} | Bistra`, description: t('notFound.text'), script: '/src/pages/plain.js', index: false,
    content: `<h1 class="page-title">${esc(t('notFound.title'))}</h1><p>${esc(t('notFound.text'))}</p><p><a class="btn btn--primary" href="${localPath('/')}">${esc(t('notFound.home'))}</a></p>`,
  });
  for (const id of ['privacy', 'terms', 'licenses']) {
    write(`${id}/index.html`, {
      path: `/${id}/`, title: `${t(`legal.${id}.title`)} | Bistra`, description: t(`legal.${id}.metaDescription`), script: '/src/pages/plain.js',
      content: legalContent(id),
    });
  }
  for (const { id } of readyGames) {
    write(`games/${id}/index.html`, {
      path: gamePath(id), title: `${t(`games.${id}.title`)} | Bistra`, description: t(`games.${id}.description`), script: '/src/pages/game.js',
      body: ` data-game="${id}"`,
      content: `<div id="app" class="game"><h1>${esc(t(`games.${id}.title`))}</h1><p>${esc(t(`games.${id}.description`))}</p></div>`,
    });
  }
}

// Start clean, so a removed game or language leaves nothing behind. Generated folders only.
for (const folder of ['games', 'settings', 'privacy', 'terms', 'licenses', ...codes.filter((code) => code !== 'en')]) rmSync(join(root, folder), { recursive: true, force: true });
for (const code of codes) {
  setLanguage(code, JSON.parse(readFileSync(join(root, 'src', 'i18n', `${code}.json`), 'utf8')));
  writeLanguage(code, code === 'en' ? root : join(root, code));
}

const indexed = ['/', ...readyGames.map((game) => gamePath(game.id)), '/privacy/', '/terms/', '/licenses/'];
const urls = codes.flatMap((code) => indexed.map((path) => `  <url><loc>${SITE_URL}${localPath(path, code)}</loc></url>`));
writeFileSync(join(root, 'public', 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
writeFileSync(join(root, 'public', 'robots.txt'), `User-agent: *\nAllow: /\n${LIVE ? `\nSitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);
writeFileSync(join(root, 'public', '_headers'), headersFile());

// Full licence texts, served at /licenses.txt: our code, the fonts, and the word lists that are not under a Creative Commons licence.
const licenceFile = (file) => readFileSync(join(root, file), 'utf8').trim();
writeFileSync(join(root, 'public', 'licenses.txt'), [
  'Bistra: licences\n================\n\nThe list of everything Bistra uses, with sources and credits, is at /licenses/.',
  '----- Bistra\'s own code -----\n\n' + licenceFile('LICENSE'),
  '----- Nunito font -----\n\n' + licenceFile('node_modules/@fontsource/nunito/LICENSE'),
  '----- Atkinson Hyperlegible Next font -----\n\n' + licenceFile('node_modules/@fontsource/atkinson-hyperlegible-next/LICENSE'),
  '----- Word lists -----\n\n' + licenceFile('src/games/word-guess/words/LICENSE.md'),
  '----- SCOWL (English word list) -----\n\n' + licenceFile('src/games/word-guess/words/SCOWL-COPYRIGHT.txt'),
].join('\n\n\n') + '\n');

// Install details, one per language (the name on the home screen, start page in that language).
for (const code of codes) {
  setLanguage(code, JSON.parse(readFileSync(join(root, 'src', 'i18n', `${code}.json`), 'utf8')));
  const manifest = {
    name: 'Bistra', short_name: 'Bistra', description: t('site.lead'), lang: code,
    start_url: localPath('/', code), scope: '/', display: 'standalone',
    background_color: '#FAF7F0', theme_color: '#FAF7F0',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  writeFileSync(join(root, 'public', code === 'en' ? 'manifest.webmanifest' : `manifest-${code}.webmanifest`), JSON.stringify(manifest, null, 2) + '\n');
}
console.log(`Pages written: ${codes.length} languages × ${6 + readyGames.length} pages.`);
if (!LIVE && launchProblems().length) console.warn(`Before going live: ${launchProblems().join(' ')}`);
