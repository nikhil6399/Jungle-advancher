import { RegionId, SaveData3D } from './types';

const STORAGE_KEY = 'jungle_adventure_kids_3d_v1';

export const DEFAULT_SAVE_3D: SaveData3D = {
  highScore: 0,
  bestDistance: 0,
  totalCoins: 0,
  totalBananas: 0,
  unlockedRegions: ['DEEP_GREEN_JUNGLE'],
  upgrades: {
    magnetLevel: 1,
    shieldLevel: 1,
    boostLevel: 1,
  },
  soundEnabled: true,
  musicEnabled: true,
  cameraTiltEnabled: true,
};

export function loadSave3D(): SaveData3D {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE_3D);
    const parsed = JSON.parse(raw) as Partial<SaveData3D>;

    const regions = new Set<RegionId>([
      'DEEP_GREEN_JUNGLE',
      ...(parsed.unlockedRegions ?? []),
    ]);

    return {
      highScore: Math.max(0, Number(parsed.highScore ?? 0)),
      bestDistance: Math.max(0, Number(parsed.bestDistance ?? 0)),
      totalCoins: Math.max(0, Number(parsed.totalCoins ?? 0)),
      totalBananas: Math.max(0, Number(parsed.totalBananas ?? 0)),
      unlockedRegions: Array.from(regions),
      upgrades: {
        magnetLevel: Math.max(1, Math.min(5, Number(parsed.upgrades?.magnetLevel ?? 1))),
        shieldLevel: Math.max(1, Math.min(5, Number(parsed.upgrades?.shieldLevel ?? 1))),
        boostLevel: Math.max(1, Math.min(5, Number(parsed.upgrades?.boostLevel ?? 1))),
      },
      soundEnabled: parsed.soundEnabled ?? true,
      musicEnabled: parsed.musicEnabled ?? true,
      cameraTiltEnabled: parsed.cameraTiltEnabled ?? true,
    };
  } catch {
    return structuredClone(DEFAULT_SAVE_3D);
  }
}

export function persistSave3D(data: SaveData3D): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Graceful no-op if storage unavailable
  }
}

export function resetSave3D(): SaveData3D {
  const fresh = structuredClone(DEFAULT_SAVE_3D);
  persistSave3D(fresh);
  return fresh;
}
