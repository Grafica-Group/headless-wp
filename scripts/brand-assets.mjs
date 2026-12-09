#!/usr/bin/env node
// Brand assets from the logo mark: favicons (SVG, 48 px PNG, Apple 180 px), the 512 px logo for structured data,
// and the 1200 x 630 share picture (gestion BU8, SV6, LA4). Run once after a logo change; outputs are committed.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MARK = `<path d="M3 42V18a15 15 0 0 1 30 0v24" fill="none" stroke="#f2a36b" stroke-width="3" stroke-linecap="round"/><path d="M18 38c-4.4 0-7.5-3.1-7.5-7.3 0-4.6 3.8-6.6 4.6-11.2 2.6 2.3 3.3 5 3 7.1 1.5-1 2.7-2.9 3-4.8 2.7 2.5 4.4 5.5 4.4 8.9 0 4.2-3.1 7.3-7.5 7.3z" fill="#f2a36b"/><path d="M1 42.5h34" stroke="#f2a36b" stroke-width="3" stroke-linecap="round"/>`;
const tile = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#201915"/><g transform="translate(14 9)">${MARK}</g></svg>`;

await fs.writeFile(path.join(root, 'app/icon.svg'), tile(64));
await sharp(Buffer.from(tile(48))).png().toFile(path.join(root, 'app/icon1.png'));
await sharp(Buffer.from(tile(180))).resize(180, 180).png().toFile(path.join(root, 'app/apple-icon.png'));
await sharp(Buffer.from(tile(512))).resize(512, 512).png().toFile(path.join(root, 'public/logo-schema.png'));

const photo = await sharp(path.join(root, 'wordpress/seed/media/tavern.jpg')).resize(560, 630, { fit: 'cover' }).toBuffer();
const panel = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="630">
  <rect width="640" height="630" fill="#201915"/>
  <g transform="translate(72 96) scale(2.2)">${MARK}</g>
  <text x="72" y="290" font-family="Georgia, serif" font-size="64" font-weight="600" fill="#f6f0e7">Tallowmere</text>
  <text x="74" y="336" font-family="Helvetica, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="7" fill="#d9cbbb">KITCHENS</text>
  <text x="72" y="452" font-family="Georgia, serif" font-size="34" fill="#f6f0e7">Wood fire cooking</text>
  <text x="72" y="496" font-family="Georgia, serif" font-size="34" fill="#f6f0e7">on the Ohio River</text>
</svg>`;
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#201915' } })
  .composite([{ input: Buffer.from(panel), left: 0, top: 0 }, { input: photo, left: 640, top: 0 }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(root, 'app/opengraph-image.png'));
await fs.writeFile(path.join(root, 'app/opengraph-image.alt.txt'), 'Tallowmere Kitchens: wood fire cooking on the Ohio River');
console.log('brand assets written');
