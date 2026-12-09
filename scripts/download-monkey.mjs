import { mkdir, access, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, resolve } from 'node:path';

const animatedPath = resolve('public/models/capuchin-animated.glb');
const staticPath = resolve('public/models/capuchin.glb');
const pageUrl = 'https://vinish.dev/free-3d-models/monkeys-and-apes';
const staticUrl = 'https://cdn.mint.gg/owned-artifacts/24a574f958b4280c64db58d2b553ea1a0519cba985b7c06febe1c498bb6eaff4';

async function exists(path) {
  try { await access(path, constants.F_OK); return true; } catch { return false; }
}

function readGlbJson(bytes) {
  if (bytes.byteLength < 20 || bytes[0] !== 0x67 || bytes[1] !== 0x6c ||
      bytes[2] !== 0x54 || bytes[3] !== 0x46) return null;
  const jsonLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true);
  const jsonStart = 20;
  if (jsonLength <= 0 || jsonStart + jsonLength > bytes.byteLength) return null;
  try {
    return JSON.parse(new TextDecoder().decode(bytes.subarray(jsonStart, jsonStart + jsonLength)));
  } catch {
    return null;
  }
}

async function saveGlb(url, path, label, requireAnimation = false) {
  const response = await fetch(url, { redirect: 'follow' });
  if (!response.ok) throw new Error(`${label}: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const gltfJson = readGlbJson(bytes);
  if (bytes.byteLength < 100_000 || !gltfJson) throw new Error(`${label}: response is not a valid GLB file`);
  if (requireAnimation) {
    const clips = (gltfJson.animations ?? []).map((clip) => String(clip.name ?? '').toLowerCase());
    if (!clips.some((name) => name.includes('run') || name.includes('walk')) ||
        !clips.some((name) => name.includes('idle'))) {
      throw new Error(`${label}: expected Idle and Run/Walk clips were not found`);
    }
  }
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
  console.log(`Bundled ${label} (${bytes.byteLength} bytes).`);
}

async function discoverAnimatedCapuchinUrl() {
  // An explicit URL is useful if the asset host changes its page markup.
  if (process.env.MONKEY_ANIMATED_MODEL_URL) return process.env.MONKEY_ANIMATED_MODEL_URL;

  const response = await fetch(pageUrl, {
    headers: { 'user-agent': 'JungleAdventureGame asset downloader' },
    redirect: 'follow',
  });
  if (!response.ok) throw new Error(`Monkey model catalogue: HTTP ${response.status}`);
  let html = await response.text();
  html = html.replaceAll('\\/', '/').replaceAll('&amp;', '&');

  const lowerHtml = html.toLowerCase();
  const capuchinMatches = [...lowerHtml.matchAll(/capuchin monkey/g)].map((match) => match.index ?? 0);
  const nearby = capuchinMatches.length
    ? capuchinMatches.map((index) => html.slice(Math.max(0, index - 2500), index + 5000)).join('\\n')
    : html;

  const rawCandidates = [
    ...nearby.matchAll(/(?:https?:)?\/\/[^"'<>\s]+?\.glb(?:\?[^"'<>\s]*)?/gi),
    ...nearby.matchAll(/(?:href|src|data-[a-z-]+)=[\"']([^\"']+\.glb(?:\?[^\"']*)?)[\"']/gi),
  ];
  const candidates = [...new Set(rawCandidates.map((match) => {
    const value = match[1] ?? match[0];
    return new URL(value.startsWith('//') ? `https:${value}` : value, pageUrl).href;
  }))];

  // Prefer a file whose URL identifies Capuchin; otherwise try catalogue GLBs
  // found in the Capuchin card's nearby markup, validating the downloaded bytes.
  candidates.sort((a, b) => Number(b.toLowerCase().includes('capuchin')) - Number(a.toLowerCase().includes('capuchin')));
  if (!candidates.length) throw new Error('Could not find a GLB download link in the Capuchin model card.');
  return candidates;
}

if (!(await exists(animatedPath))) {
  try {
    console.log('Finding the animated Capuchin GLB (Idle/Walk/Run)...');
    const discovered = await discoverAnimatedCapuchinUrl();
    const urls = Array.isArray(discovered) ? discovered : [discovered];
    let downloaded = false;
    for (const url of urls) {
      try {
        await saveGlb(url, animatedPath, 'animated Capuchin model', true);
        downloaded = true;
        break;
      } catch (error) {
        console.warn('Skipping candidate model URL:', error.message);
      }
    }
    if (!downloaded) throw new Error('No candidate URL returned a valid animated GLB.');
  } catch (error) {
    console.warn('Animated Capuchin was not bundled; the game will try the existing static model.', error);
  }
} else {
  console.log('Animated Capuchin already bundled; skipping download.');
}

if (!(await exists(staticPath))) {
  try {
    await saveGlb(staticUrl, staticPath, 'CC0 static Capuchin fallback');
  } catch (error) {
    console.warn('Static fallback could not be downloaded. The built-in monkey will remain available.', error);
  }
} else {
  console.log('Static Capuchin fallback already bundled; skipping download.');
}
