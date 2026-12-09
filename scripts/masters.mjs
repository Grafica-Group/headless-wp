// One-off: re-encode downloaded CC0 originals into the seed masters (2560 px max, metadata stripped).
// Usage: node scripts/masters.mjs <download-dir> wordpress/seed/media
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [src, out] = process.argv.slice(2);
if (!src || !out) throw new Error('usage: masters.mjs <src> <out>');
for (const f of fs.readdirSync(src).filter((n) => n.endsWith('.jpg'))) {
  const info = await sharp(path.join(src, f))
    .rotate()
    .resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(out, f));
  console.log(f, info.width, info.height, info.size);
}
