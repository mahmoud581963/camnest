import { t } from '../i18n.js';
import { settings, save } from '../store.js';
import * as db from '../db.js';
import { PRESETS, merge, toCss, drawFiltered } from '../filters.js';
import { icon, toast, $, $$ } from '../ui.js';
import { saveToNativeGallery } from '../native-media.js';

const MODES = ['photo', 'portrait', 'night', 'square', 'video'];
const MODE_F = { night: { brightness: 1.3, contrast: 1.1, saturate: 1.1 } };
const QUALITY = { low: 720, med: 1080, high: 1920 };
const TIMERS = [0, 3, 10];

// ---- Simulated scene (used when no real camera is available or in Simulation mode)
function hill(g, w, h, base, color, phase, amp) {
  g.fillStyle = color;
  g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x <= w; x += 20) g.lineTo(x, base + Math.sin(x / 180 + phase) * amp);
  g.lineTo(w, h); g.closePath(); g.fill();
}
function drawSim(c, ts) {
  const g = c.getContext('2d'), w = c.width, h = c.height, s = ts / 1000;
  const hue = 205 + Math.sin(s / 6) * 30;
  const sky = g.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, `hsl(${hue},70%,52%)`); sky.addColorStop(1, `hsl(${hue + 40},85%,80%)`);
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(w * 0.74, h * 0.2 + Math.sin(s / 3) * 12, 74, 0, 7); g.fill();
  for (let i = 0; i < 5; i++) { // clouds
    const x = ((s * 18 + i * 330) % (w + 300)) - 150, y = h * 0.12 + i * 38;
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.beginPath(); g.ellipse(x, y, 80, 22, 0, 0, 7); g.ellipse(x + 50, y - 12, 50, 22, 0, 0, 7); g.fill();
  }
  hill(g, w, h, h * 0.6, '#4d8f5e', s * 0.2, 55);
  hill(g, w, h, h * 0.7, '#2f6b43', 2 + s * 0.15, 40);
  g.fillStyle = '#244f33'; g.fillRect(0, h * 0.82, w, h * 0.18);
  const px = w * 0.5 + Math.sin(s * 0.7) * 90, py = h * 0.62 + Math.sin(s * 2.2) * 6;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(px, h * 0.86, 90, 16, 0, 0, 7); g.fill();
  g.fillStyle = '#e8734a'; g.beginPath(); g.roundRect(px - 50, py + 40, 100, 190, 40); g.fill();
  g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(px, py, 48, 0, 7); g.fill();
  g.fillStyle = '#3a2a22'; g.beginPath(); g.arc(px, py - 12, 50, Math.PI, 0); g.fill();
  g.fillStyle = '#222'; g.beginPath(); g.arc(px - 16, py + 2, 4, 0, 7); g.arc(px + 16, py + 2, 4, 0, 7); g.fill();
  for (let i = 0; i < 14; i++) { // bokeh dots
    g.fillStyle = `hsla(${(i * 40 + s * 20) % 360},90%,70%,.28)`;
    g.beginPath(); g.arc((i * 137 + s * 12) % w, h * 0.9 - ((i * 91 + s * 25) % (h * 0.5)), 10 + (i % 4) * 8, 0, 7); g.fill();
  }
}

function bokeh(c) {
  const w = c.width, h = c.height, g = c.getContext('2d');
  const blur = document.createElement('canvas'); blur.width = w; blur.height = h;
  const bg = blur.getContext('2d');
  bg.filter = 'blur(10px)'; bg.drawImage(c, 0, 0); bg.filter = 'none';
  const sharp = document.createElement('canvas'); sharp.width = w; sharp.height = h;
  const sg = sharp.getContext('2d'); sg.drawImage(c, 0, 0);
  sg.globalCompositeOperation = 'destination-in';
  const rg = sg.createRadialGradient(w / 2, h * 0.45, h * 0.12, w / 2, h * 0.45, h * 0.42);
  rg.addColorStop(0, '#fff'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  sg.fillStyle = rg; sg.fillRect(0, 0, w, h);
  g.clearRect(0, 0, w, h); g.drawImage(blur, 0, 0); g.drawImage(sharp, 0, 0);
}

function beep() {
  if (!settings.sound) return;
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = 1200; g.gain.setValueAtTime(0.15, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.12);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.13);
    setTimeout(() => ac.close(), 400);
  } catch { /* no audio */ }
}
const toBlob = (c, type = 'image/jpeg', q = 0.92) => new Promise((r) => c.toBlob(r, type, q));

export async function mount(root, { arg, subarg, navigate }) {
  const S = { mode: subarg === 'video' ? 'video' : 'photo', filter: 'none', timer: 0, flash: false, zoom: 1, facing: settings.facing, grid: settings.grid };
  let stream = null, useVideo = false, raf = 0, rec = null, recTimer = 0, cancelCd = null, busy = false;
  let thumbUrl = '', last = null, ro = null, dead = false;
  const folderId = arg || null;
  let folderName = '';
  if (folderId) folderName = (await db.getFolder(folderId))?.name || '';

  root.innerHTML = `
  <section class="cam">
    ${folderId ? `<div class="cam-folder"><span>${icon('folder', 16)} ${folderName}</span><button data-act="folder-gallery">${t('openFolder')}</button></div>` : ''}
    <div class="cam-top">
      <button class="cbtn" data-act="flash" aria-label="${t('flash')}"></button>
      <button class="cbtn" data-act="timer" aria-label="${t('timer')}"></button>
      <button class="cbtn" data-act="grid" aria-label="${t('grid')}">${icon('grid')}</button>
      <button class="cbtn" data-act="filters" aria-label="${t('filters')}">${icon('filter')}</button>
    </div>
    <div class="cam-wrap"><div class="vf">
      <div class="vf-inner"><video class="vid" playsinline muted autoplay hidden></video><canvas class="sim" width="1280" height="960"></canvas></div>
      <div class="grid-ov"></div><div class="flash-ov"></div><div class="count"></div>
      <div class="badge sim-badge">${t('simBadge')}</div><div class="badge rec-badge" hidden>REC 0:00</div>
    </div></div>
    <div class="strip" hidden>${Object.keys(PRESETS).map((f) => `<button class="chip" data-f="${f}">${t('f_' + f)}</button>`).join('')}</div>
    <div class="zoom">${[1, 2, 3].map((z) => `<button class="zbtn" data-z="${z}">${z}x</button>`).join('')}</div>
    <div class="modes">${MODES.map((m) => `<button class="mode" data-mode="${m}">${t(m)}</button>`).join('')}</div>
    <div class="cam-bar">
      <button class="thumb" data-act="last" aria-label="${t('lastPhoto')}"></button>
      <button class="shutter" data-act="shoot" aria-label="${t('shutter')}"><i></i></button>
      <button class="cbtn big" data-act="flip" aria-label="${t('flip')}">${icon('flip', 28)}</button>
    </div>
  </section>`;

  const q = (s) => $(root, s);
  const wrap = q('.cam-wrap'), vf = q('.vf'), inner = q('.vf-inner'), vid = q('.vid'), sim = q('.sim');
  const cd = q('.count'), badge = q('.sim-badge'), recBadge = q('.rec-badge'), strip = q('.strip');
  const shutter = q('.shutter'), thumb = q('.thumb');

  const ar = () => (S.mode === 'square' ? 1 : 3 / 4);
  const mirrored = () => useVideo && S.facing === 'user' && settings.mirror;
  const effective = () => merge(PRESETS[S.filter], MODE_F[S.mode]);

  const gone = () => dead || !vf.isConnected;

  function layout() {
    const W = wrap.clientWidth, H = wrap.clientHeight;
    if (!W || !H) return;
    const w = Math.min(W, H * ar());
    vf.style.width = w + 'px'; vf.style.height = w / ar() + 'px';
  }
  function applyPreview() {
    inner.style.filter = toCss(effective());
    inner.style.transform = `${mirrored() ? 'scaleX(-1) ' : ''}scale(${S.zoom})`;
    vf.classList.toggle('portrait', S.mode === 'portrait');
    vf.classList.toggle('show-grid', S.grid);
  }
  function syncUI() {
    if (gone()) return;
    q('[data-act=flash]').innerHTML = icon(S.flash ? 'flash' : 'flashOff');
    q('[data-act=flash]').classList.toggle('on', S.flash);
    q('[data-act=timer]').innerHTML = icon('timer') + (S.timer ? `<b>${S.timer}</b>` : '');
    q('[data-act=timer]').classList.toggle('on', !!S.timer);
    q('[data-act=grid]').classList.toggle('on', S.grid);
    q('[data-act=filters]').classList.toggle('on', !strip.hidden);
    $$(root, '.mode').forEach((b) => b.classList.toggle('on', b.dataset.mode === S.mode));
    $$(root, '.chip').forEach((b) => b.classList.toggle('on', b.dataset.f === S.filter));
    $$(root, '.zbtn').forEach((b) => b.classList.toggle('on', +b.dataset.z === S.zoom));
    shutter.classList.toggle('video', S.mode === 'video');
    layout(); applyPreview();
  }

  function stopStream() { stream?.getTracks().forEach((tr) => tr.stop()); stream = null; vid.srcObject = null; }
  async function startSource() {
    stopStream(); cancelAnimationFrame(raf); useVideo = false;
    if (!settings.sim && navigator.mediaDevices?.getUserMedia) {
      const h = QUALITY[settings.quality];
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: S.facing }, width: { ideal: Math.round(h * 16 / 9) }, height: { ideal: h } }, audio: false,
        });
        if (gone()) { stopStream(); return; }
        vid.srcObject = stream;
        await vid.play().catch(() => {});
        useVideo = true;
      } catch (e) { if (!gone()) toast(t(e?.name === 'NotAllowedError' ? 'camDenied' : 'camFallback')); }
    }
    if (gone()) return;
    vid.hidden = !useVideo; sim.hidden = useVideo; badge.hidden = useVideo;
    if (!useVideo) { const loop = (ts) => { drawSim(sim, ts); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }
    applyPreview();
  }

  // Crop/zoom/filter the current frame into a canvas.
  function grab() {
    const src = useVideo ? vid : sim;
    const sw = useVideo ? vid.videoWidth : sim.width, sh = useVideo ? vid.videoHeight : sim.height;
    const a = ar();
    let cw, ch;
    if (sw / sh > a) { ch = sh; cw = sh * a; } else { cw = sw; ch = sw / a; }
    cw /= S.zoom; ch /= S.zoom;
    const oh = Math.min(QUALITY[settings.quality], Math.round(ch)), ow = Math.round(oh * a);
    const c = document.createElement('canvas'); c.width = ow; c.height = oh;
    const g = c.getContext('2d');
    g.save();
    if (mirrored()) { g.translate(ow, 0); g.scale(-1, 1); }
    drawFiltered(g, src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, ow, oh, effective());
    g.restore();
    if (S.mode === 'portrait') bokeh(c);
    return c;
  }

  function setThumb(item) {
    last = item;
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    thumbUrl = item ? URL.createObjectURL(item.thumb || item.blob) : '';
    thumb.style.backgroundImage = thumbUrl ? `url(${thumbUrl})` : '';
    thumb.classList.toggle('has', !!thumbUrl);
  }

  function countdown(n) {
    return new Promise((res) => {
      let i = n; cd.textContent = i;
      const iv = setInterval(() => {
        i--;
        if (i <= 0) { clearInterval(iv); cd.textContent = ''; cancelCd = null; res(true); } else cd.textContent = i;
      }, 1000);
      cancelCd = () => { clearInterval(iv); cd.textContent = ''; cancelCd = null; res(false); };
    });
  }
  function flashFx() {
    const f = q('.flash-ov');
    f.style.transition = 'none'; f.style.opacity = S.flash ? 1 : 0.6;
    requestAnimationFrame(() => { f.style.transition = `opacity ${S.flash ? 350 : 150}ms`; f.style.opacity = 0; });
  }

  async function shoot() {
    if (cancelCd) { cancelCd(); busy = false; return; }
    if (busy) return;
    if (S.mode === 'video') return toggleRec();
    busy = true;
    try {
      if (S.timer && !(await countdown(S.timer))) return;
      if (gone()) return;
      flashFx(); beep();
      const c = grab();
      const blob = await toBlob(c);
      const item = await db.add({ type: 'photo', blob, w: c.width, h: c.height, fav: false, mode: S.mode, filter: S.filter, size: blob.size, folderId });
      if (folderName) await saveToNativeGallery(blob, folderName, 'photo', `MahmoudCam-${Date.now()}.jpg`);
      setThumb(item); toast(t('saved'));
    } finally { busy = false; }
  }

  async function toggleRec() {
    if (rec) { rec.stop(); return; }
    if (!window.MediaRecorder) return toast(t('noRecorder'));
    const src = useVideo ? stream : sim.captureStream(30);
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported?.(m));
    const chunks = [], t0 = Date.now();
    const poster = grab(), thumbBlob = await toBlob(poster, 'image/jpeg', 0.8);
    const r = new MediaRecorder(src, mime ? { mimeType: mime } : undefined);
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    r.onstop = async () => {
      clearInterval(recTimer); recBadge.hidden = true; shutter.classList.remove('rec'); rec = null;
      const blob = new Blob(chunks, { type: r.mimeType || mime || 'video/webm' });
      const item = await db.add({ type: 'video', blob, thumb: thumbBlob, w: poster.width, h: poster.height, fav: false, size: blob.size, duration: (Date.now() - t0) / 1000, folderId });
      if (folderName) await saveToNativeGallery(blob, folderName, 'video', `MahmoudCam-${Date.now()}.webm`);
      setThumb(item); toast(t('saved'));
    };
    r.start(500); rec = r;
    shutter.classList.add('rec'); recBadge.hidden = false;
    recTimer = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      recBadge.textContent = `REC ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }, 500);
  }

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.act === 'folder-gallery') return navigate('#/gallery/' + folderId);
    if (b.dataset.mode) { if (rec) return; S.mode = b.dataset.mode; return syncUI(); }
    if (b.dataset.f) { S.filter = b.dataset.f; return syncUI(); }
    if (b.dataset.z) { S.zoom = +b.dataset.z; return syncUI(); }
    switch (b.dataset.act) {
      case 'flash': S.flash = !S.flash; break;
      case 'timer': S.timer = TIMERS[(TIMERS.indexOf(S.timer) + 1) % TIMERS.length]; break;
      case 'grid': S.grid = !S.grid; save({ grid: S.grid }); break;
      case 'filters': strip.hidden = !strip.hidden; break;
      case 'flip': S.facing = S.facing === 'user' ? 'environment' : 'user'; save({ facing: S.facing }); if (!rec) await startSource(); break;
      case 'shoot': return shoot();
      case 'last': if (last) navigate('#/photo/' + last.id); return;
    }
    syncUI();
  });

  ro = new ResizeObserver(layout); ro.observe(wrap);
  syncUI();
  db.all().then((items) => { if (!dead && items[0]) setThumb(items[0]); }).catch(() => {});
  await startSource();
  syncUI();

  return () => {
    dead = true; cancelAnimationFrame(raf); clearInterval(recTimer); cancelCd?.();
    if (rec) { try { rec.onstop = null; rec.stop(); } catch { /* ignore */ } }
    stopStream(); ro?.disconnect();
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
  };
}
