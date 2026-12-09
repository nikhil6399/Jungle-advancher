import React, { useEffect, useState } from 'react';
import { Heart, Magnet, Pause, Shield, Zap } from 'lucide-react';
import { audio } from '../game3d/audio';
import { HudSnapshot3D } from '../game3d/types';
import { BananaIcon, CoinIcon } from './JungleIcons';

interface GameHUDProps {
  hud: HudSnapshot3D;
  runKey: number;
  onPause: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({ hud, runKey, onPause }) => {
  const [showSwipeHint, setShowSwipeHint] = useState(true);

  useEffect(() => {
    setShowSwipeHint(true);
    const t = window.setTimeout(() => setShowSwipeHint(false), 3200);
    return () => window.clearTimeout(t);
  }, [runKey]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-2 px-3 pt-2.5 sm:px-5 sm:pt-3">
      {/* Minimal Top Edge Bar (No backdrop-filter over WebGL, no bottom buttons) */}
      <div className="flex items-start justify-between gap-2">
        {/* Left: Pause + Hearts + Region */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Pause Game"
            onClick={() => {
              audio.playClick();
              onPause();
            }}
            className="game-btn pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-emerald-950/85 text-white shadow-md"
          >
            <Pause className="h-5 w-5" />
          </button>

          <div className="flex flex-col rounded-xl border border-white/15 bg-emerald-950/80 px-3 py-1.5 shadow-md">
            <div className="flex items-center gap-1">
              {Array.from({ length: hud.maxHearts }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`h-4 w-4 sm:h-5 sm:w-5 ${
                    idx < hud.hearts
                      ? 'fill-rose-500 text-rose-500'
                      : 'fill-slate-800 text-slate-600'
                  }`}
                />
              ))}
              <span className="ml-1.5 text-xs font-bold text-emerald-100 sm:text-sm whitespace-nowrap">
                {hud.regionName}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Distance, Score, Coins, Bananas */}
        <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-emerald-950/80 px-3 py-2 text-xs font-extrabold shadow-md sm:gap-3.5 sm:text-sm">
          <span className="text-lime-300 tabular-nums">{hud.distance}m</span>
          <span className="hidden text-white tabular-nums sm:inline">
            {hud.score} pts
          </span>
          <span className="flex items-center gap-1 text-amber-300 tabular-nums">
            <CoinIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            {hud.coins}
          </span>
          <span className="flex items-center gap-1 text-yellow-200 tabular-nums">
            <BananaIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            {hud.bananas}
          </span>
        </div>
      </div>

      {/* Top-Center Active Power-ups & Banners */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {hud.activePowerUps.magnetRemaining > 0 && (
            <span className="flex items-center gap-1 rounded-lg bg-pink-600/90 px-2.5 py-1 text-xs font-extrabold text-white shadow tabular-nums">
              <Magnet className="h-3.5 w-3.5" />
              {hud.activePowerUps.magnetRemaining}s
            </span>
          )}
          {hud.activePowerUps.shieldActive && (
            <span className="flex items-center gap-1 rounded-lg bg-emerald-600/90 px-2.5 py-1 text-xs font-extrabold text-white shadow">
              <Shield className="h-3.5 w-3.5" />
              Shield
            </span>
          )}
          {hud.activePowerUps.boostRemaining > 0 && (
            <span className="flex items-center gap-1 rounded-lg bg-amber-500/95 px-2.5 py-1 text-xs font-extrabold text-amber-950 shadow tabular-nums">
              <Zap className="h-3.5 w-3.5" />
              {hud.activePowerUps.boostRemaining}s
            </span>
          )}
        </div>

        {hud.bannerText && (
          <div className="rounded-xl border border-amber-300/40 bg-emerald-950/90 px-4 py-1.5 text-center font-display text-xs font-extrabold text-amber-200 shadow-lg sm:text-sm">
            {hud.bannerText}
          </div>
        )}

        {hud.turnPrompt === 'BRANCH' && !hud.bannerText && (
          <div className="rounded-xl border border-amber-300/40 bg-amber-950/85 px-3.5 py-1 text-xs font-extrabold text-amber-200 shadow">
            Swipe Left for Secret Golden Banana Trail!
          </div>
        )}

        {showSwipeHint && !hud.bannerText && (
          <div className="rounded-xl border border-white/15 bg-slate-950/75 px-4 py-1.5 text-center text-xs font-bold text-white shadow">
            Swipe Left / Right · Up to Jump · Down to Slide
          </div>
        )}
      </div>
    </div>
  );
};
