// First run (language, age group, player) and adding another player.
import { el } from './dom.js';
import { icon, picture } from './pictures.js';
import { t, languages, getLocale, localPath } from './i18n.js';
import { store, AGES, AVATARS, NAME_LENGTH } from './store.js';

export function avatarPicker(selected) {
  return el('fieldset', {}, el('legend', {}, t('setup.pickShape')),
    el('div', { class: 'avatars' }, AVATARS.map((id) =>
      el('label', {}, el('input', { type: 'radio', name: 'avatar', value: id, checked: id === selected, class: 'visually-hidden', 'aria-label': t(`pictures.${id}`) }), picture(id)))));
}

export function nameField(value = '') {
  return el('label', { class: 'field' }, el('span', { class: 'field__label' }, t('setup.name')),
    el('input', { type: 'text', name: 'name', maxlength: NAME_LENGTH, value, autocomplete: 'off', spellcheck: 'false' }),
    el('span', { class: 'soft' }, t('setup.nameHint')));
}

/** `steps`: ['language', 'age', 'player'] on first run, ['age', 'player'] for another player. */
export function runSetup(root, { steps, first = 0, onDone, onCancel }) {
  let age = null;

  function show(position) {
    const back = position > 0 ? () => show(position - 1) : onCancel;
    const heading = el('h1', { tabindex: '-1' }, t(`setup.${steps[position]}Title`));
    root.replaceChildren(el('div', { class: 'setup' },
      el('div', { class: 'setup__top' },
        back && el('button', { type: 'button', class: 'icon-btn', onClick: back }, icon('back'), t('setup.back')),
        el('span', { class: 'soft' }, t('setup.step', { n: position + 1, total: steps.length }))),
      heading,
      views[steps[position]](() => show(position + 1))));
    if (position > first || back) heading.focus();
  }

  const views = {
    language: (next) =>
      el('form', { onSubmit: (event) => {
        event.preventDefault();
        const code = new FormData(event.target).get('language');
        store.set('lang', code);
        if (code === getLocale()) next();
        else location.assign(`${localPath('/', code)}#setup`);
      } },
      languages.map((lang) => el('label', { class: 'choice', lang: lang.code }, el('input', { type: 'radio', name: 'language', value: lang.code, checked: lang.code === getLocale() }), lang.name)),
      el('button', { type: 'submit', class: 'btn btn--primary btn--wide' }, t('setup.continue')),
      el('p', { class: 'soft setup__note' }, t('setup.promise'))),

    age: (next) => el('div', {},
      AGES.map((id) => el('button', { type: 'button', class: 'age-btn', onClick: () => { age = id; next(); } }, el('strong', {}, t(`ages.${id}.name`)), t(`ages.${id}.hint`))),
      el('p', { class: 'soft' }, t('setup.ageHint'))),

    player: () => el('form', { onSubmit: (event) => {
      event.preventDefault();
      const data = new FormData(event.target);
      onDone(store.addPlayer({ name: data.get('name').trim(), avatar: data.get('avatar'), age }));
    } },
    avatarPicker(AVATARS[store.read().players.length]),
    nameField(),
    el('button', { type: 'submit', class: 'btn btn--primary btn--wide' }, t('setup.start'))),
  };

  show(first);
}
