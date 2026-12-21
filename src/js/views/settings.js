import { t } from '../i18n.js';
import { settings, save } from '../store.js';
import * as db from '../db.js';
import { icon, toast, $, fmtSize } from '../ui.js';

const sel = (key, opts) => `<select data-k="${key}">${opts.map(([v, l]) => `<option value="${v}"${String(settings[key]) === String(v) ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
const sw = (key) => `<label class="switch"><input type="checkbox" data-k="${key}"${settings[key] ? ' checked' : ''}><i></i></label>`;
const row = (label, ctl, hint = '') => `<div class="row"><div><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</div>${ctl}</div>`;

export async function mount(root) {
  root.innerHTML = `
  <section class="page">
    <header class="page-h"><h1>${t('settingsTitle')}</h1></header>
    <div class="card">
      ${row(t('language'), sel('lang', [['ar', 'العربية'], ['en', 'English']]))}
      ${row(t('theme'), sel('theme', [['auto', t('themeAuto')], ['dark', t('themeDark')], ['light', t('themeLight')]]))}
    </div>
    <div class="card">
      ${row(t('simMode'), sw('sim'), t('simHint'))}
      ${row(t('defaultCam'), sel('facing', [['environment', t('camBack')], ['user', t('camFront')]]))}
      ${row(t('quality'), sel('quality', [['low', t('q_low')], ['med', t('q_med')], ['high', t('q_high')]]))}
      ${row(t('defaultGrid'), sw('grid'))}
      ${row(t('sound'), sw('sound'))}
      ${row(t('mirrorSelfie'), sw('mirror'))}
    </div>
    <div class="card">
      ${row(t('storage'), '<span class="usage">-</span>')}
      <div class="row"><button class="btn danger" data-act="clear">${icon('trash', 18)} ${t('clearAll')}</button></div>
    </div>
    <div class="card"><a class="row link" href="#/about"><b>${t('about')}</b>${icon('next', 20)}</a></div>
  </section>`;

  async function usage() {
    try {
      const e = await navigator.storage.estimate();
      $(root, '.usage').textContent = t('used', fmtSize(e.usage), fmtSize(e.quota));
    } catch { $(root, '.usage').textContent = '-'; }
  }
  root.addEventListener('change', (e) => {
    const k = e.target.dataset?.k; if (!k) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    save({ [k]: v });
    if (k === 'lang' || k === 'theme') window.dispatchEvent(new Event('camnest:refresh'));
  });
  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-act=clear]') && confirm(t('clearConfirm'))) {
      await db.clear(); toast(t('cleared')); usage();
    }
  });
  usage();
  return () => {};
}
