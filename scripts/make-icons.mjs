// Optional: regenerates PNG icons from src/icons/icon.svg. Needs `sharp` (npm i -g sharp).
// The generated PNGs are committed, so you only need this if you change the logo.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const dir = fileURLToPath(new URL('../src/icons/', import.meta.url));
const svg = readFileSync(dir + 'icon.svg');

const plain = async (size, name) => sharp(svg, { density: 384 }).resize(size, size).png().toFile(dir + name);
await plain(192, 'icon-192.png');
await plain(512, 'icon-512.png');
await plain(180, 'apple-touch-icon.png');

// Maskable: full-bleed background, artwork shrunk into the 80% safe zone.
const art = await sharp(svg, { density: 384 }).resize(380, 380).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#0f1115' } })
  .composite([{ input: art, gravity: 'centre' }]).png().toFile(dir + 'maskable-512.png');
console.log('icons written to', dir);
