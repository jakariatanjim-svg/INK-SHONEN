// Runs before `npm run build`. Downloads CC0 photoscan textures from Poly Haven
// into public/textures/ and checks each file against the md5 published by the API.
// If the network or a checksum fails, the script warns and exits cleanly, so the
// build still works and the game falls back to its procedural textures.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'textures');

// Poly Haven asset slug per game surface, and the 1K JPG maps we use.
const ASSETS = ['asphalt_02', 'aerial_grass_rock', 'bark_brown_02'];
const MAPS = [
  { key: 'Diffuse', suffix: 'diff' },
  { key: 'nor_gl', suffix: 'nor_gl' },
  { key: 'Rough', suffix: 'rough' },
];

const md5 = (buffer) => createHash('md5').update(buffer).digest('hex');

async function fetchBuffer(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

async function fetchAsset(slug) {
  const meta = JSON.parse((await fetchBuffer(`https://api.polyhaven.com/files/${slug}`)).toString());
  for (const map of MAPS) {
    const entry = meta[map.key]?.['1k']?.jpg;
    if (!entry?.url || !entry?.md5) throw new Error(`${slug}: no 1K JPG for ${map.key}`);
    const file = path.join(outDir, `${slug}_${map.suffix}_1k.jpg`);

    // Keep a file from an earlier build if its checksum still matches.
    if (existsSync(file) && md5(await readFile(file)) === entry.md5) {
      console.log(`cached ${path.basename(file)}`);
      continue;
    }

    const data = await fetchBuffer(entry.url);
    if (md5(data) !== entry.md5) throw new Error(`${slug}: checksum mismatch for ${map.key}`);
    await writeFile(file, data);
    console.log(`saved ${path.basename(file)} (${data.length} bytes)`);
  }
}

async function main() {
  await mkdir(outDir, { recursive: true });
  for (const slug of ASSETS) {
    try {
      await fetchAsset(slug);
    } catch (error) {
      console.warn(`[fetch-assets] ${slug} skipped: ${error.message}. Procedural texture will be used.`);
    }
  }
}

main();
