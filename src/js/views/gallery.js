import { t } from '../i18n.js';
import * as db from '../db.js';
import { icon, toast, $, $$, fmtDur } from '../ui.js';

export async function mount(root, { arg, navigate }) {
  let items = [], folders = [], tab = 'all', sel = null, urls = [], dead = false;
  const folderId = arg || null;
  const TABS = ['all', 'photos', 'videos', 'favorites'];

  root.innerHTML = `
  <section class="page gal">
    <header class="page-h"><h1 class="gtitle"></h1>
      <div class="h-actions">
        ${folderId ? `<button class="btn small ghost" data-act="back">${icon('back', 16)} ${t('back')}</button>` : ''}
        <button class="cbtn" data-act="import" aria-label="${t('import')}">${icon('upload')}</button>
        <button class="btn small primary" data-act="new-folder">${icon('folder', 16)} ${t('newFolder')}</button>
        <button class="btn small ghost" data-act="select"></button>
      </div></header>
    ${folderId ? `<div class="folder-tools"><button class="btn small" data-act="folder-camera">${icon('camera', 16)} ${t('folderCamera')}</button><button class="btn small ghost" data-act="export">${icon('download', 16)} ${t('exportFolder')}</button></div>` : ''}
    ${folderId ? '' : '<div class="folders"></div>'}
    <div class="tabs">${TABS.map((k) => `<button data-tab="${k}">${t(k)}</button>`).join('')}</div>
    <div class="selbar" hidden><button class="btn small" data-act="fav">${icon('heart', 18)} ${t('favorite')}</button>
      <button class="btn small danger" data-act="del">${icon('trash', 18)} ${t('del')}</button></div>
    <div class="grid-g"></div>
    <input type="file" accept="image/*,video/*" multiple hidden>
  </section>`;
  const grid = $(root, '.grid-g'), file = $(root, 'input[type=file]'), selbar = $(root, '.selbar');

  const currentFolder = () => folders.find((f) => f.id === folderId);
  const visible = () => items.filter((i) => (folderId ? i.folderId === folderId : true) &&
    (tab === 'all' || (tab === 'photos' && i.type === 'photo') || (tab === 'videos' && i.type === 'video') || (tab === 'favorites' && i.fav)));

  function drawFolders() {
    const host = $(root, '.folders');
    if (!host) return;
    host.innerHTML = folders.length ? folders.map((f) => {
      const media = items.filter((i) => i.folderId === f.id);
      const count = media.length;
      const photos = media.filter((i) => i.type === 'photo').length;
      const videos = media.filter((i) => i.type === 'video').length;
      const preview = media.find((i) => i.type === 'photo')?.blob || media[0]?.thumb;
      const bg = preview ? ` style="--folder-bg:url('${URL.createObjectURL(preview)}')"` : '';
      if (preview) urls.push(bg.match(/url\('(.+)'\)/)?.[1]);
      return `<article class="folder-card${preview ? ' has-preview' : ''}"${bg}>
        <div class="folder-card-top"><button class="folder-action" data-folder-camera="${f.id}" aria-label="${t('folderCamera')}">${icon('camera', 22)}</button><button class="folder-action" data-folder-video="${f.id}" aria-label="${t('folderVideo')}">${icon('video', 22)}</button><button class="folder-action" data-folder-settings="${f.id}" aria-label="${t('folderSettings')}">${icon('settings', 22)}</button></div>
        <button class="folder-open" data-folder="${f.id}"><strong>${escapeHtml(f.name)}</strong><small>${t('folderStats', photos, videos)} <b>${count ? t('folderItems', count) : t('emptyFolder')}</b></small></button>
      </article>`;
    }).join('') : `<div class="folder-empty">${icon('folder', 24)} ${t('noFolders')}</div>`;
  }

  function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function draw() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    const folder = currentFolder();
    $(root, '.gtitle').textContent = folder ? folder.name : t('galleryTitle');
    $(root, '[data-act=select]').textContent = sel ? t('cancel') : t('select');
    selbar.hidden = !sel;
    $$(root, '.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    const list = visible();
    if (!list.length) { grid.innerHTML = `<div class="empty">${icon('image', 48)}<h3>${t('empty')}</h3><p>${t('emptyHint')}</p></div>`; return; }
    grid.innerHTML = list.map((it) => {
      const blob = it.thumb || (it.type === 'photo' ? it.blob : null);
      let media;
      if (blob) { const u = URL.createObjectURL(blob); urls.push(u); media = `<img src="${u}" alt="" loading="lazy">`; }
      else { const u = URL.createObjectURL(it.blob); urls.push(u); media = `<video src="${u}#t=0.1" preload="metadata" muted></video>`; }
      const flags = (it.type === 'video' ? `<span class="tag">${icon('play', 12)} ${fmtDur(it.duration)}</span>` : '') + (it.fav ? `<span class="fav">${icon('heart', 14)}</span>` : '');
      return `<button class="tile${sel?.has(it.id) ? ' picked' : ''}" data-id="${it.id}">${media}${flags}<span class="chk">${icon('check', 16)}</span></button>`;
    }).join('');
  }

  async function load() { [items, folders] = await Promise.all([db.all(), db.allFolders()]); if (!dead) { draw(); drawFolders(); } }

  async function exportFolder() {
    const list = items.filter((i) => i.folderId === folderId);
    if (!list.length) return toast(t('empty'));
    if ('showDirectoryPicker' in window) {
      try {
        const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
        for (let n = 0; n < list.length; n++) { const it = list[n]; const ext = it.type === 'video' ? 'webm' : 'jpg'; const fh = await handle.getFileHandle(`${String(n + 1).padStart(3, '0')}-${it.id}.${ext}`, { create: true }); const w = await fh.createWritable(); await w.write(it.blob); await w.close(); }
        return toast(t('exported', list.length));
      } catch (e) { if (e?.name === 'AbortError') return; }
    }
    for (let n = 0; n < list.length; n++) { const it = list[n]; const a = document.createElement('a'); a.href = URL.createObjectURL(it.blob); a.download = `${currentFolder()?.name || 'MahmoudCam'}-${n + 1}.${it.type === 'video' ? 'webm' : 'jpg'}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); await new Promise((r) => setTimeout(r, 120)); }
    toast(t('exported', list.length));
  }

  root.addEventListener('click', async (e) => {
    const tile = e.target.closest('.tile');
    if (tile) { const id = tile.dataset.id; if (!sel) return navigate('#/photo/' + id); sel.has(id) ? sel.delete(id) : sel.add(id); return draw(); }
    const open = e.target.closest('[data-folder]'); if (open) return navigate('#/gallery/' + open.dataset.folder);
    const cam = e.target.closest('[data-folder-camera]'); if (cam) return navigate('#/camera/' + cam.dataset.folderCamera);
    const video = e.target.closest('[data-folder-video]'); if (video) return navigate('#/camera/' + video.dataset.folderVideo + '/video');
    const folderSettings = e.target.closest('[data-folder-settings]'); if (folderSettings) return navigate('#/settings');
    const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; return draw(); }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') return navigate('#/gallery');
    if (act === 'folder-camera') return navigate('#/camera/' + folderId);
    if (act === 'export') return exportFolder();
    if (act === 'new-folder') { const name = prompt(t('folderNamePrompt')); if (name?.trim()) { const f = await db.addFolder(name); toast(t('folderCreated')); return navigate('#/gallery/' + f.id); } }
    if (act === 'select') { sel = sel ? null : new Set(); draw(); }
    if (act === 'import') file.click();
    if (act === 'fav' && sel?.size) { const picks = items.filter((i) => sel.has(i.id)); const mark = !picks.every((i) => i.fav); await Promise.all(picks.map((i) => db.update(i.id, { fav: mark }))); sel = null; await load(); }
    if (act === 'del' && sel?.size) { if (!confirm(t('deleteConfirm'))) return; await db.remove([...sel]); sel = null; toast(t('deleted')); await load(); }
  });

  file.addEventListener('change', async () => {
    let n = 0;
    for (const f of file.files) { const isVid = f.type.startsWith('video/'); if (!isVid && !f.type.startsWith('image/')) continue; let w = 0, h = 0; if (!isVid) { try { const bmp = await createImageBitmap(f); w = bmp.width; h = bmp.height; bmp.close?.(); } catch {} } await db.add({ type: isVid ? 'video' : 'photo', blob: f, w, h, fav: false, size: f.size, imported: true, folderId }); n++; }
    file.value = ''; if (n) toast(t('imported', n)); await load();
  });

  await load();
  return () => { dead = true; urls.forEach((u) => URL.revokeObjectURL(u)); };
}
