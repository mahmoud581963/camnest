import { t } from '../i18n.js';
import * as db from '../db.js';
import { icon, toast, $, $$, fmtDur } from '../ui.js';

export async function mount(root, { navigate }) {
  let items = [], tab = 'all', sel = null, urls = [], dead = false;
  const TABS = ['all', 'photos', 'videos', 'favorites'];

  root.innerHTML = `
  <section class="page gal">
    <header class="page-h"><h1 class="gtitle"></h1>
      <div class="h-actions"><button class="cbtn" data-act="import" aria-label="${t('import')}">${icon('upload')}</button>
      <button class="btn small ghost" data-act="select"></button></div></header>
    <div class="tabs">${TABS.map((k) => `<button data-tab="${k}">${t(k)}</button>`).join('')}</div>
    <div class="selbar" hidden><button class="btn small" data-act="fav">${icon('heart', 18)} ${t('favorite')}</button>
      <button class="btn small danger" data-act="del">${icon('trash', 18)} ${t('del')}</button></div>
    <div class="grid-g"></div>
    <input type="file" accept="image/*,video/*" multiple hidden>
  </section>`;
  const grid = $(root, '.grid-g'), file = $(root, 'input[type=file]'), selbar = $(root, '.selbar');

  const visible = () => items.filter((i) =>
    tab === 'all' || (tab === 'photos' && i.type === 'photo') || (tab === 'videos' && i.type === 'video') || (tab === 'favorites' && i.fav));

  function draw() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    $(root, '.gtitle').textContent = sel ? t('selected', sel.size) : t('galleryTitle');
    $(root, '[data-act=select]').textContent = sel ? t('cancel') : t('select');
    selbar.hidden = !sel;
    $$(root, '.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    const list = visible();
    if (!list.length) {
      grid.innerHTML = `<div class="empty">${icon('image', 48)}<h3>${t('empty')}</h3><p>${t('emptyHint')}</p></div>`;
      return;
    }
    grid.innerHTML = list.map((it) => {
      const blob = it.thumb || (it.type === 'photo' ? it.blob : null);
      let media;
      if (blob) { const u = URL.createObjectURL(blob); urls.push(u); media = `<img src="${u}" alt="" loading="lazy">`; }
      else { const u = URL.createObjectURL(it.blob); urls.push(u); media = `<video src="${u}#t=0.1" preload="metadata" muted></video>`; }
      const flags = (it.type === 'video' ? `<span class="tag">${icon('play', 12)} ${fmtDur(it.duration)}</span>` : '') + (it.fav ? `<span class="fav">${icon('heart', 14)}</span>` : '');
      return `<button class="tile${sel?.has(it.id) ? ' picked' : ''}" data-id="${it.id}">${media}${flags}<span class="chk">${icon('check', 16)}</span></button>`;
    }).join('');
  }

  async function load() { items = await db.all(); if (!dead) draw(); }

  root.addEventListener('click', async (e) => {
    const tile = e.target.closest('.tile');
    if (tile) {
      const id = tile.dataset.id;
      if (!sel) return navigate('#/photo/' + id);
      sel.has(id) ? sel.delete(id) : sel.add(id);
      return draw();
    }
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; return draw(); }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'select') { sel = sel ? null : new Set(); draw(); }
    if (act === 'import') file.click();
    if (act === 'fav' && sel?.size) {
      const picks = items.filter((i) => sel.has(i.id)), mark = !picks.every((i) => i.fav);
      await Promise.all(picks.map((i) => db.update(i.id, { fav: mark })));
      sel = null; await load();
    }
    if (act === 'del' && sel?.size) {
      if (!confirm(t('deleteConfirm'))) return;
      await db.remove([...sel]); sel = null; toast(t('deleted')); await load();
    }
  });

  file.addEventListener('change', async () => {
    let n = 0;
    for (const f of file.files) {
      const isVid = f.type.startsWith('video/');
      if (!isVid && !f.type.startsWith('image/')) continue;
      let w = 0, h = 0;
      if (!isVid) { try { const bmp = await createImageBitmap(f); w = bmp.width; h = bmp.height; bmp.close?.(); } catch { /* ignore */ } }
      await db.add({ type: isVid ? 'video' : 'photo', blob: f, w, h, fav: false, size: f.size, imported: true });
      n++;
    }
    file.value = '';
    if (n) toast(t('imported', n));
    await load();
  });

  await load();
  return () => { dead = true; urls.forEach((u) => URL.revokeObjectURL(u)); };
}
