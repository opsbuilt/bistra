// Loaded first on every "ro" page (scripts/build-pages.js), so a page carries only its own language.
import dictionary from './ro.json';
import { setLanguage } from '../core/i18n.js';

setLanguage('ro', dictionary);
