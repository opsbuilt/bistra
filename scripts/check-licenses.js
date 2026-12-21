// License guard: `npm run licenses`. Fails if a library that ships with the site (dependencies and
// everything they pull in) has a license outside the approved list. Dev-only tools are listed for info.
// Approved: permissive licenses (CLAUDE.md). Exceptions need the owner's approval and go in EXCEPTIONS.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWED = ['MIT', 'MIT-0', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD', 'OFL-1.1', 'Zlib', 'CC0-1.0', 'Unlicense', 'BlueOak-1.0.0', 'Python-2.0'];
const EXCEPTIONS = {};

function list(omitDev) {
  const args = ['ls', '--all', '--parseable', ...(omitDev ? ['--omit=dev'] : [])];
  let out = '';
  try {
    // Under `npm run`, npm_execpath points at npm itself: run it with this Node, no shell needed.
    out = process.env.npm_execpath
      ? execFileSync(process.execPath, [process.env.npm_execpath, ...args], { encoding: 'utf8' })
      : execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', args, { encoding: 'utf8', shell: process.platform === 'win32' });
  } catch (error) {
    out = error.stdout ?? ''; // npm ls exits non-zero for missing optional packages; the list is still printed
  }
  return [...new Set(out.split(/\r?\n/).filter(Boolean).slice(1))];
}

function licenseOf(dir) {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  let license = pkg.license ?? pkg.licenses ?? 'UNKNOWN';
  if (typeof license === 'object') license = Array.isArray(license) ? license.map((l) => l.type ?? l).join(' OR ') : license.type;
  return { name: pkg.name, version: pkg.version, license: String(license) };
}

// "(MIT OR Apache-2.0)" passes if any choice is allowed; "MIT AND OFL-1.1" needs all.
function ok(expression) {
  const clean = expression.replace(/[()]/g, ' ').trim();
  if (/ OR /i.test(clean)) return clean.split(/ OR /i).some((part) => ok(part));
  return clean.split(/ AND /i).every((part) => ALLOWED.includes(part.trim()));
}

const shipped = list(true).map(licenseOf);
const shippedNames = new Set(shipped.map((p) => p.name));
const devOnly = list(false).map(licenseOf).filter((p) => !shippedNames.has(p.name));

const bad = [];
for (const p of shipped) {
  if (EXCEPTIONS[p.name]) {
    if (!p.license.includes(EXCEPTIONS[p.name])) bad.push(`${p.name}@${p.version}: license changed to ${p.license}, re-approve`);
  } else if (!ok(p.license)) bad.push(`${p.name}@${p.version}: ${p.license}`);
}

const count = (items) => Object.entries(items.reduce((m, p) => ((m[p.license] = (m[p.license] ?? 0) + 1), m), {})).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`Shipped libraries: ${shipped.length} (${count(shipped)})`);
const devFlag = devOnly.filter((p) => !ok(p.license));
console.log(`Dev-only tools: ${devOnly.length}, not shipped${devFlag.length ? `; outside the list (fine, never shipped): ${devFlag.map((p) => `${p.name} ${p.license}`).join(', ')}` : ''}`);
if (bad.length) {
  console.error(`Not approved:\n  ${bad.join('\n  ')}`);
  process.exit(1);
}
console.log('Licenses: OK');
