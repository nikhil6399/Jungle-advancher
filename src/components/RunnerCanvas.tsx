import React, { useEffect, useRef } from 'react';
import { audio } from '../game3d/audio';
import { JungleRunnerEngine3D } from '../game3d/runnerEngine';
import {
  HudSnapshot3D,
  RegionId,
  RunSummary3D,
  SaveData3D,
  SwipeDirection,
} from '../game3d/types';

interface RunnerCanvasProps {
  menuPreview: boolean;
  startRegion: RegionId;
  runKey: number;
  paused: boolean;
  saveData: SaveData3D;
  onHudUpdate: (hud: HudSnapshot3D) => void;
  onGameOver: (summary: RunSummary3D) => void;
  onSaveChange: (updater: (prev: SaveData3D) => SaveData3D) => void;
  onPauseRequest: () => void;
}

const SWIPE_THRESHOLD_PX = 26;

export const RunnerCanvas: React.FC<RunnerCanvasProps> = ({
  menuPreview,
  startRegion,
  runKey,
  paused,
  saveData,
  onHudUpdate,
  onGameOver,
  onSaveChange,
  onPauseRequest,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<JungleRunnerEngine3D | null>(null);

  const callbacksRef = useRef({
    onHudUpdate,
    onGameOver,
    onSaveChange,
    onPauseRequest,
  });
  callbacksRef.current = {
    onHudUpdate,
    onGameOver,
    onSaveChange,
    onPauseRequest,
  };

  // Create Three.js runner engine once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const engine = new JungleRunnerEngine3D(mount, saveData, {
      onHudUpdate: (h) => callbacksRef.current.onHudUpdate(h),
      onGameOver: (s) => callbacksRef.current.onGameOver(s),
      onSaveChange: (u) => callbacksRef.current.onSaveChange(u),
    });
    engineRef.current = engine;

    const handleResize = () => {
      if (!mount) return;
      engine.resize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(mount);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', handleResize);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync save snapshot
  useEffect(() => {
    engineRef.current?.syncSave(saveData);
  }, [saveData]);

  // Sync pause state
  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  // Reset run when runKey / mode / startRegion changes
  useEffect(() => {
    engineRef.current?.resetRun(startRegion, menuPreview);
  }, [runKey, menuPreview, startRegion]);

  // Full-Screen Touch & Mouse Drag Swipe Gesture Detector (ZERO on-screen buttons!)
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let gestureTriggered = false;

    const triggerSwipe = (dir: SwipeDirection) => {
      audio.unlock();
      engineRef.current?.handleSwipe(dir);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (menuPreview || paused) return;
      audio.unlock();
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      gestureTriggered = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== activePointerId || gestureTriggered) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absX < SWIPE_THRESHOLD_PX && absY < SWIPE_THRESHOLD_PX) return;

      gestureTriggered = true;
      if (absX > absY) {
        triggerSwipe(dx > 0 ? 'RIGHT' : 'LEFT');
      } else {
        triggerSwipe(dy < 0 ? 'UP' : 'DOWN');
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (e.pointerId === activePointerId) {
        activePointerId = null;
        gestureTriggered = false;
      }
    };

    // Prevent browser scroll/pinch zoom during active swipe gameplay
    const onTouchMovePrevent = (e: TouchEvent) => {
      if (!menuPreview && !paused) {
        e.preventDefault();
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    el.addEventListener('touchmove', onTouchMovePrevent, { passive: false });

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
      el.removeEventListener('touchmove', onTouchMovePrevent);
    };
  }, [menuPreview, paused]);

  // Keyboard support for desktop testing & play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (menuPreview) return;
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (!e.repeat) callbacksRef.current.onPauseRequest();
        return;
      }
      if (paused || e.repeat) return;

      audio.unlock();
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        engineRef.current?.handleSwipe('LEFT');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        engineRef.current?.handleSwipe('RIGHT');
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        engineRef.current?.handleSwipe('UP');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        engineRef.current?.handleSwipe('DOWN');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuPreview, paused]);

  return (
    <div
      ref={mountRef}
      className="relative h-full w-full overflow-hidden touch-none select-none"
    />
  );
};
