// Small DOM helpers. All text goes in as text nodes: no innerHTML anywhere,
// so a profile name can never become HTML.

/** el('button', { class: 'btn', onClick: fn }, 'Label', otherNode). null and false attributes are skipped. */
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** svg(viewBox, [['path', { d }], ['circle', { cx, cy, r }]]). Decorative: hidden from screen readers. */
export function svg(viewBox, shapes, className) {
  const node = document.createElementNS(SVG_NS, 'svg');
  node.setAttribute('viewBox', viewBox);
  node.setAttribute('aria-hidden', 'true');
  node.setAttribute('focusable', 'false');
  if (className) node.setAttribute('class', className);
  for (const [tag, attrs] of shapes) {
    const child = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) child.setAttribute(key, String(value));
    node.append(child);
  }
  return node;
}

/** Modal dialog. `actions`: [{ label, primary, run }]; every action closes it. onDismiss runs on Escape. */
export function openDialog({ title, body = [], actions, onDismiss, className = '' }) {
  const heading = el('h2', { id: 'dialog-title', tabindex: '-1' }, title);
  const dialog = el('dialog', { class: `dialog ${className}`, 'aria-labelledby': 'dialog-title' }, heading, body);
  let chosen = null;
  dialog.append(
    el('div', { class: 'dialog__actions' }, actions.map((action) =>
      el('button', { type: 'button', class: action.primary ? 'btn btn--primary' : 'btn', onClick: () => { chosen = action; dialog.close(); } }, action.label))),
  );
  dialog.addEventListener('close', () => {
    dialog.remove(); // first, so an action can open the next dialog
    if (chosen) chosen.run?.();
    else onDismiss?.();
  });
  document.body.append(dialog);
  dialog.showModal();
  heading.focus();
  return dialog;
}
