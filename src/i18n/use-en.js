// Loaded first on every "en" page (scripts/build-pages.js), so a page carries only its own language.
import dictionary from './en.json';
import { setLanguage } from '../core/i18n.js';

setLanguage('en', dictionary);
