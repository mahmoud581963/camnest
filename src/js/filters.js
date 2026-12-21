// Filter model shared by camera + editor. Pure functions (testable in Node).
export const IDENT = { brightness: 1, contrast: 1, saturate: 1, sepia: 0, grayscale: 0, hue: 0, blur: 0 };

export const PRESETS = {
  none: {},
  vivid: { saturate: 1.4, contrast: 1.1 },
  mono: { grayscale: 1, contrast: 1.1 },
  warm: { sepia: 0.25, saturate: 1.2, brightness: 1.05 },
  cool: { hue: -15, saturate: 1.1, brightness: 1.03 },
  vintage: { sepia: 0.5, contrast: 0.9, brightness: 1.05, saturate: 0.8 },
  fade: { contrast: 0.85, brightness: 1.1, saturate: 0.8 },
  dramatic: { contrast: 1.4, saturate: 0.9, brightness: 0.92 },
};

export function merge(...list) {
  const o = { ...IDENT };
  for (const f of list) {
    if (!f) continue;
    o.brightness *= f.brightness ?? 1;
    o.contrast *= f.contrast ?? 1;
    o.saturate *= f.saturate ?? 1;
    o.sepia = Math.min(1, o.sepia + (f.sepia ?? 0));
    o.grayscale = Math.max(o.grayscale, f.grayscale ?? 0);
    o.hue += f.hue ?? 0;
    o.blur += f.blur ?? 0;
  }
  return o;
}

const r3 = (n) => Math.round(n * 1000) / 1000;

export function toCss(f) {
  const p = [];
  if (f.brightness !== 1) p.push(`brightness(${r3(f.brightness)})`);
  if (f.contrast !== 1) p.push(`contrast(${r3(f.contrast)})`);
  if (f.saturate !== 1) p.push(`saturate(${r3(f.saturate)})`);
  if (f.sepia) p.push(`sepia(${r3(f.sepia)})`);
  if (f.grayscale) p.push(`grayscale(${r3(f.grayscale)})`);
  if (f.hue) p.push(`hue-rotate(${r3(f.hue)}deg)`);
  if (f.blur) p.push(`blur(${r3(f.blur)}px)`);
  return p.join(' ') || 'none';
}

// Fallback for browsers without CanvasRenderingContext2D.filter (older Safari).
export function applyPixels(d, f) {
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * f.brightness, g = d[i + 1] * f.brightness, b = d[i + 2] * f.brightness;
    r = (r - 128) * f.contrast + 128; g = (g - 128) * f.contrast + 128; b = (b - 128) * f.contrast + 128;
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    r = y + (r - y) * f.saturate; g = y + (g - y) * f.saturate; b = y + (b - y) * f.saturate;
    if (f.grayscale) { r += (y - r) * f.grayscale; g += (y - g) * f.grayscale; b += (y - b) * f.grayscale; }
    if (f.sepia) {
      const sr = 0.393 * r + 0.769 * g + 0.189 * b, sg = 0.349 * r + 0.686 * g + 0.168 * b, sb = 0.272 * r + 0.534 * g + 0.131 * b;
      r += (sr - r) * f.sepia; g += (sg - g) * f.sepia; b += (sb - b) * f.sepia;
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = b; // Uint8ClampedArray clamps
  }
}

export const supportsCtxFilter = () =>
  typeof CanvasRenderingContext2D !== 'undefined' && 'filter' in CanvasRenderingContext2D.prototype;

export function drawFiltered(ctx, src, sx, sy, sw, sh, dx, dy, dw, dh, f) {
  const css = toCss(f);
  if (css === 'none') { ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh); return; }
  if (supportsCtxFilter()) {
    ctx.save(); ctx.filter = css; ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh); ctx.restore();
    return;
  }
  ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
  const img = ctx.getImageData(Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
  applyPixels(img.data, f);
  ctx.putImageData(img, Math.round(dx), Math.round(dy));
}
