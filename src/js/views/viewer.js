import { t } from '../i18n.js';
import * as db from '../db.js';
import { icon, toast, $, fmtSize, fmtDate, fmtDur, download, fileName } from '../ui.js';

export async function mount(root, { arg, navigate }) {
  let items = await db.all();
  let idx = items.findIndex((i) => i.id === arg);
  if (idx < 0) {
    root.innerHTML = `<div class="empty"><h3>${t('notFound')}</h3><a class="btn" href="#/gallery">${t('back')}</a></div>`;
    return;
  }
  let url = '';
  const rtl = document.documentElement.dir === 'rtl';

  root.innerHTML = `
  <section class="viewer">
    <header class="v-top"><a class="cbtn" href="#/gallery" aria-label="${t('back')}">${icon('back')}</a><span class="v-count"></span>
      <button class="cbtn" data-act="fav" aria-label="${t('favorite')}">${icon('heart')}</button></header>
    <div class="v-stage"><button class="v-nav prev" data-act="prev" aria-label="${t('prev')}">${icon(rtl ? 'next' : 'back', 28)}</button>
      <div class="v-media"></div>
      <button class="v-nav next" data-act="next" aria-label="${t('nextItem')}">${icon(rtl ? 'back' : 'next', 28)}</button></div>
    <div class="v-info" hidden></div>
    <footer class="v-bar">
      <button class="vbtn" data-act="edit">${icon('edit')}<span>${t('edit')}</span></button>
      <button class="vbtn" data-act="share">${icon('share')}<span>${t('share')}</span></button>
      <button class="vbtn" data-act="download">${icon('download')}<span>${t('download')}</span></button>
      <button class="vbtn" data-act="info">${icon('info')}<span>${t('info')}</span></button>
      <button class="vbtn danger" data-act="del">${icon('trash')}<span>${t('del')}</span></button>
    </footer>
  </section>`;
  const media = $(root, '.v-media'), infoBox = $(root, '.v-info');

  function draw() {
    const it = items[idx];
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(it.blob);
    media.innerHTML = it.type === 'video'
      ? `<video src="${url}" controls playsinline></video>` : `<img src="${url}" alt="">`;
    $(root, '.v-count').textContent = `${idx + 1} / ${items.length}`;
    $(root, '[data-act=fav]').classList.toggle('on', !!it.fav);
    $(root, '[data-act=edit]').hidden = it.type !== 'photo';
    $(root, '[data-act=prev]').hidden = idx === 0;
    $(root, '[data-act=next]').hidden = idx === items.length - 1;
    history.replaceState(null, '', '#/photo/' + it.id);
    if (!infoBox.hidden) drawInfo();
  }
  function drawInfo() {
    const it = items[idx];
    const rows = [[t('type'), it.type === 'video' ? t('video') : t('photo')], [t('size'), fmtSize(it.size ?? it.blob.size)],
      [t('date'), fmtDate(it.created)]];
    if (it.w) rows.push([t('dims'), `${it.w} x ${it.h}`]);
    if (it.mode) rows.push([t('mode'), t(it.mode)]);
    if (it.filter && it.filter !== 'none') rows.push([t('filters'), t('f_' + it.filter)]);
    if (it.duration) rows.push([t('duration'), fmtDur(it.duration)]);
    infoBox.innerHTML = `<h4>${t('infoTitle')}</h4><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  }
  const go = (d) => { const n = idx + d; if (n >= 0 && n < items.length) { idx = n; draw(); } };

  async function actions(act) {
    const it = items[idx];
    if (act === 'prev') go(-1);
    if (act === 'next') go(1);
    if (act === 'fav') { it.fav = !it.fav; await db.update(it.id, { fav: it.fav }); draw(); }
    if (act === 'edit') navigate('#/edit/' + it.id);
    if (act === 'info') { infoBox.hidden = !infoBox.hidden; if (!infoBox.hidden) drawInfo(); }
    if (act === 'download') download(it.blob, fileName(it));
    if (act === 'share') {
      const f = new File([it.blob], fileName(it), { type: it.blob.type });
      try {
        if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: fileName(it) });
        else if (navigator.share) await navigator.share({ title: fileName(it), text: fileName(it) });
        else { toast(t('shareFail')); download(it.blob, fileName(it)); }
      } catch (error) {
        if (error?.name !== 'AbortError') { toast(t('shareFail')); download(it.blob, fileName(it)); }
      }
    }
    if (act === 'del') {
      if (!confirm(t('deleteOne'))) return;
      await db.remove(it.id); items.splice(idx, 1); toast(t('deleted'));
      if (!items.length) return navigate('#/gallery');
      idx = Math.min(idx, items.length - 1); draw();
    }
  }
  root.addEventListener('click', (e) => { const a = e.target.closest('[data-act]')?.dataset.act; if (a) actions(a); });

  const key = (e) => {
    if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
    if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
    if (e.key === 'Escape') navigate('#/gallery');
  };
  document.addEventListener('keydown', key);
  let x0 = null;
  media.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  media.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 60) go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
  });

  draw();
  return () => { document.removeEventListener('keydown', key); if (url) URL.revokeObjectURL(url); };
}
