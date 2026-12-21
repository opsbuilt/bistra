// Loaded first on every "pl" page (scripts/build-pages.js), so a page carries only its own language.
import dictionary from './pl.json';
import { setLanguage } from '../core/i18n.js';

setLanguage('pl', dictionary);
