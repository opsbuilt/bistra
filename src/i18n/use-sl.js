// Loaded first on every "sl" page (scripts/build-pages.js), so a page carries only its own language.
import dictionary from './sl.json';
import { setLanguage } from '../core/i18n.js';

setLanguage('sl', dictionary);
