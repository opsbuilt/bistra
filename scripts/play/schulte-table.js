// Taps what the page asks for; one deliberate mistake first, which must not count as progress.
export async function play({ tab, middle }) {
  const tap = (count) => tab.run(`(() => {
    const cells = () => [...document.querySelectorAll('.schulte button')];
    for (let i = 0; i < ${count} && !document.querySelector('dialog'); i++) {
      const target = document.querySelector('.find__target');
      const wanted = target.querySelector('svg')?.innerHTML ?? target.textContent;
      const cell = cells().find((item) => !item.classList.contains('is-found') && (item.querySelector('svg')?.innerHTML ?? item.textContent) === wanted);
      if (!cell) return;
      cell.click();
    }
  })()`);
  await tab.run("(() => { const wanted = document.querySelector('.find__target').textContent; [...document.querySelectorAll('.schulte button')].find((cell) => cell.textContent !== wanted || !wanted)?.click(); })()");
  await tap(4);
  await middle();
  await tap(50);
}
