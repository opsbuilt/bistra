// The check fixes the page's random number, so the hidden word is known. Plays an unknown word, a wrong word, then the answer.
import { readFileSync } from 'node:fs';
import { LENGTH } from '../../src/games/word-guess/logic.js';
import { dailyRandom } from '../../src/core/daily.js';

export const fixedRandom = 0.5;

export async function play({ tab, level, age, lang, middle, note, daily }) {
  const answers = JSON.parse(readFileSync(new URL(`../../src/games/word-guess/words/${lang}.json`, import.meta.url), 'utf8'))[level];
  const answer = answers[Math.floor((daily ? dailyRandom('word-guess', age, daily)() : fixedRandom) * answers.length)]; // the daily is seeded by date
  const wrong = answers.find((word) => word !== answer);
  const enter = (word) => tab.run(`(() => {
    const keys = [...document.querySelectorAll('.wg-key')];
    const find = (text) => keys.find((k) => k.textContent === text);
    for (const letter of ${JSON.stringify([...word])}) find(letter.toLocaleUpperCase('${lang}')).click();
    document.querySelector('.wg-key--check').click();
  })()`);
  await enter('z'.repeat(LENGTH[level])); // not a word in any of the four languages
  if (await tab.run("document.querySelectorAll('.wg-row:not(.is-empty):not(.is-current)').length") !== 0) note('word guess', ['an unknown word used up a try']);
  await tab.run(`(() => { for (let i = 0; i < 8; i++) [...document.querySelectorAll('.wg-key')].find((k) => k.textContent === '⌫').click(); })()`);
  await enter(wrong);
  await middle();
  await enter(answer);
}
