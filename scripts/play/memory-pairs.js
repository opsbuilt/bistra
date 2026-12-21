// Plays with a perfect memory, reading the cards only through their screen reader names.
export async function play({ tab, middle }) {
  const turn = (leave) => tab.run(`(async () => {
    const cards = [...document.querySelectorAll('.memory .memory-card')];
    const name = (card) => card.getAttribute('aria-label').split(', ').slice(1).join(', ');
    const seen = window.seen_ ??= new Map();
    let first = null;
    const left = () => cards.filter((card) => !card.classList.contains('is-found'));
    for (let i = 0; i < 200 && left().length > ${leave}; i++) {
      const partner = first && left().find((card) => card !== first && seen.get(card) === seen.get(first));
      const card = partner ?? left().find((item) => item !== first && !seen.has(item)) ?? left().find((item) => item !== first);
      card.click();
      if (!card.classList.contains('is-found')) seen.set(card, name(card));
      first = first ? null : card;
    }
  })()`);
  await turn(2);
  await middle();
  await turn(0);
}
