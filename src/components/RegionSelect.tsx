import React from 'react';
import { ArrowLeft, Lock, Play } from 'lucide-react';
import { audio } from '../game3d/audio';
import { RegionId, SaveData3D } from '../game3d/types';
import { REGION_ORDER, REGION_THEMES } from '../game3d/worldMap';
import { CoinIcon } from './JungleIcons';

interface RegionSelectProps {
  saveData: SaveData3D;
  onSelectRegion: (region: RegionId) => void;
  onUnlockWithCoins: (region: RegionId, cost: number) => void;
  onBack: () => void;
}

const UNLOCK_COSTS: Record<RegionId, number> = {
  DEEP_GREEN_JUNGLE: 0,
  WATERFALL_VALLEY: 15,
  ANCIENT_BRIDGE: 30,
  MYSTERY_CAVE: 50,
  ANCIENT_TEMPLE: 75,
  GOLDEN_VALLEY: 100,
};

export const RegionSelect: React.FC<RegionSelectProps> = ({
  saveData,
  onSelectRegion,
  onUnlockWithCoins,
  onBack,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-gradient-to-b from-[#113d26] via-[#0c2d1b] to-[#061a10] text-white">
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-emerald-950/70 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => {
            audio.playClick();
            onBack();
          }}
          className="game-btn flex min-h-[42px] items-center gap-2 rounded-xl border border-white/20 bg-emerald-900/80 px-3.5 text-sm font-bold text-white whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          Menu
        </button>

        <h1 className="font-display text-lg font-extrabold text-amber-300 sm:text-2xl">
          6 Connected Regions
        </h1>

        <div className="flex items-center gap-1.5 text-sm font-extrabold text-amber-300 tabular-nums">
          <CoinIcon className="h-5 w-5" />
          {saveData.totalCoins}
        </div>
      </header>

      <div className="touch-scroll-y flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto grid max-w-3xl gap-3.5 sm:grid-cols-2">
          {REGION_ORDER.map((regId) => {
            const theme = REGION_THEMES[regId];
            const unlocked = saveData.unlockedRegions.includes(regId);
            const cost = UNLOCK_COSTS[regId];
            const canAfford = saveData.totalCoins >= cost;

            return (
              <div
                key={regId}
                className={`flex flex-col justify-between gap-3 rounded-2xl border-2 p-4 ${
                  unlocked
                    ? 'border-amber-300/40 bg-emerald-900/65 shadow-lg'
                    : 'border-white/10 bg-slate-900/65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: theme.accentCss }}
                      />
                      <h2 className="font-display text-base font-extrabold text-white">
                        {theme.index}. {theme.name}
                      </h2>
                    </div>
                    <span className="text-xs font-bold text-emerald-300/90 tabular-nums">
                      {theme.startDistance}m+
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-emerald-100/80">{theme.subtitle}</p>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      audio.unlock();
                      audio.playClick();
                      onSelectRegion(regId);
                    }}
                    className="game-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-amber-500 px-4 font-display text-sm font-extrabold text-amber-950"
                  >
                    <Play className="h-4 w-4 fill-amber-950" />
                    Start From Here
                  </button>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                      <Lock className="h-3.5 w-3.5" />
                      Reach in run or unlock:
                    </span>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        if (!canAfford) return;
                        audio.playCheckpoint();
                        onUnlockWithCoins(regId, cost);
                      }}
                      className={`game-btn flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold whitespace-nowrap ${
                        canAfford
                          ? 'bg-amber-400 text-amber-950'
                          : 'cursor-not-allowed bg-slate-800 text-slate-400'
                      }`}
                    >
                      <CoinIcon className="h-4 w-4" />
                      {cost}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
