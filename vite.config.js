import { defineConfig } from 'vite';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { HEADERS } from './config/security-headers.js';
import { languages } from './src/i18n/languages.js';

// Every generated page (scripts/build-pages.js) is its own entry point.
const files = ['index.html', '404.html', 'settings/index.html', 'privacy/index.html', 'terms/index.html', 'licenses/index.html', ...(existsSync('games') ? readdirSync('games').map((id) => `games/${id}/index.html`) : [])];
const input = languages
  .flatMap(({ code }) => files.map((file) => resolve(import.meta.dirname, code === 'en' ? '' : code, file)))
  .filter((file) => existsSync(file));

// Writes dist/sw.js with the files to save for offline use. Each other language is kept apart, so nobody
// downloads a language they do not use. Word lists are saved when Word guess is first opened in that language.
function serviceWorker() {
  return {
    name: 'bistra-service-worker',
    apply: 'build',
    writeBundle(options, bundle) {
      const built = Object.values(bundle).map((item) => '/' + item.fileName.replace(/index\.html$/, ''));
      const fixed = ['/favicon.svg', '/init.js', '/icons/icon-192.png', '/icons/apple-touch-icon.png', ...languages.map(({ code }) => (code === 'en' ? '/manifest.webmanifest' : `/manifest-${code}.webmanifest`))];
      const all = [...new Set([...built, ...fixed])]
        .filter((file) => !/\.(map|woff)$/.test(file)) // browsers with service workers use woff2
        .sort();
      const isWords = (file) => /^\/assets\/[a-z]{2}-\d-[\w-]{8}\.js$/.test(file);
      const words = Object.fromEntries(languages.map(({ code }) => [code, all.filter((file) => isWords(file) && file.startsWith(`/assets/${code}-`))]));
      const codes = languages.map(({ code }) => code).filter((code) => code !== 'en');
      const languageOf = (file) => codes.find((code) => file.startsWith(`/${code}/`) || file === `/manifest-${code}.webmanifest` || new RegExp(`^/assets/(use-)?${code}-[\\w-]{8}\\.js$`).test(file));
      const extra = Object.fromEntries(codes.map((code) => [code, all.filter((file) => languageOf(file) === code && !isWords(file))]));
      // The version follows the content, so a changed text also refreshes saved pages.
      const hash = createHash('sha256');
      for (const file of all) hash.update(file).update(readFileSync(resolve(options.dir, '.' + file.replace(/\/$/, '/index.html'))));
      const source = readFileSync(resolve(import.meta.dirname, 'src/sw-template.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__PRECACHE__', JSON.stringify(all.filter((file) => !languageOf(file) && !isWords(file)), null, 2))
        .replace('__WORDS__', JSON.stringify(words, null, 2))
        .replace('__LANGUAGES__', JSON.stringify(extra, null, 2));
      writeFileSync(resolve(options.dir, 'sw.js'), source);
    },
  };
}

export default defineConfig({
  plugins: [serviceWorker()],
  appType: 'mpa', // unknown addresses are real 404s, as on Cloudflare
  build: { target: 'es2022', assetsInlineLimit: 0, rollupOptions: { input } },
  server: { port: 5174, strictPort: true },
  preview: { port: 4174, strictPort: true, headers: HEADERS },
});
