// Translation lookup. All user-facing text lives in src/i18n/<lang>.json.
// Each page loads only its own language: see src/i18n/use-<lang>.js.
import { languages } from '../i18n/languages.js';

export { languages };

let current = 'en';
let dictionary = {};
let plural = new Intl.PluralRules(current);

export function setLanguage(code, texts) {
  current = code;
  dictionary = texts;
  plural = new Intl.PluralRules(code);
}

export const getLocale = () => current;

/** Address of a page in a language: '/games/x/' → '/sl/games/x/'. English has no prefix. */
export function localPath(path, code = current) {
  return code === 'en' ? path : `/${code}${path}`;
}

/** Raw value for a key (text, array or object), or undefined. */
export function tRaw(key) {
  return key.split('.').reduce((node, part) => node?.[part], dictionary);
}

function pickPlural(value, options) {
  const { forms } = languages.find((lang) => lang.code === current);
  return options[forms.indexOf(plural.select(Number(value)))] ?? options.at(-1);
}

/** Replaces {name} with vars.name and {n|form|form...} with the plural form that fits vars.n. */
export function fill(text, vars = {}) {
  return text.replace(/\{(\w+)(?:\|([^}]*))?\}/g, (match, name, options) => {
    if (!(name in vars)) return match;
    return options === undefined ? String(vars[name]) : pickPlural(vars[name], options.split('|'));
  });
}

/** The text for a key; the key itself if missing (tests/translations.test.js prevents that). */
export function t(key, vars) {
  const value = tRaw(key);
  return typeof value === 'string' ? fill(value, vars) : key;
}
