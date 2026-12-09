import { useCallback, useEffect, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { MainMenu } from './components/MainMenu';
import {
  GameOverModal,
  PauseModal,
  SettingsScreen,
  ShopScreen,
} from './components/Overlays';
import { RegionSelect } from './components/RegionSelect';
import { RunnerCanvas } from './components/RunnerCanvas';
import { SplashScreen } from './components/SplashScreen';
import { audio } from './game3d/audio';
import { loadSave3D, persistSave3D, resetSave3D } from './game3d/storage';
import {
  GameScreen,
  HudSnapshot3D,
  RegionId,
  RunSummary3D,
  SaveData3D,
} from './game3d/types';

export default function App() {
  const [saveData, setSaveData] = useState<SaveData3D>(() => {
    const loaded = loadSave3D();
    audio.setPreferences(loaded.soundEnabled, loaded.musicEnabled);
    return loaded;
  });

  const [screen, setScreen] = useState<GameScreen>('SPLASH');
  const [startRegion, setStartRegion] = useState<RegionId>('DEEP_GREEN_JUNGLE');
  const [runKey, setRunKey] = useState<number>(1);
  const [runSummary, setRunSummary] = useState<RunSummary3D | null>(null);

  const [hud, setHud] = useState<HudSnapshot3D>({
    score: 0,
    distance: 0,
    coins: 0,
    bananas: 0,
    hearts: 3,
    maxHearts: 3,
    regionId: 'DEEP_GREEN_JUNGLE',
    regionName: 'Deep Green Jungle',
    speedKmh: 35,
    activePowerUps: {
      magnetRemaining: 0,
      shieldActive: false,
      boostRemaining: 0,
    },
    turnPrompt: null,
    bannerText: null,
    lap: 1,
  });

  useEffect(() => {
    audio.setGameplayMusicActive(screen === 'PLAYING');
  }, [screen]);

  const updateSave = useCallback((updater: (prev: SaveData3D) => SaveData3D) => {
    setSaveData((prev) => {
      const next = updater(prev);
      persistSave3D(next);
      return next;
    });
  }, []);

  const toggleSound = useCallback(() => {
    updateSave((prev) => {
      const nextSound = !prev.soundEnabled;
      audio.setPreferences(nextSound, prev.musicEnabled);
      if (nextSound) audio.playClick();
      return { ...prev, soundEnabled: nextSound };
    });
  }, [updateSave]);

  const toggleMusic = useCallback(() => {
    updateSave((prev) => {
      const nextMusic = !prev.musicEnabled;
      audio.setPreferences(prev.soundEnabled, nextMusic);
      return { ...prev, musicEnabled: nextMusic };
    });
  }, [updateSave]);

  const startRun = useCallback((region: RegionId) => {
    setStartRegion(region);
    setRunSummary(null);
    setRunKey((k) => k + 1);
    setScreen('PLAYING');
  }, []);

  const isMenuPreview =
    screen === 'SPLASH' ||
    screen === 'MAIN_MENU' ||
    screen === 'REGION_SELECT' ||
    screen === 'SHOP' ||
    screen === 'SETTINGS';

  const isPaused = screen === 'PAUSED' || screen === 'GAME_OVER';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b2e1d]">
      {/* Persistent Full-Screen 3D Third-Person Jungle Runner Viewport */}
      <RunnerCanvas
        menuPreview={isMenuPreview}
        startRegion={startRegion}
        runKey={runKey}
        paused={isPaused}
        saveData={saveData}
        onHudUpdate={setHud}
        onGameOver={(summary) => {
          setRunSummary(summary);
          setScreen('GAME_OVER');
        }}
        onSaveChange={updateSave}
        onPauseRequest={() => {
          setScreen((prev) =>
            prev === 'PLAYING' ? 'PAUSED' : prev === 'PAUSED' ? 'PLAYING' : prev
          );
        }}
      />

      {screen === 'SPLASH' && (
        <SplashScreen onFinish={() => setScreen('MAIN_MENU')} />
      )}

      {screen === 'MAIN_MENU' && (
        <MainMenu
          saveData={saveData}
          onStartRun={() => startRun('DEEP_GREEN_JUNGLE')}
          onOpenRegions={() => setScreen('REGION_SELECT')}
          onOpenShop={() => setScreen('SHOP')}
          onOpenSettings={() => setScreen('SETTINGS')}
          onToggleSound={toggleSound}
          onToggleMusic={toggleMusic}
        />
      )}

      {screen === 'REGION_SELECT' && (
        <RegionSelect
          saveData={saveData}
          onSelectRegion={(reg) => startRun(reg)}
          onUnlockWithCoins={(reg, cost) =>
            updateSave((prev) => ({
              ...prev,
              totalCoins: Math.max(0, prev.totalCoins - cost),
              unlockedRegions: Array.from(new Set([...prev.unlockedRegions, reg])),
            }))
          }
          onBack={() => setScreen('MAIN_MENU')}
        />
      )}

      {screen === 'SHOP' && (
        <ShopScreen
          saveData={saveData}
          onUpgrade={(key, cost) =>
            updateSave((prev) => ({
              ...prev,
              totalCoins: Math.max(0, prev.totalCoins - cost),
              upgrades: {
                ...prev.upgrades,
                [key]: Math.min(5, prev.upgrades[key] + 1),
              },
            }))
          }
          onBack={() => setScreen('MAIN_MENU')}
        />
      )}

      {screen === 'SETTINGS' && (
        <SettingsScreen
          saveData={saveData}
          onToggleSound={toggleSound}
          onToggleMusic={toggleMusic}
          onToggleCameraTilt={() =>
            updateSave((prev) => ({
              ...prev,
              cameraTiltEnabled: !prev.cameraTiltEnabled,
            }))
          }
          onResetProgress={() => {
            const fresh = resetSave3D();
            setSaveData(fresh);
            audio.setPreferences(fresh.soundEnabled, fresh.musicEnabled);
          }}
          onBack={() => setScreen('MAIN_MENU')}
        />
      )}

      {(screen === 'PLAYING' || screen === 'PAUSED' || screen === 'GAME_OVER') && (
        <GameHUD hud={hud} runKey={runKey} onPause={() => setScreen('PAUSED')} />
      )}

      {screen === 'PAUSED' && (
        <PauseModal
          soundEnabled={saveData.soundEnabled}
          musicEnabled={saveData.musicEnabled}
          onResume={() => setScreen('PLAYING')}
          onRestart={() => startRun(startRegion)}
          onToggleSound={toggleSound}
          onToggleMusic={toggleMusic}
          onMainMenu={() => setScreen('MAIN_MENU')}
        />
      )}

      {screen === 'GAME_OVER' && runSummary && (
        <GameOverModal
          summary={runSummary}
          onRetry={() => startRun(startRegion)}
          onMenu={() => setScreen('MAIN_MENU')}
        />
      )}
    </div>
  );
}
