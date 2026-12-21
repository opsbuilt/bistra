// The site's languages. `forms` = order of the plural forms in texts like "{n} {n|par|para|pari|parov}".
// `reviewed`: a native speaker has checked the texts. Needed before that language goes live (DECISIONS.md #6).
export const languages = [
  { code: 'en', name: 'English', reviewed: true, forms: ['one', 'other'] },
  { code: 'sl', name: 'Slovenščina', reviewed: false, forms: ['one', 'two', 'few', 'other'] },
  { code: 'pl', name: 'Polski', reviewed: false, forms: ['one', 'few', 'many'] },
  { code: 'ro', name: 'Română', reviewed: false, forms: ['one', 'few', 'other'] },
];
