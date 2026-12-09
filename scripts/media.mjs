#!/usr/bin/env node
// Build-time image pipeline: content/media/*.jpg -> public/media/<name>-<width>.webp at every width in
// lib/image-loader.ts. A source narrower than a width is not enlarged; its file is written under that width's
// name so every URL next/image can ask for exists. Skips files already newer than their source.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'content/media');
const out = path.join(root, 'public/media');
const loader = await fs.readFile(path.join(root, 'lib/image-loader.ts'), 'utf8');
const WIDTHS = JSON.parse(loader.match(/MEDIA_WIDTHS = (\[[^\]]+\])/)[1]);

await fs.mkdir(out, { recursive: true });
let made = 0;
for (const file of (await fs.readdir(src)).filter((f) => /\.(jpe?g|png)$/i.test(f))) {
  const name = file.replace(/\.[a-z]+$/i, '');
  const srcStat = await fs.stat(path.join(src, file));
  for (const w of WIDTHS) {
    const target = path.join(out, `${name}-${w}.webp`);
    const t = await fs.stat(target).catch(() => null);
    if (t && t.mtimeMs >= srcStat.mtimeMs) continue;
    await sharp(path.join(src, file)).resize({ width: w, withoutEnlargement: true }).webp({ quality: 70, effort: 5 }).toFile(target);
    made++;
  }
}
console.log(`media: ${made} derivatives written to public/media (${WIDTHS.length} widths)`);
