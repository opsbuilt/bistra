// Builds the Word guess lists from the approved sources (docs/WORD-LISTS.md, DECISIONS #13).
//   node scripts/build-words.js <folder with the downloaded sources>
// Writes src/games/word-guess/words/: <lang>-<length>.txt (every accepted guess) and <lang>.json (hidden answers per level).
// Answers: common base forms only, no names, abbreviations, foreign letters or blocked words. Takes a few minutes (Sloleks is 13 GB).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

import { ALPHABETS, LENGTH } from '../src/games/word-guess/logic.js';

const LENGTHS = [4, 5, 6];
// Level: the slice of the frequency ranking its answers come from. Word length: LENGTH in the game's rules.
const RANKS = { easy: [0, 400], medium: [0, 500], hard: [500, 1200], expert: [0, 600] };
const PLAN = Object.fromEntries(Object.entries(RANKS).map(([level, range]) => [level, [LENGTH[level], ...range]]));
const OUT = new URL('../src/games/word-guess/words/', import.meta.url);

/** Sloleks: one worker per few files. Returns lemmas (common words only, with corpus frequency) and every form. */
function sloleksFile(path) {
  const text = readFileSync(path, 'utf8');
  const lemmas = [];
  const forms = new Set();
  for (const entry of text.split('</entry>')) {
    const lemma = entry.match(/<lemma>([^<]+)<\/lemma>/)?.[1];
    if (!lemma) continue;
    const category = entry.match(/<category>([^<]+)<\/category>/)?.[1];
    const proper = /<grammarFeature name="type">proper<\/grammarFeature>/.test(entry.slice(0, 1500));
    const frequency = Number(entry.match(/<measure type="frequency" source="Gigafida 2.0">(\d+)<\/measure>/)?.[1] ?? 0);
    if (!proper && ['noun', 'verb', 'adjective', 'adverb'].includes(category)) lemmas.push([lemma, frequency, category]);
    if (proper) continue;
    for (const list of entry.matchAll(/<orthographyList>([\s\S]*?)<\/orthographyList>/g)) for (const [, form] of list[1].matchAll(/<form>([^<]+)<\/form>/g)) forms.add(form);
  }
  return { lemmas, forms: [...forms] };
}

if (!isMainThread) {
  const results = workerData.files.map(sloleksFile);
  parentPort.postMessage({ lemmas: results.flatMap((r) => r.lemmas), forms: results.flatMap((r) => r.forms) });
} else {
  const source = process.argv[2];
  if (!source) throw new Error('Give the folder with the downloaded sources.');
  const blocked = JSON.parse(readFileSync(new URL('words/blocked.json', import.meta.url), 'utf8'));
  const skip = JSON.parse(readFileSync(new URL('words/skip.json', import.meta.url), 'utf8'));
  const fixRo = (word) => word.replaceAll('ş', 'ș').replaceAll('ţ', 'ț').replaceAll('Ş', 'Ș').replaceAll('Ţ', 'Ț'); // cedilla to comma below
  const lines = (path) => readFileSync(path, 'utf8').split(/\r?\n/).filter(Boolean);
  const frequency = (lang) => lines(join(source, 'freq', `${lang}_50k.txt`)).map((line) => line.split(' ')[0].normalize('NFC'));
  const fits = (lang) => { const letters = new RegExp(`^[${ALPHABETS[lang]}]+$`, 'u'); return (word) => letters.test(word) && LENGTHS.includes([...word].length); };

  /** Hunspell dictionary → { stems (base forms as written), forms (all forms) }. Only single-letter flags, one prefix + one suffix. */
  function hunspell(dic, aff) {
    const rules = {};
    for (const line of lines(aff)) {
      const [kind, flag, ...rest] = line.trim().split(/\s+/);
      if (!['PFX', 'SFX'].includes(kind) || rest.length < 3) continue;
      const [strip, add, condition = '.'] = rest;
      (rules[flag] ??= { kind, list: [] }).list.push({ strip: strip === '0' ? '' : strip, add: add === '0' ? '' : add.split('/')[0], test: new RegExp(kind === 'SFX' ? `${condition}$` : `^${condition}`, 'u') });
    }
    const stems = new Set();
    const flagged = new Set(); // entries that inflect: in rospell, nouns, adjectives and verbs, not small fixed words
    const forms = new Set();
    for (const line of lines(dic).slice(1)) {
      const [stem, flags = ''] = line.split(/\s/)[0].split('/');
      stems.add(stem);
      if (flags) flagged.add(stem);
      forms.add(stem);
      const suffixes = [stem];
      for (const flag of flags) {
        const rule = rules[flag];
        if (!rule) continue;
        for (const { strip, add, test } of rule.list) {
          if (!test.test(stem)) continue;
          if (rule.kind === 'SFX' && stem.endsWith(strip)) { const form = stem.slice(0, stem.length - strip.length) + add; forms.add(form); suffixes.push(form); }
        }
      }
      for (const flag of flags) {
        const rule = rules[flag];
        if (rule?.kind !== 'PFX') continue;
        for (const { strip, add, test } of rule.list) for (const base of suffixes) if (test.test(base) && base.startsWith(strip)) forms.add(add + base.slice(strip.length));
      }
    }
    return { stems, flagged, forms };
  }

  /** Answers: in frequency order, base forms that pass every filter. */
  function answers(lang, ranked, isBase) {
    const ok = fits(lang);
    const stop = blocked[lang];
    const byLength = Object.fromEntries(LENGTHS.map((n) => [n, []]));
    const seen = new Set();
    for (const word of ranked) {
      if (seen.has(word) || !ok(word) || !isBase(word) || skip[lang].includes(word) || stop.some((bad) => word.startsWith(bad))) continue;
      seen.add(word);
      byLength[[...word].length].push(word);
    }
    return Object.fromEntries(Object.entries(PLAN).map(([level, [length, from, to]]) => [level, byLength[length].slice(from, to)]));
  }

  function save(lang, guesses, picked) {
    const ok = fits(lang);
    const all = new Set([...guesses].map((w) => w.normalize('NFC')).filter(ok));
    for (const list of Object.values(picked)) list.forEach((w) => all.add(w)); // every answer is an accepted guess
    for (const n of LENGTHS) writeFileSync(new URL(`${lang}-${n}.txt`, OUT), `${[...all].filter((w) => [...w].length === n).sort().join('\n')}\n`);
    writeFileSync(new URL(`${lang}.json`, OUT), `${JSON.stringify(picked, null, 0).replaceAll('],', '],\n')}\n`);
    console.log(lang, Object.entries(picked).map(([level, list]) => `${level} ${list.length}`).join(', '), `· guesses ${all.size}`);
  }

  // English: SCOWL (en_US large) for guesses and base forms, FrequencyWords for how common.
  const en = hunspell(join(source, 'en', 'en_US-large.dic'), join(source, 'en', 'en_US-large.aff'));
  const names = new Set([...en.stems].filter((w) => /^[A-Z][a-z]+$/.test(w)).map((w) => w.toLowerCase()));
  save('en', en.forms, answers('en', frequency('en'), (w) => en.stems.has(w) && !names.has(w))); // no word that is also a name: nancy, randy

  // Polish: the sjp.pl word-game list. It has no base forms, so answers are frequent words that are in it.
  // With sjp.pl's forms file (odm.txt: base form first on each line) only base forms become answers.
  const pl = new Set(lines(join(source, 'pl', 'slowa.txt')).map((w) => w.normalize('NFC')));
  const odm = join(source, 'pl', 'odm.txt');
  let plBase = pl;
  if (existsSync(odm)) {
    const entries = lines(odm).map((line) => line.split(',').map((w) => w.trim().normalize('NFC')));
    const formOfOther = new Set(entries.flatMap(([base, ...forms]) => forms.filter((form) => form !== base))); // chwilę is listed alone, but is also a form of chwila
    plBase = new Set(entries.map(([base]) => base).filter((base) => !formOfOther.has(base)));
  }
  if (plBase === pl) console.log('pl: no odm.txt, so answers may be inflected forms');
  const english = /sh|ck|ee|oo|th|ay/; // letter pairs of loanwords such as shake or okay, not of Polish words
  save('pl', pl, answers('pl', frequency('pl'), (w) => pl.has(w) && plBase.has(w) && !english.test(w)));

  // Romanian: FrequencyWords, kept only if rospell knows the word. Nothing from rospell is shipped.
  const ro = hunspell(join(source, 'ro', 'ro_RO.dic'), join(source, 'ro', 'ro_RO.aff'));
  const roForms = new Set([...ro.forms].map(fixRo));
  const roStems = new Set([...ro.stems].map(fixRo));
  const roFlagged = new Set([...ro.flagged].map(fixRo));
  const roRanked = frequency('ro').map(fixRo).filter((w) => roForms.has(w));
  // rospell lists many inflected forms as entries of their own; leave out a word that is another word plus an ending.
  const roEnding = (w) => ['ul', 'ule', 'ului', 'le', 'lor', 'l', 'ii', 'ilor', 'urile', 'urilor', 'uri', 't'].some((end) => w.endsWith(end) && roStems.has(w.slice(0, -end.length)))
    || (w.endsWith('a') && roStems.has(`${w.slice(0, -1)}ă`)) || (w.endsWith('ei') && roStems.has(`${w.slice(0, -2)}ă`));
  save('ro', roRanked, answers('ro', roRanked, (w) => roFlagged.has(w) && !roEnding(w)));

  // Slovene: Sloleks 3.1 for forms, base forms and corpus frequency (Gigafida), common words only.
  const dir = join(source, 'sl', 'Sloleks.3.1');
  const files = readdirSync(dir).filter((f) => f.endsWith('.xml')).map((f) => join(dir, f));
  const workers = Math.max(2, availableParallelism() - 2);
  const parts = await Promise.all(Array.from({ length: workers }, (_, i) => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { files: files.filter((_, n) => n % workers === i) }, resourceLimits: { maxOldGenerationSizeMb: 4096 } });
    worker.on('message', done);
    worker.on('error', fail);
  })));
  const lemmas = parts.flatMap((p) => p.lemmas).sort((a, b) => b[1] - a[1]);
  const slForms = new Set(parts.flatMap((p) => p.forms));
  const slBase = new Set(lemmas.map(([lemma]) => lemma));
  save('sl', slForms, answers('sl', lemmas.map(([lemma]) => lemma), (w) => slBase.has(w)));
}
