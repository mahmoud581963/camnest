import { t } from '../i18n.js';
import { save } from '../store.js';
import { icon, $, $$ } from '../ui.js';

export function mount(root, { navigate }) {
  const slides = [['camera', 'ob1'], ['filter', 'ob2'], ['check', 'ob3']];
  let i = 0;
  root.innerHTML = `
  <section class="onb">
    <div class="onb-logo"><img src="./icons/icon.svg" alt="" width="72" height="72"><h1>Mahmoud &amp; Abdulhay</h1><p>${t('appTagline')}</p></div>
    <div class="onb-slides">${slides.map(([ic, k], n) => `
      <div class="onb-slide" data-n="${n}">${icon(ic, 56)}<h2>${t(k + 't')}</h2><p>${t(k + 'd')}</p></div>`).join('')}</div>
    <div class="dots">${slides.map((_, n) => `<i data-d="${n}"></i>`).join('')}</div>
    <div class="onb-actions"><button class="btn ghost" data-act="skip">${t('skip')}</button><button class="btn primary" data-act="next">${t('next')}</button></div>
  </section>`;
  const sync = () => {
    $$(root, '.onb-slide').forEach((s, n) => s.classList.toggle('on', n === i));
    $$(root, '.dots i').forEach((d, n) => d.classList.toggle('on', n === i));
    $(root, '[data-act=next]').textContent = i === slides.length - 1 ? t('start') : t('next');
  };
  const finish = () => { save({ onboarded: true }); navigate('#/camera'); };
  root.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'skip') finish();
    if (a === 'next') { if (i === slides.length - 1) finish(); else { i++; sync(); } }
  });
  sync();
  return () => {};
}
