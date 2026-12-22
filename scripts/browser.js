// Starts the built site (npm run preview settings) and headless Microsoft Edge for the automated checks.
// Windows: uses the Edge that ships with Windows. Elsewhere set EDGE_PATH or CHROME_PATH.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { preview } from 'vite';

export const root = resolve(import.meta.dirname, '..');
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Runs `work({ base, openTab })`. Every tab is a separate private window: nothing saved is shared between tabs. */
export async function withBrowser(port, work) {
  const path = process.env.EDGE_PATH ?? process.env.CHROME_PATH ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  if (!existsSync(path)) throw new Error(`Browser not found at ${path}. Set EDGE_PATH or CHROME_PATH.`);
  if (!existsSync(join(root, 'dist', 'index.html'))) throw new Error('No build found. Run "npm run build" first.');
  // BISTRA_CHECK_URL checks the published site instead of the local build (the local build still lists the pages).
  const live = process.env.BISTRA_CHECK_URL?.replace(/\/$/, '');
  const server = live ? null : await preview({ root, preview: { port, strictPort: true, open: false }, logLevel: 'silent' });
  const profile = mkdtempSync(join(tmpdir(), 'bistra-check-'));
  const browser = spawn(path, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--lang=en', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
  let socket;
  try {
    const portFile = join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 80 && !existsSync(portFile); i++) await sleep(250);
    await sleep(100);
    const [debugPort, wsPath] = readFileSync(portFile, 'utf8').split('\n');
    socket = new WebSocket(`ws://127.0.0.1:${debugPort}${wsPath}`);
    await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });

    let id = 0;
    const waiting = new Map();
    const tabs = new Map();
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id) {
        const { done, fail } = waiting.get(message.id);
        waiting.delete(message.id);
        if (message.error) fail(new Error(message.error.message));
        else done(message.result);
      } else tabs.get(message.sessionId)?.push(message);
    };
    const command = (method, params = {}, sessionId) => new Promise((done, fail) => {
      const caller = new Error().stack; // so a failure says which line of the check asked
      waiting.set(++id, { done, fail: (error) => { error.stack = `${error.stack}\n${caller}`; fail(error); } });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

    async function openTab() {
      const { browserContextId } = await command('Target.createBrowserContext');
      const { targetId } = await command('Target.createTarget', { url: 'about:blank', browserContextId });
      const { sessionId } = await command('Target.attachToTarget', { targetId, flatten: true });
      const events = [];
      tabs.set(sessionId, events);
      const send = (method, params) => command(method, params, sessionId);
      for (const domain of ['Page', 'Network', 'Runtime', 'Log']) await send(`${domain}.enable`);
      await send('Page.addScriptToEvaluateOnNewDocument', { source: "document.addEventListener('securitypolicyviolation', (e) => console.error('Blocked by security policy: ' + e.violatedDirective + ' ' + e.blockedURI));" });
      /** Runs code in the page and returns its value; page errors become errors here. */
      const run = async (expression) => {
        const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
        return result.value;
      };
      const until = async (condition, what = condition) => {
        for (let i = 0; i < 400; i++) {
          if (await run(`(async () => Boolean(await (${condition})))()`).catch(() => false)) return; // conditions may be promises
          await sleep(25);
        }
        throw new Error(`Waited 10 s for: ${what}`);
      };
      return { send, run, until, events, close: () => command('Target.disposeBrowserContext', { browserContextId }) };
    }
    return await work({ base: live ?? `http://localhost:${port}`, openTab });
  } finally {
    // Ask the browser to close: killing the launcher alone can leave Edge running on Windows.
    try {
      const closed = new Promise((done) => (socket.onclose = done));
      socket.send(JSON.stringify({ id: 0, method: 'Browser.close' }));
      await Promise.race([closed, sleep(5000)]);
    } catch { /* never started */ }
    browser.kill();
    await server?.close();
    await sleep(300);
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); // our own temporary folder
    } catch {
      console.warn(`Could not remove the temporary folder ${profile} (still in use).`);
    }
  }
}

/** Problems a tab reported since the last call: errors, blocked or failed requests, requests to other sites. */
export function problemsIn(events, base) {
  const problems = [];
  for (const { method, params: p } of events.splice(0)) {
    if (method === 'Network.requestWillBeSent') {
      const url = new URL(p.request.url);
      if (!['data:', 'blob:', 'about:'].includes(url.protocol) && url.origin !== base) problems.push(`request to another website: ${url.origin}`);
    }
    if (method === 'Network.responseReceived' && p.response.status >= 400) problems.push(`HTTP ${p.response.status} for ${p.response.url}`);
    if (method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) problems.push(`console: ${p.args.map((a) => a.value ?? a.description).join(' ')}`);
    if (method === 'Runtime.exceptionThrown') problems.push(`error: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`);
    if (method === 'Log.entryAdded' && p.entry.level === 'error') problems.push(p.entry.url ? `${p.entry.text} (${p.entry.url})` : p.entry.text);
  }
  return problems;
}
