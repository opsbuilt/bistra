// Privacy and safety check of the built site: every page, with the real security headers.
// Fails on any request to another website, blocked or failed requests, page errors or missing headers.
// Published site: `node scripts/check-site.js --url https://bistra.opsbuilt.workers.dev` (run after building the same version).
import { readdirSync, readFileSync } from 'node:fs';
import { SITE_URL, LIVE } from '../config/site.js';
import { languages } from '../src/i18n/languages.js';
import { join } from 'node:path';
import { HEADERS } from '../config/security-headers.js';
import { withBrowser, problemsIn, sleep, root } from './browser.js';

const pages = readdirSync(join(root, 'dist'), { recursive: true })
  .map((file) => `/${file.replaceAll('\\', '/')}`)
  .filter((file) => /\/(index|404)\.html$/.test(file))
  .map((file) => file.replace(/index\.html$/, ''));
const problems = [];
const urlAt = process.argv.indexOf('--url');
if (urlAt > 0) process.env.BISTRA_CHECK_URL = process.argv[urlAt + 1];

await withBrowser(4179, async ({ base, openTab }) => {
  for (const path of pages) {
    const { headers } = await fetch(base + path);
    for (const [name, value] of Object.entries(HEADERS)) if (headers.get(name) !== value) problems.push(`${path}: header ${name} missing or different`);
  }
  // Only the built site is served: source, settings and repository files are not.
  for (const path of ['/package.json', '/CLAUDE.md', '/wrangler.jsonc', '/src/core/store.js', '/.git/config', '/scripts/build-pages.js', '/no-such-page/']) {
    const response = await fetch(base + path);
    if (response.status !== 404) problems.push(`${path}: status ${response.status}, expected 404`);
  }
  const queue = [...pages];
  await Promise.all(Array.from({ length: 4 }, async () => {
    const tab = await openTab();
    for (let path = queue.shift(); path; path = queue.shift()) {
      await tab.send('Page.navigate', { url: base + path });
      await sleep(2000);
      problems.push(...problemsIn(tab.events, base).map((text) => `${path}: ${text}`));
    }
  }));
});
if (pages.length < 16) problems.push(`Only ${pages.length} pages found.`);

// Search engines and link previews: every page has a title and description, unique within its language (public
// pages: of a length search results show); public pages name all their language versions and have a share preview; the sitemap lists exactly
// the public pages; while not live, every page says noindex.
const html = (path) => readFileSync(join(root, 'dist', path.endsWith('/') ? `${path}index.html` : path), 'utf8');
const tag = (text, pattern) => text.match(pattern)?.[1]?.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const sitemap = [...readFileSync(join(root, 'dist', 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const seen = new Map();
const publicPages = [];
for (const path of pages) {
  const text = html(path);
  const title = tag(text, /<title>([^<]*)<\/title>/);
  const description = tag(text, /<meta name="description" content="([^"]*)"/);
  const lang = tag(text, /<html lang="([a-z]+)"/);
  if (!title || title.length > 70) problems.push(`${path}: title missing or over 70 characters (${title?.length})`);
  const isPublic = text.includes('property="og:title"');
  if (!description || (isPublic && (description.length < 40 || description.length > 170))) problems.push(`${path}: description missing or not 40–170 characters (${description?.length})`);
  for (const [kind, value] of [['title', title], ['description', description]]) {
    const key = `${lang} ${kind} ${value}`;
    if (seen.has(key) && !path.endsWith('404.html')) problems.push(`${path}: same ${kind} as ${seen.get(key)}`);
    seen.set(key, path);
  }
  const noindex = text.includes('<meta name="robots" content="noindex" />');
  if (!LIVE && !noindex) problems.push(`${path}: no noindex while the site is not live`);
  if (!isPublic) continue;
  publicPages.push(`${SITE_URL}${path}`);
  const alternates = [...text.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => m[1]).sort();
  const wanted = [...languages.map(({ code }) => code), 'x-default'].sort();
  if (alternates.join() !== wanted.join()) problems.push(`${path}: language versions ${alternates.join(' ')}`);
  if (tag(text, /property="og:url" content="([^"]*)"/) !== `${SITE_URL}${path}`) problems.push(`${path}: share address is not the page address`);
  if (!text.includes(`content="${SITE_URL}/og-image.png"`)) problems.push(`${path}: no share image`);
}
const missing = publicPages.filter((url) => !sitemap.includes(url));
const extra = sitemap.filter((url) => !publicPages.includes(url));
if (missing.length || extra.length) problems.push(`sitemap: missing ${missing.join(' ') || 'none'}; not public ${extra.join(' ') || 'none'}`);
const robots = readFileSync(join(root, 'dist', 'robots.txt'), 'utf8');
if (LIVE !== robots.includes('Sitemap:')) problems.push('robots.txt: sitemap line does not match the live setting');
console.log(`Checked ${pages.length} pages. ${problems.length ? `Problems:\n  ${problems.join('\n  ')}` : 'No problems, no requests to other websites.'}`);
process.exit(problems.length ? 1 : 0);
