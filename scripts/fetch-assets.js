// Runs before `npm run build`. Downloads the CC0 Poly Haven textures listed in
// scripts/photo-assets.json into public/textures/, then checks each file against the md5
// that the API publishes. A failed file only logs a warning, so the build still succeeds
// and that surface keeps its procedural texture.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'textures');
const manifest = JSON.parse(await readFile(path.join(root, 'scripts', 'photo-assets.json'), 'utf8'));

// Poly Haven map keys, and the file suffix the game uses for each.
const MAPS = [
  { key: 'Diffuse', suffix: 'diff' },
  { key: 'nor_gl', suffix: 'nor_gl' },
  { key: 'Rough', suffix: 'rough' },
];

const md5 = (buffer) => createHash('md5').update(buffer).digest('hex');

async function fetchBuffer(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return Buffer.from(await res.arrayBuffer());
}

// Returns how many of the maps were saved for this set.
async function fetchSet(name, { slug, res }) {
  const meta = JSON.parse((await fetchBuffer(`https://api.polyhaven.com/files/${slug}`)).toString());
  let ready = 0;
  for (const map of MAPS) {
    const file = path.join(outDir, `${slug}_${map.suffix}_${res}.jpg`);
    try {
      const entry = meta[map.key]?.[res]?.jpg;
      if (!entry?.url || !entry?.md5) throw new Error(`no ${res} JPG for ${map.key}`);

      // Keep a file from an earlier build if its checksum still matches.
      if (existsSync(file) && md5(await readFile(file)) === entry.md5) {
        console.log(`[fetch-assets] cached ${path.basename(file)}`);
        ready++;
        continue;
      }

      const data = await fetchBuffer(entry.url);
      if (md5(data) !== entry.md5) throw new Error(`checksum mismatch for ${map.key}`);
      await writeFile(file, data);
      console.log(`[fetch-assets] saved ${path.basename(file)} (${data.length} bytes)`);
      ready++;
    } catch (error) {
      console.warn(`[fetch-assets] ${name} ${map.suffix} skipped: ${error.message}`);
    }
  }
  return ready;
}

async function main() {
  await mkdir(outDir, { recursive: true });
  let ready = 0;
  let total = 0;
  for (const [name, set] of Object.entries(manifest)) {
    total += MAPS.length;
    try {
      ready += await fetchSet(name, set);
    } catch (error) {
      console.warn(`[fetch-assets] ${name} (${set.slug}) skipped: ${error.message}. Procedural texture will be used.`);
    }
  }
  console.log(`[fetch-assets] ${ready} of ${total} texture files ready in public/textures/`);
}

main();
