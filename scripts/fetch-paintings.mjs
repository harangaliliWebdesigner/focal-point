// Downloads the paintings listed in public/paintings/paintings.json from Wikimedia Commons
// (1600 px wide copies) and writes each image's real width/height ratio back into the list.
// Usage: node scripts/fetch-paintings.mjs   (needs commons.wikimedia.org and upload.wikimedia.org)
import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dir = path.join(process.cwd(), 'public', 'paintings');
const listPath = path.join(dir, 'paintings.json');
const list = JSON.parse(await readFile(listPath, 'utf8'));
const UA = { 'User-Agent': 'FocalPoint/1.0 (painting fetch script; https://github.com/harangaliliWebdesigner/focal-point)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function download(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: UA }).catch(() => null);
    if (res?.ok) return res;
    if (res && res.status !== 429) return res;
    await sleep(15000 * (attempt + 1)); // rate limited
  }
  return null;
}

async function apiJSON(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: UA });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      await sleep(5000 * (attempt + 1)); // rate limited: wait and try again
    }
  }
  return {};
}

for (const p of list.paintings) {
  if (!p.commons) continue;
  const target = path.join(dir, p.file);
  if (await access(target).then(() => true, () => false)) continue; // already downloaded
  const lookup = async (title) => {
    const api = new URL('https://commons.wikimedia.org/w/api.php');
    api.search = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|size', iiurlwidth: '1600', titles: `File:${title}` });
    await sleep(2000); // be gentle with Wikimedia
    const info = await apiJSON(api);
    return Object.values(info.query?.pages ?? {})[0]?.imageinfo?.[0];
  };
  let ii = await lookup(p.commons);
  if (!ii) {
    // file renamed on Commons: search for the painting by title and artist
    const api = new URL('https://commons.wikimedia.org/w/api.php');
    api.search = new URLSearchParams({ action: 'query', format: 'json', list: 'search', srnamespace: '6', srlimit: '5', srsearch: `${p.title.en} ${p.artist.en} filetype:bitmap` });
    await sleep(2000);
    const hits = (await apiJSON(api)).query?.search ?? [];
    for (const h of hits) {
      ii = await lookup(h.title.replace(/^File:/, ''));
      if (ii) {
        console.log(`  ${p.id}: using ${h.title}`);
        p.commons = h.title.replace(/^File:/, '').replace(/ /g, '_');
        break;
      }
    }
  }
  if (!ii) {
    console.log(`✗ ${p.id}: not found on Commons (${p.commons})`);
    continue;
  }
  await sleep(4000);
  let res = await download(ii.thumburl || ii.url);
  // Some networks only reach the originals host: fall back to the full-size file (resize it afterwards).
  if (!res?.ok && ii.thumburl) res = await download(ii.url);
  if (!res?.ok) {
    console.log(`✗ ${p.id}: download failed (${res?.status ?? 'network'})`);
    continue;
  }
  await writeFile(target, Buffer.from(await res.arrayBuffer()));
  p.ratio = Math.round((ii.width / ii.height) * 1000) / 1000;
  console.log(`✓ ${p.id} (${ii.thumbwidth ?? ii.width}×${ii.thumbheight ?? ii.height})`);
}
await writeFile(listPath, JSON.stringify(list, null, 2) + '\n');
