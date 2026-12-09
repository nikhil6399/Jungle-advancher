import React, { useState } from 'react';
import {
  ArrowLeft,
  Magnet,
  Music,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { audio } from '../game3d/audio';
import { RunSummary3D, SaveData3D } from '../game3d/types';
import { BananaIcon, CoinIcon } from './JungleIcons';

interface PauseModalProps {
  soundEnabled: boolean;
  musicEnabled: boolean;
  onResume: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onMainMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  soundEnabled,
  musicEnabled,
  onResume,
  onRestart,
  onToggleSound,
  onToggleMusic,
  onMainMenu,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
    <div className="w-full max-w-sm rounded-3xl border-2 border-amber-300/40 bg-gradient-to-b from-[#174d31] to-[#0d2f1d] p-6 text-white shadow-2xl">
      <h2 className="text-center font-display text-2xl font-extrabold text-amber-300">
        Run Paused
      </h2>

      <div className="mt-5 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => {
            audio.playClick();
            onResume();
          }}
          className="game-btn flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-amber-500 px-5 font-display text-lg font-extrabold text-amber-950"
        >
          <Play className="h-5 w-5 fill-amber-950" />
          Resume Run
        </button>

        <button
          type="button"
          onClick={() => {
            audio.playClick();
            onRestart();
          }}
          className="game-btn flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border-b-4 border-emerald-950 bg-emerald-700 px-5 font-display text-base font-bold text-white"
        >
          <RotateCcw className="h-4 w-4" />
          Restart Run
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onToggleSound}
            className="game-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-emerald-950/80 px-3 text-sm font-bold"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-lime-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-rose-300" />
            )}
            SFX {soundEnabled ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={onToggleMusic}
            className="game-btn flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-emerald-950/80 px-3 text-sm font-bold"
          >
            <Music className={`h-4 w-4 ${musicEnabled ? 'text-lime-300' : 'text-slate-400'}`} />
            Music {musicEnabled ? 'On' : 'Off'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            audio.playClick();
            onMainMenu();
          }}
          className="game-btn flex min-h-[44px] items-center justify-center rounded-2xl border border-white/15 bg-slate-900/80 px-5 text-sm font-bold text-slate-200"
        >
          Main Menu
        </button>
      </div>
    </div>
  </div>
);

interface GameOverModalProps {
  summary: RunSummary3D;
  onRetry: () => void;
  onMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  summary,
  onRetry,
  onMenu,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
    <div className="w-full max-w-md rounded-3xl border-2 border-amber-300/50 bg-gradient-to-b from-[#1a5636] to-[#0c2d1b] p-6 text-center text-white shadow-2xl">
      <h2 className="font-display text-2xl font-extrabold text-amber-300 sm:text-3xl">
        Great Jungle Run!
      </h2>
      <p className="mt-1 text-sm font-semibold text-emerald-200">
        Reached {summary.regionReached}
      </p>

      {summary.isNewHighScore && (
        <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-lime-300">
          <Trophy className="h-4 w-4" />
          New High Score!
        </div>
      )}

      {summary.newlyUnlockedRegion && (
        <p className="mt-1.5 text-xs font-bold text-amber-200">
          Unlocked Region: {summary.newlyUnlockedRegion}!
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-emerald-950/75 p-3.5">
        <div className="flex flex-col items-center">
          <span className="text-[11px] font-semibold text-emerald-300">Score</span>
          <span className="font-display text-xl font-extrabold tabular-nums text-white">
            {summary.score}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[11px] font-semibold text-emerald-300">Distance</span>
          <span className="font-display text-xl font-extrabold tabular-nums text-lime-300">
            {summary.distance}m
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[11px] font-semibold text-emerald-300">Coins</span>
          <span className="flex items-center gap-1 font-display text-lg font-extrabold tabular-nums text-amber-300">
            <CoinIcon className="h-4 w-4" />
            +{summary.coins}
          </span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[11px] font-semibold text-emerald-300">Bananas</span>
          <span className="flex items-center gap-1 font-display text-lg font-extrabold tabular-nums text-yellow-200">
            <BananaIcon className="h-4 w-4" />
            +{summary.bananas}
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={() => {
            audio.playClick();
            onRetry();
          }}
          className="game-btn flex min-h-[50px] items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-gradient-to-b from-amber-300 to-orange-500 px-5 font-display text-lg font-extrabold text-amber-950"
        >
          <RotateCcw className="h-5 w-5" />
          Run Again
        </button>
        <button
          type="button"
          onClick={() => {
            audio.playClick();
            onMenu();
          }}
          className="game-btn flex min-h-[44px] items-center justify-center rounded-2xl border border-white/20 bg-slate-900/80 px-5 text-sm font-bold text-slate-200"
        >
          Main Menu
        </button>
      </div>
    </div>
  </div>
);

interface ShopScreenProps {
  saveData: SaveData3D;
  onUpgrade: (key: 'magnetLevel' | 'shieldLevel' | 'boostLevel', cost: number) => void;
  onBack: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  saveData,
  onUpgrade,
  onBack,
}) => {
  const items = [
    {
      key: 'magnetLevel' as const,
      title: 'Banana Magnet',
      desc: 'Pulls nearby coins and bananas right to your monkey.',
      icon: <Magnet className="h-6 w-6 text-pink-400" />,
      level: saveData.upgrades.magnetLevel,
    },
    {
      key: 'shieldLevel' as const,
      title: 'Jungle Shield',
      desc: 'Absorbs obstacle hits and protects your hearts.',
      icon: <Shield className="h-6 w-6 text-emerald-400" />,
      level: saveData.upgrades.shieldLevel,
    },
    {
      key: 'boostLevel' as const,
      title: 'Turbo Jungle Dash',
      desc: 'Blasts forward invincibly with a speed boost.',
      icon: <Zap className="h-6 w-6 text-amber-400" />,
      level: saveData.upgrades.boostLevel,
    },
  ];

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-gradient-to-b from-[#12452b] via-[#0e3621] to-[#082215] text-white">
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-emerald-950/60 px-4 py-3 sm:px-6">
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

        <h1 className="flex items-center gap-2 font-display text-lg font-extrabold text-amber-300 sm:text-xl">
          <Sparkles className="h-5 w-5" />
          Power-Up Upgrades
        </h1>

        <div className="flex items-center gap-1.5 text-sm font-extrabold text-amber-300 tabular-nums">
          <CoinIcon className="h-5 w-5" />
          {saveData.totalCoins}
        </div>
      </header>

      <div className="touch-scroll-y flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto flex max-w-lg flex-col gap-4">
          {items.map((item) => {
            const maxed = item.level >= 5;
            const cost = item.level * 20;
            const canBuy = !maxed && saveData.totalCoins >= cost;

            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-emerald-950/70 p-4 shadow-lg"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-900/90 border border-white/10">
                    {item.icon}
                  </div>
                  <div>
                    <h2 className="font-display text-base font-extrabold text-white">
                      {item.title} · Lv.{item.level}/5
                    </h2>
                    <p className="mt-0.5 text-xs text-emerald-200/80">{item.desc}</p>
                    <div className="mt-2 flex gap-1">
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <span
                          key={lv}
                          className={`h-2 w-6 rounded-full ${
                            lv <= item.level ? 'bg-amber-400' : 'bg-emerald-900'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {maxed ? (
                  <span className="shrink-0 text-xs font-extrabold text-lime-300">
                    MAXED
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => {
                      if (!canBuy) return;
                      audio.playPowerUp();
                      onUpgrade(item.key, cost);
                    }}
                    className={`game-btn flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold whitespace-nowrap ${
                      canBuy
                        ? 'bg-amber-400 text-amber-950'
                        : 'cursor-not-allowed bg-slate-800 text-slate-400'
                    }`}
                  >
                    <CoinIcon className="h-4 w-4" />
                    {cost}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface SettingsScreenProps {
  saveData: SaveData3D;
  onToggleSound: () => void;
  onToggleMusic: () => void;
  onToggleCameraTilt: () => void;
  onResetProgress: () => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  saveData,
  onToggleSound,
  onToggleMusic,
  onToggleCameraTilt,
  onResetProgress,
  onBack,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-gradient-to-b from-[#12452b] via-[#0e3621] to-[#082215] text-white">
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-emerald-950/60 px-4 py-3 sm:px-6">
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
        <h1 className="font-display text-xl font-extrabold text-amber-300">Settings</h1>
        <div className="w-16" />
      </header>

      <div className="touch-scroll-y flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto flex max-w-md flex-col gap-4">
          <div className="rounded-2xl border border-white/15 bg-emerald-950/65 p-4">
            <h2 className="font-display text-base font-bold text-emerald-200">
              Audio & Camera
            </h2>
            <div className="mt-3 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Sound Effects</span>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className={`game-btn min-h-[40px] rounded-xl px-4 text-sm font-bold ${
                    saveData.soundEnabled
                      ? 'bg-emerald-500 text-emerald-950'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {saveData.soundEnabled ? 'Enabled' : 'Muted'}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Jungle Runner Music</span>
                <button
                  type="button"
                  onClick={onToggleMusic}
                  className={`game-btn min-h-[40px] rounded-xl px-4 text-sm font-bold ${
                    saveData.musicEnabled
                      ? 'bg-emerald-500 text-emerald-950'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {saveData.musicEnabled ? 'Enabled' : 'Muted'}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Dynamic Camera Tilt</span>
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    onToggleCameraTilt();
                  }}
                  className={`game-btn min-h-[40px] rounded-xl px-4 text-sm font-bold ${
                    saveData.cameraTiltEnabled
                      ? 'bg-emerald-500 text-emerald-950'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {saveData.cameraTiltEnabled ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-emerald-950/65 p-4">
            <h2 className="font-display text-base font-bold text-emerald-200">
              Swipe Controls
            </h2>
            <p className="mt-1 text-xs text-emerald-100/80">
              Pure full-screen touch swipes: Swipe Left or Right to change lanes, Swipe Up to jump, Swipe Down to slide. Desktop keyboards also support Arrow keys or WASD.
            </p>
          </div>

          <div className="rounded-2xl border border-rose-400/25 bg-rose-950/30 p-4">
            <h2 className="font-display text-base font-bold text-rose-200">
              Saved Progress
            </h2>
            <p className="mt-1 text-xs text-rose-100/75">
              High scores, unlocked regions, coins, and power-up upgrades are saved offline on this device.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  audio.playClick();
                  setConfirmReset(true);
                }}
                className="game-btn mt-3 flex min-h-[42px] items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-900/60 px-4 text-sm font-bold text-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                Reset Progress
              </button>
            ) : (
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audio.playClick();
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="game-btn min-h-[42px] rounded-xl bg-rose-600 px-4 text-sm font-extrabold text-white"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="game-btn min-h-[42px] rounded-xl bg-slate-800 px-4 text-sm font-bold text-slate-200"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
