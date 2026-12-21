import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { dictionaries } from '../src/js/i18n.js';
import { merge, toCss, PRESETS, IDENT, applyPixels } from '../src/js/filters.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('i18n: English and Arabic have identical keys', () => {
  const en = Object.keys(dictionaries.en).sort(), ar = Object.keys(dictionaries.ar).sort();
  assert.deepEqual(ar, en);
  for (const l of ['en', 'ar']) for (const [k, v] of Object.entries(dictionaries[l])) assert.ok(v.trim(), `${l}.${k} empty`);
});

test('i18n: every filter preset has a label', () => {
  for (const f of Object.keys(PRESETS)) assert.ok(dictionaries.en['f_' + f], f);
});

test('filters: merge + toCss', () => {
  assert.equal(toCss(merge()), 'none');
  assert.equal(toCss(merge(PRESETS.mono)), 'contrast(1.1) grayscale(1)');
  const m = merge({ brightness: 1.2 }, { brightness: 1.5, sepia: 0.8 }, { sepia: 0.8 });
  assert.ok(Math.abs(m.brightness - 1.8) < 1e-9);
  assert.equal(m.sepia, 1); // capped
  assert.deepEqual(merge(null, undefined), IDENT);
});

test('filters: pixel fallback grayscale', () => {
  const d = new Uint8ClampedArray([200, 100, 50, 255]);
  applyPixels(d, merge({ grayscale: 1 }));
  assert.ok(Math.abs(d[0] - d[1]) <= 1 && Math.abs(d[1] - d[2]) <= 1);
});

test('all source modules parse', () => {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
  for (const f of walk(join(root, 'src')).filter((p) => p.endsWith('.js'))) {
    const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${f}\n${r.stderr}`);
  }
});

test('build: dist is complete, installable and stamped', async () => {
  const { build } = await import('../scripts/build.mjs');
  const { dist } = build();
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'version.json', 'css/styles.css', 'js/app.js']) assert.ok(existsSync(join(dist, f)), f);
  const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
  assert.ok(!sw.includes('__BUILD__') && !sw.includes('__ASSETS__'), 'sw placeholders replaced');
  const assets = JSON.parse(sw.match(/JSON\.parse\('(.*)'\)/)[1]);
  assert.ok(assets.includes('./js/views/camera.js'));
  for (const a of assets.filter((x) => x !== './')) assert.ok(existsSync(join(dist, a)), 'precached file exists: ' + a);
  const m = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
  assert.ok(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  for (const i of m.icons) assert.ok(existsSync(join(dist, i.src)), i.src);
  assert.equal(m.display, 'standalone');
});
