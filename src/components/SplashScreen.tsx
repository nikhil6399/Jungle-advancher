import React, { useEffect, useState } from 'react';
import { JungleTitleLockup } from './JungleIcons';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const t1 = window.setTimeout(() => setProgress(64), 250);
    const t2 = window.setTimeout(() => setProgress(100), 680);
    const t3 = window.setTimeout(onFinish, 1200);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') onFinish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('keydown', onKey);
    };
  }, [onFinish]);

  return (
    <div
      onClick={onFinish}
      className="fixed inset-0 z-30 flex cursor-pointer flex-col items-center justify-center bg-emerald-950/65 px-4"
    >
      <div className="flex flex-col items-center gap-6 animate-float-slow">
        <JungleTitleLockup />
        <div className="flex w-60 flex-col items-center gap-2 sm:w-72">
          <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-amber-200/70 bg-emerald-950/80 p-0.5 shadow-lg">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-lime-400 transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs font-semibold tracking-wide text-amber-100">
            Tap anywhere to enter the jungle
          </p>
        </div>
      </div>
    </div>
  );
};
