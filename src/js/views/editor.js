import { t } from '../i18n.js';
import * as db from '../db.js';
import { PRESETS, merge, drawFiltered } from '../filters.js';
import { icon, toast, $, $$ } from '../ui.js';

const fresh = () => ({ rot: 0, flip: false, crop: 'orig', b: 100, c: 100, s: 100, w: 0, bl: 0, preset: 'none' });
const SLIDERS = [['b', 'brightness', 50, 150], ['c', 'contrast', 50, 150], ['s', 'saturation', 0, 200], ['w', 'warmth', -50, 50], ['bl', 'blur', 0, 10]];
const CROPS = ['orig', '1_1', '4_3', '16_9'];

export const filterOf = (st) => merge(PRESETS[st.preset], {
  brightness: st.b / 100, contrast: st.c / 100, saturate: st.s / 100,
  sepia: Math.max(0, st.w) / 100 * 0.6, hue: st.w < 0 ? st.w * 0.3 : 0, blur: st.bl,
});

// Pipeline: rotate/flip -> centred crop -> filter. `img` can be any canvas image source.
export function render(img, iw, ih, st, f) {
  const odd = st.rot % 2 === 1, rw = odd ? ih : iw, rh = odd ? iw : ih;
  const A = document.createElement('canvas'); A.width = rw; A.height = rh;
  const g = A.getContext('2d');
  g.translate(rw / 2, rh / 2); g.rotate(st.rot * Math.PI / 2); if (st.flip) g.scale(-1, 1);
  g.drawImage(img, -iw / 2, -ih / 2, iw, ih);
  let a = { orig: rw / rh, '1_1': 1, '4_3': 4 / 3, '16_9': 16 / 9 }[st.crop];
  if ((st.crop === '4_3' || st.crop === '16_9') && rh > rw) a = 1 / a;
  let cw, ch;
  if (rw / rh > a) { ch = rh; cw = rh * a; } else { cw = rw; ch = rw / a; }
  const out = document.createElement('canvas'); out.width = Math.round(cw); out.height = Math.round(ch);
  drawFiltered(out.getContext('2d'), A, (rw - cw) / 2, (rh - ch) / 2, cw, ch, 0, 0, out.width, out.height, f);
  return out;
}

export async function mount(root, { arg, navigate }) {
  const item = await db.get(arg);
  if (!item || item.type !== 'photo') {
    root.innerHTML = `<div class="empty"><h3>${t('notFound')}</h3><a class="btn" href="#/gallery">${t('back')}</a></div>`;
    return;
  }
  let full;
  try { full = await createImageBitmap(item.blob); } catch {
    full = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(item.blob); });
  }
  const fw = full.width || full.naturalWidth, fh = full.height || full.naturalHeight;
  const k = Math.min(1, 1200 / Math.max(fw, fh));
  const pv = document.createElement('canvas'); pv.width = Math.round(fw * k); pv.height = Math.round(fh * k);
  pv.getContext('2d').drawImage(full, 0, 0, pv.width, pv.height);

  const st = fresh();
  root.innerHTML = `
  <section class="editor">
    <header class="v-top"><a class="cbtn" href="#/photo/${item.id}" aria-label="${t('back')}">${icon('back')}</a><h2>${t('editorTitle')}</h2>
      <button class="btn small ghost" data-act="reset">${t('reset')}</button></header>
    <div class="ed-stage"><canvas class="ed-canvas"></canvas></div>
    <div class="ed-tools">
      <div class="ed-row">
        <button class="vbtn" data-act="rot">${icon('rotate')}<span>${t('rotate')}</span></button>
        <button class="vbtn" data-act="flip">${icon('mirror')}<span>${t('mirror')}</span></button>
        ${CROPS.map((c) => `<button class="chip" data-crop="${c}">${t('c_' + c)}</button>`).join('')}
      </div>
      <div class="strip inline">${Object.keys(PRESETS).map((f) => `<button class="chip" data-f="${f}">${t('f_' + f)}</button>`).join('')}</div>
      <div class="sliders">${SLIDERS.map(([k2, lab, min, max]) => `
        <label><span>${t(lab)}</span><input type="range" data-s="${k2}" min="${min}" max="${max}" value="${st[k2]}"></label>`).join('')}</div>
    </div>
    <footer class="ed-save"><button class="btn primary" data-act="copy">${t('saveCopy')}</button><button class="btn" data-act="replace">${t('replace')}</button></footer>
  </section>`;
  const cv = $(root, '.ed-canvas');
  let queued = 0;
  const draw = () => {
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(() => {
      const out = render(pv, pv.width, pv.height, st, filterOf(st));
      cv.width = out.width; cv.height = out.height; cv.getContext('2d').drawImage(out, 0, 0);
    });
  };
  const sync = () => {
    $$(root, '[data-crop]').forEach((b) => b.classList.toggle('on', b.dataset.crop === st.crop));
    $$(root, '[data-f]').forEach((b) => b.classList.toggle('on', b.dataset.f === st.preset));
    $$(root, '[data-s]').forEach((i) => { i.value = st[i.dataset.s]; });
    draw();
  };

  async function save(replace) {
    const btns = $$(root, '.ed-save button'); btns.forEach((b) => { b.disabled = true; });
    const f = filterOf(st); f.blur *= fw / pv.width;
    const out = render(full, fw, fh, st, f);
    const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.92));
    let id = item.id;
    if (replace) await db.update(id, { blob, w: out.width, h: out.height, size: blob.size, edited: true, thumb: undefined });
    else id = (await db.add({ type: 'photo', blob, w: out.width, h: out.height, size: blob.size, fav: false, edited: true })).id;
    toast(t('savedEdit')); navigate('#/photo/' + id);
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.crop) st.crop = b.dataset.crop;
    if (b.dataset.f) st.preset = b.dataset.f;
    switch (b.dataset.act) {
      case 'rot': st.rot = (st.rot + 1) % 4; break;
      case 'flip': st.flip = !st.flip; break;
      case 'reset': Object.assign(st, fresh()); break;
      case 'copy': return save(false);
      case 'replace': return save(true);
    }
    sync();
  });
  root.addEventListener('input', (e) => { const s = e.target.dataset?.s; if (s) { st[s] = +e.target.value; draw(); } });

  sync();
  return () => { cancelAnimationFrame(queued); full.close?.(); };
}
