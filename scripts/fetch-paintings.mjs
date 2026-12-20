// Downloads the paintings listed in public/paintings/paintings.json from Wikimedia Commons
// (1600 px wide copies) and writes each image's real width/height ratio back into the list.
// Usage: node scripts/fetch-paintings.mjs   (needs commons.wikimedia.org and upload.wikimedia.org)
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dir = path.join(process.cwd(), 'public', 'paintings');
const listPath = path.join(dir, 'paintings.json');
const list = JSON.parse(await readFile(listPath, 'utf8'));
const UA = { 'User-Agent': 'FocalPoint/1.0 (painting fetch script)' };

for (const p of list.paintings) {
  if (!p.commons) continue;
  const api = new URL('https://commons.wikimedia.org/w/api.php');
  api.search = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '1600', titles: `File:${p.commons}` });
  const info = await (await fetch(api, { headers: UA })).json();
  const page = Object.values(info.query?.pages ?? {})[0];
  const ii = page?.imageinfo?.[0];
  if (!ii) {
    console.log(`✗ ${p.id}: not found on Commons (${p.commons})`);
    continue;
  }
  const res = await fetch(ii.thumburl || ii.url, { headers: UA });
  if (!res.ok) {
    console.log(`✗ ${p.id}: download failed (${res.status})`);
    continue;
  }
  await writeFile(path.join(dir, p.file), Buffer.from(await res.arrayBuffer()));
  p.ratio = Math.round((ii.width / ii.height) * 1000) / 1000;
  console.log(`✓ ${p.id} (${ii.thumbwidth ?? ii.width}×${ii.thumbheight ?? ii.height})`);
}
await writeFile(listPath, JSON.stringify(list, null, 2) + '\n');
