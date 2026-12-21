// Zero-dependency build: copies src/ -> dist/, stamps the service worker with a
// version + precache list, and writes dist/version.json.
import { cpSync, rmSync, readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = join(root, 'src');
const dist = join(root, 'dist');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

export function build() {
  rmSync(dist, { recursive: true, force: true });
  cpSync(src, dist, { recursive: true });

  const files = [];
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      statSync(p).isDirectory() ? walk(p) : files.push(relative(dist, p).split(sep).join('/'));
    }
  };
  walk(dist);

  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const version = `${pkg.version}+${stamp}`;
  const assets = ['./', ...files.filter((f) => f !== 'sw.js').map((f) => './' + f)];

  const swPath = join(dist, 'sw.js');
  const sw = readFileSync(swPath, 'utf8')
    .replace('__BUILD__', version)
    .replace('__ASSETS__', JSON.stringify(assets));
  writeFileSync(swPath, sw);
  writeFileSync(join(dist, 'version.json'), JSON.stringify({ version: pkg.version, build: stamp }) + '\n');
  return { dist, files: files.length, version };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = build();
  console.log(`MahmoudCam built -> ${relative(process.cwd(), r.dist) || '.'} (${r.files} files, v${r.version})`);
}
