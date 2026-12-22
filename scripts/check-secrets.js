// Scans every version of every file in the git history (and files not yet committed) for secrets and personal
// details: keys, tokens, passwords, private keys, .env files and email addresses. Part of `npm run check`.
// GitHub's own secret scanning is switched on when the repository becomes public (Phase 7).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { root } from './browser.js';

const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 1 << 30 });
const RULES = [
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['AWS key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Google key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['Slack token', /\bxox[abposr]-[A-Za-z0-9-]{10,}/],
  ['Stripe key', /\b[sr]k_live_[0-9A-Za-z]{16,}/],
  ['Anthropic or OpenAI key', /\bsk-(?:ant-)?[A-Za-z0-9_-]{32,}/],
  ['JSON web token', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['password or secret in code', /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\b\s*[:=]\s*['"][^'"\s]{8,}['"]/i],
  ['email address', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/],
];
// Addresses that are meant to be there.
const ALLOWED_EMAILS = new Set(['noreply@anthropic.com', 'opsbuilt26@gmail.com']); // the second is the public contact on the legal pages
// Licence texts of other people's work name their authors, with their addresses.
const LICENSE_FILES = /(^|\/)([^/]*(LICENSE|COPYRIGHT|COPYING|NOTICE)[^/]*|THIRD_PARTY_LICENSES\.md)$/i;
const SECRET_FILES = /(^|\/)(\.env(\.|$)|.*\.(pem|key|p12|pfx)$|id_rsa|id_ed25519|credentials\.json$|\.npmrc$|\.dev\.vars$)/;

const problems = [];
const check = (where, path, text) => {
  if (SECRET_FILES.test(path)) problems.push(`${where} ${path}: a file that usually holds secrets`);
  if (text.includes('\0')) return; // binary
  for (const [name, rule] of RULES) {
    for (const match of text.matchAll(new RegExp(rule.source, rule.flags.includes('g') ? rule.flags : rule.flags + 'g'))) {
      if (name === 'email address' && (ALLOWED_EMAILS.has(match[0].toLowerCase()) || /@(example\.(com|org)|users\.noreply\.github\.com)$/i.test(match[0]) || LICENSE_FILES.test(path))) continue;
      problems.push(`${where} ${path}: ${name} (${match[0].slice(0, 12)}…)`);
    }
  }
};

// Every file version ever committed, once each.
const objects = git('rev-list', '--all', '--objects').toString().split('\n').filter(Boolean).map((line) => line.split(' '));
const blobs = new Map();
const listing = execFileSync('git', ['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], { cwd: root, input: objects.map(([id]) => id).join('\n'), maxBuffer: 1 << 30 }).toString().split('\n');
listing.forEach((line, i) => {
  const [id, type, size] = line.split(' ');
  if (type === 'blob' && Number(size) < 5_000_000 && objects[i]?.[1]) blobs.set(id, objects[i][1]);
});
// Read them all through one git process: "<id> blob <size>\n<content>\n" each.
const batch = execFileSync('git', ['cat-file', '--batch'], { cwd: root, input: [...blobs.keys()].join('\n'), maxBuffer: 1 << 30 });
for (let at = 0; at < batch.length;) {
  const end = batch.indexOf(10, at);
  const [id, , size] = batch.subarray(at, end).toString().split(' ');
  const content = batch.subarray(end + 1, end + 1 + Number(size));
  check('history', blobs.get(id), content.toString('utf8'));
  at = end + 1 + Number(size) + 1;
}

// Files changed or new since the last commit.
for (const path of git('ls-files', '--others', '--modified', '--exclude-standard').toString().split('\n').filter(Boolean)) {
  try { check('not committed', path, readFileSync(`${root}/${path}`, 'utf8')); } catch { /* deleted */ }
}
// Commit authors and messages.
check('commits', 'log', git('log', '--all', '--format=%an %ae %cn %ce %B').toString());

const unique = [...new Set(problems)];
console.log(`Scanned ${blobs.size} file versions and every commit. ${unique.length ? `Problems:\n  ${unique.join('\n  ')}` : 'No secrets or personal details found.'}`);
process.exit(unique.length ? 1 : 0);
