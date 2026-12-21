import { defineConfig } from 'vite';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { HEADERS } from './config/security-headers.js';
import { languages } from './src/i18n/languages.js';

// Every generated page (scripts/build-pages.js) is its own entry point.
const files = ['index.html', '404.html', 'settings/index.html', ...(existsSync('games') ? readdirSync('games').map((id) => `games/${id}/index.html`) : [])];
const input = languages
  .flatMap(({ code }) => files.map((file) => resolve(import.meta.dirname, code === 'en' ? '' : code, file)))
  .filter((file) => existsSync(file));

export default defineConfig({
  appType: 'mpa', // unknown addresses are real 404s, as on Cloudflare
  build: { target: 'es2022', assetsInlineLimit: 0, rollupOptions: { input } },
  server: { port: 5174, strictPort: true },
  preview: { port: 4174, strictPort: true, headers: HEADERS },
});
