import React, { useEffect } from 'react';
import {
  Compass,
  Music,
  Play,
  Settings,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audio } from '../game3d/audio';
import { SaveData3D } from '../game3d/types';
import { BananaIcon, CoinIcon, JungleTitleLockup } from './JungleIcons';

interface MainMenuProps {
  saveData: SaveData3D;
  onStartRun: () => void;
  onOpenRegions: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  saveData,
  onStartRun,
  onOpenRegions,
  onOpenShop,
  onOpenSettings,
  onToggleSound,
  onToggleMusic,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        audio.unlock();
        audio.playClick();
        onStartRun();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartRun]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-b from-emerald-950/45 via-transparent to-emerald-950/75 px-4 py-3 sm:px-6 sm:py-4">
      {/* Top Bar: Best Score, Coins, Bananas, Audio Toggles */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-emerald-950/80 px-3.5 py-2 text-xs font-extrabold shadow-lg sm:gap-4 sm:text-sm">
          <span className="flex items-center gap-1.5 text-lime-300 tabular-nums">
            <Trophy className="h-4 w-4 text-amber-400" />
            {saveData.highScore}
          </span>
          <span className="flex items-center gap-1 text-amber-300 tabular-nums">
            <CoinIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            {saveData.totalCoins}
          </span>
          <span className="flex items-center gap-1 text-yellow-200 tabular-nums">
            <BananaIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            {saveData.totalBananas}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={saveData.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            onClick={() => {
              audio.unlock();
              onToggleSound();
            }}
            className="game-btn flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-emerald-950/80 text-white shadow-md"
          >
            {saveData.soundEnabled ? (
              <Volume2 className="h-5 w-5" />
            ) : (
              <VolumeX className="h-5 w-5 text-rose-300" />
            )}
          </button>
          <button
            type="button"
            aria-label={saveData.musicEnabled ? 'Mute music' : 'Enable music'}
            onClick={() => {
              audio.unlock();
              onToggleMusic();
            }}
            className={`game-btn flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-emerald-950/80 shadow-md ${
              saveData.musicEnabled ? 'text-lime-300' : 'text-slate-400'
            }`}
          >
            <Music className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Center Lockup & Runner Actions */}
      <main className="mx-auto flex w-full max-w-sm flex-col items-center gap-4">
        <div className="animate-float-slow">
          <JungleTitleLockup compact />
        </div>

        <div className="flex w-full max-w-xs flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              audio.unlock();
              audio.playClick();
              onStartRun();
            }}
            className="game-btn flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 px-6 font-display text-2xl font-extrabold text-amber-950 shadow-xl whitespace-nowrap"
          >
            <Play className="h-6 w-6 fill-amber-950" />
            TAP TO RUN
          </button>

          <button
            type="button"
            onClick={() => {
              audio.unlock();
              audio.playClick();
              onOpenRegions();
            }}
            className="game-btn flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-950 bg-emerald-600 px-5 font-display text-base font-extrabold text-white shadow-lg whitespace-nowrap"
          >
            <Compass className="h-5 w-5" />
            6 Jungle Regions ({saveData.unlockedRegions.length}/6)
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                audio.unlock();
                audio.playClick();
                onOpenShop();
              }}
              className="game-btn flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border-b-4 border-amber-950 bg-amber-800/95 px-3 font-display text-sm font-bold text-amber-100 shadow-md whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              Power-Ups
            </button>

            <button
              type="button"
              onClick={() => {
                audio.unlock();
                audio.playClick();
                onOpenSettings();
              }}
              className="game-btn flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border-b-4 border-slate-950 bg-slate-800/95 px-3 font-display text-sm font-bold text-slate-100 shadow-md whitespace-nowrap"
            >
              <Settings className="h-4 w-4" />
              Settings
            </button>
          </div>
        </div>
      </main>

      <footer className="pb-1 text-center text-xs font-semibold text-emerald-100">
        Swipe Left / Right to Switch Lanes · Swipe Up to Jump · Swipe Down to Slide
      </footer>
    </div>
  );
};
