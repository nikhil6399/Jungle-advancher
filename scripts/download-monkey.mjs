import { mkdir, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, resolve } from 'node:path';

const modelUrl = 'https://cdn.mint.gg/owned-artifacts/24a574f958b4280c64db58d2b553ea1a0519cba985b7c06febe1c498bb6eaff4';
const outputPath = resolve('public/models/capuchin.glb');

try {
  await access(outputPath, constants.F_OK);
  console.log('Capuchin model already bundled; skipping download.');
} catch {
  try {
    await mkdir(dirname(outputPath), { recursive: true });
    console.log('Downloading the CC0 Capuchin model for the offline game build...');
    const response = await fetch(modelUrl);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength < 100_000) throw new Error('Downloaded model file is unexpectedly small.');
    const { writeFile } = await import('node:fs/promises');
    await writeFile(outputPath, bytes);
    console.log(`Bundled Capuchin model (${bytes.byteLength} bytes).`);
  } catch (error) {
    console.warn('Could not download the optional Capuchin model. The game will use its built-in monkey fallback.', error);
  }
}
