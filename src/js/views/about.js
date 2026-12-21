import { t } from '../i18n.js';
import { icon, $ } from '../ui.js';

export async function mount(root) {
  let version = '1.0.0';
  try { version = (await (await fetch('./version.json', { cache: 'no-store' })).json()).version; } catch { /* dev mode */ }
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

  root.innerHTML = `
  <section class="page about">
    <header class="page-h"><a class="cbtn" href="#/settings" aria-label="${t('back')}">${icon('back')}</a><h1>${t('aboutTitle')}</h1></header>
    <div class="card hero"><img src="./icons/icon.svg" width="72" height="72" alt=""><h2>Mahmoud &amp; Abdulhay</h2><p>${t('appTagline')}</p>
      <small>${t('version')} ${version}</small></div>
    <div class="card"><h3>${t('featuresTitle')}</h3><ul class="feats">${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<li>${icon('check', 18)}<span>${t('feat' + n)}</span></li>`).join('')}</ul></div>
    <div class="card install"></div>
  </section>`;
  const box = $(root, '.install');
  const draw = () => {
    if (standalone) box.innerHTML = `<b>${icon('check', 18)} ${t('installed')}</b>`;
    else if (window.__installPrompt) box.innerHTML = `<button class="btn primary" data-act="install">${icon('download', 18)} ${t('install')}</button>`;
    else box.innerHTML = `<small>${t('installHint')}</small>`;
  };
  draw();
  root.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-act=install]')) return;
    const p = window.__installPrompt; if (!p) return;
    p.prompt(); await p.userChoice.catch(() => {}); window.__installPrompt = null; draw();
  });
  return () => {};
}
