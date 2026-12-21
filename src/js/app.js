import { settings } from './store.js';
import { setLang, t } from './i18n.js';
import { icon } from './ui.js';

const views = {
  onboarding: () => import('./views/onboarding.js'),
  camera: () => import('./views/camera.js'),
  gallery: () => import('./views/gallery.js'),
  photo: () => import('./views/viewer.js'),
  edit: () => import('./views/editor.js'),
  settings: () => import('./views/settings.js'),
  about: () => import('./views/about.js'),
};
const NAV = [
  ['camera', 'camera', 'navCamera'],
  ['gallery', 'image', 'navGallery'],
  ['settings', 'settings', 'navSettings'],
];
const navRoutes = new Set(['camera', 'gallery', 'settings', 'about']);

const main = document.getElementById('main');
const nav = document.getElementById('nav');
let cleanup = null;
let token = 0;

function applyTheme() {
  const r = document.documentElement;
  if (settings.theme === 'auto') r.removeAttribute('data-theme');
  else r.dataset.theme = settings.theme;
}

function renderNav(active) {
  nav.innerHTML = NAV.map(([key, ic, label]) =>
    `<a href="#/${key}" class="nav-item${(active === key || (active === 'about' && key === 'settings')) ? ' active' : ''}" aria-label="${t(label)}">${icon(ic)}<span>${t(label)}</span></a>`).join('');
}

export function navigate(hash) {
  if (location.hash === hash) route(); else location.hash = hash;
}

async function route() {
  const my = ++token;
  const [name, arg, subarg] = location.hash.replace(/^#\/?/, '').split('/');
  let key = name || (settings.onboarded ? 'camera' : 'onboarding');
  if (!views[key]) key = 'camera';
  if (!settings.onboarded) key = 'onboarding';
  try { await cleanup?.(); } catch { /* ignore */ }
  cleanup = null;
  // Fresh container per route so event listeners from old views never leak into new ones.
  const view = document.createElement('div');
  view.className = 'view';
  main.replaceChildren(view);
  main.className = 'view-' + key;
  nav.hidden = !navRoutes.has(key);
  renderNav(key);
  try {
    const mod = await views[key]();
    if (my !== token) return;
    const c = await mod.mount(view, { arg, subarg, navigate });
    if (my !== token) { await c?.(); return; }
    cleanup = c;
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="empty"><p>${String(e?.message || e)}</p></div>`;
  }
}

export function refresh() { setLang(settings.lang); applyTheme(); route(); }

window.addEventListener('hashchange', route);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installPrompt = e; });
window.addEventListener('appinstalled', () => { window.__installPrompt = null; });
window.addEventListener('camnest:refresh', refresh);

setLang(settings.lang);
applyTheme();
route();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support optional */ });
}
