// The pause after each answer is shortened for the check; the screens are the same.
export const quickPauses = true;

// Answers from the question on screen: two wrong on purpose, the rest right, so every round is a win.
export async function play({ tab, middle }) {
  const answer = (count, wrong = 0) => tab.run(`(async () => {
    const wait = (test) => new Promise((done) => { const t = setInterval(() => test() && (clearInterval(t), done()), 20); });
    for (let i = 0; i < ${count}; i++) {
      await wait(() => !document.querySelector('.maths__feedback').textContent || document.querySelector('dialog[open]'));
      if (document.querySelector('dialog[open]')) return;
      const label = document.querySelector('.maths__question').getAttribute('aria-label');
      const young = document.querySelector('.maths__choices');
      let value;
      if (young) {
        const n = label.match(/\\d+/g).map(Number);
        value = /[+]|together|skupaj|razem|total|împreună/i.test(document.querySelector('.maths__ask').textContent) ? n[0] + n[1] : document.querySelector('.is-gone') ? n[0] - n[1] : n[0];
      } else {
        const [a, op, b] = label.replace(' = ?', '').match(/(\\d+)\\s*(%|\\S)\\D*?(\\d+)/).slice(1);
        value = { '+': +a + +b, '−': a - b, '×': a * b, '÷': a / b, ':': a / b, '·': a * b, '%': (a * b) / 100 }[op];
      }
      if (i < ${wrong}) value += 1;
      if (young) [...young.children].find((b) => b.textContent === String(value))?.click() ?? young.children[0].click();
      else {
        for (const digit of String(value)) [...document.querySelectorAll('.maths__keys button')].find((b) => b.textContent === digit).click();
        document.querySelector('.maths__keys .is-ok').click();
      }
      await wait(() => document.querySelector('.maths__feedback').textContent);
    }
  })()`);
  await answer(5, 2);
  await middle();
  await answer(10);
}
