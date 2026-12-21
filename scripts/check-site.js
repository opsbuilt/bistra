// Privacy and safety check of the built site: every page, with the real security headers.
// Fails on any request to another website, blocked or failed requests, page errors or missing headers.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { HEADERS } from '../config/security-headers.js';
import { withBrowser, problemsIn, sleep, root } from './browser.js';

const pages = readdirSync(join(root, 'dist'), { recursive: true })
  .map((file) => `/${file.replaceAll('\\', '/')}`)
  .filter((file) => /\/(index|404)\.html$/.test(file))
  .map((file) => file.replace(/index\.html$/, ''));
const problems = [];

await withBrowser(4179, async ({ base, openTab }) => {
  for (const path of pages) {
    const { headers } = await fetch(base + path);
    for (const [name, value] of Object.entries(HEADERS)) if (headers.get(name) !== value) problems.push(`${path}: header ${name} missing or different`);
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
console.log(`Checked ${pages.length} pages. ${problems.length ? `Problems:\n  ${problems.join('\n  ')}` : 'No problems, no requests to other websites.'}`);
process.exit(problems.length ? 1 : 0);
