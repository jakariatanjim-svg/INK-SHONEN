import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
const assetOutput = path.join(output, 'assets');
const read = (file) => readFile(path.join(root, file), 'utf8');
const fingerprint = (content) => createHash('sha256').update(content).digest('hex').slice(0, 16);

async function emitAsset(name, extension, content) {
  const filename = `${name}-${fingerprint(content)}.${extension}`;
  await writeFile(path.join(assetOutput, filename), content);
  return filename;
}

async function build() {
  const sources = JSON.parse(await read('src/sources.json'));
  const [template, scripts, styles, materials, models] = await Promise.all([
    read('index.html'),
    Promise.all(sources.scripts.map(read)),
    Promise.all(sources.styles.map(read)),
    read(sources.materials).then(JSON.parse),
    Promise.all(sources.models.map(async (file) => JSON.parse(await read(file)))),
  ]);

  // Read every input before replacing the previous output.
  await rm(output, { recursive: true, force: true });
  await mkdir(assetOutput, { recursive: true });
  await cp(path.join(root, 'public'), output, { recursive: true });

  const modelFile = await emitAsset(
    'vehicles',
    'js',
    `export default ${JSON.stringify({ mats: materials, v: models })};\n`,
  );

  // The existing systems share bindings and forward-declared functions. Keep
  // them in one function scope, in manifest order, without runtime loaders.
  // The wrapper also preserves script-style function redeclarations while
  // keeping game state out of the global scope of the surrounding page.
  const gameSource = scripts.map((source, index) => (
    `\n// Source: ${sources.scripts[index]}\n${source}`
  )).join('\n');
  const gameFile = await emitAsset(
    'game',
    'js',
    `import GD from './${modelFile}';\n\n(function startGame() {\n"use strict";\n${gameSource}\n})();\n`,
  );
  const styleFile = await emitAsset('game', 'css', styles.join('\n'));
  const html = template
    .replaceAll('__GAME_STYLES__', `./assets/${styleFile}`)
    .replaceAll('__GAME_SCRIPT__', `./assets/${gameFile}`);

  await writeFile(path.join(output, 'index.html'), html);
  console.log('Website files written to dist/.');
}

build().catch((error) => {
  console.error(`Build failed: ${error.message}`);
  process.exitCode = 1;
});
