#!/usr/bin/env node
// Export the CMS: WordPress REST -> content/snapshot.json (raw REST records) + content/media/ (originals).
// The public preview is built from this export because the CMS runs locally in WordPress Playground.
//   WP_URL=http://127.0.0.1:9400 node scripts/snapshot.mjs
// Exit 1 if WordPress is unreachable or returns fewer records than the site needs (6 pages, 1+ location, 1+ dish).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wp = (process.env.WP_URL ?? 'http://127.0.0.1:9400').replace(/\/$/, '');
const LIST = 'per_page=100&orderby=menu_order&order=asc&status=publish';

// Every page of a list: WordPress caps per_page at 100 and gives the page count in X-WP-TotalPages.
async function get(p) {
  const out = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await fetch(`${wp}/wp-json/wp/v2/${p}&page=${page}`);
    if (!res.ok) throw new Error(`${res.status} on ${p} page ${page}`);
    out.push(...(await res.json()));
    pages = Number(res.headers.get('x-wp-totalpages') ?? '1') || 1;
  }
  return out;
}

// Only the fields the front end reads; the rest of the REST payload (links, guid, author) stays out of git.
const KEEP = ['id', 'slug', 'title', 'content', 'excerpt', 'meta', 'menu_order', 'modified_gmt', 'tm_image', 'tm_section'];
const slim = (r) => Object.fromEntries(KEEP.filter((k) => k in r).map((k) => [k, k === 'tm_image' && r[k] ? { ...r[k], url: undefined } : r[k]]));

const [pages, locations, dishes] = await Promise.all([get(`pages?${LIST}`), get(`locations?${LIST}`), get(`dishes?${LIST}`)]);
if (pages.length < 6 || !locations.length || !dishes.length) {
  console.error(`snapshot: too little content (pages ${pages.length}, locations ${locations.length}, dishes ${dishes.length})`);
  process.exit(1);
}

const mediaDir = path.join(root, 'content/media');
await fs.mkdir(mediaDir, { recursive: true });
const images = new Map();
for (const r of [...pages, ...locations, ...dishes]) if (r.tm_image?.file) images.set(r.tm_image.file, r.tm_image.url);
for (const [file, url] of images) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} on media ${file}`);
  await fs.writeFile(path.join(mediaDir, file), Buffer.from(await res.arrayBuffer()));
}

const out = {
  generatedAt: new Date().toISOString(),
  source: 'WordPress REST API (wp/v2) exported by scripts/snapshot.mjs',
  pages: pages.map(slim),
  locations: locations.map(slim),
  dishes: dishes.map(slim),
};
await fs.writeFile(path.join(root, 'content/snapshot.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`snapshot: ${pages.length} pages, ${locations.length} locations, ${dishes.length} dishes, ${images.size} images`);
