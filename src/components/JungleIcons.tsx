import React from 'react';

export const CoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <circle cx="16" cy="16" r="14" fill="#d97706" />
    <circle cx="15.5" cy="15.5" r="11.5" fill="#fde047" />
    <circle cx="15.5" cy="15.5" r="8" fill="none" stroke="#ca8a04" strokeWidth="2" />
    <path d="M15.5 9.5v12M12.5 13c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5-1.3 2.3-3 2.5c-1.7.2-3 1-3 2.5s1.3 2.5 3 2.5 3-1 3-2.5" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const BananaIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path
      d="M6 10c7-3 16 1 20 13-6-2-15-5-20-13z"
      fill="#facc15"
      stroke="#a16207"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <rect x="4" y="8" width="4" height="4" rx="1" fill="#713f12" />
  </svg>
);

export const JungleTitleLockup: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="flex flex-col items-center text-center select-none">
    <svg
      viewBox="0 0 420 120"
      className={compact ? 'w-64 sm:w-80 h-auto drop-shadow-lg' : 'w-72 sm:w-96 md:w-[430px] h-auto drop-shadow-xl'}
      role="img"
      aria-label="Jungle Adventure Kids"
    >
      <defs>
        <linearGradient id="woodPlank" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9a6230" />
          <stop offset="100%" stopColor="#5c3616" />
        </linearGradient>
        <linearGradient id="goldTitle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ea580c" />
        </linearGradient>
      </defs>

      {/* Decorative Jungle Leaves behind Sign */}
      <ellipse cx="46" cy="54" rx="34" ry="18" transform="rotate(-24 46 54)" fill="#15803d" />
      <ellipse cx="52" cy="48" rx="26" ry="12" transform="rotate(-14 52 48)" fill="#4ade80" />
      <ellipse cx="374" cy="54" rx="34" ry="18" transform="rotate(24 374 54)" fill="#15803d" />
      <ellipse cx="368" cy="48" rx="26" ry="12" transform="rotate(14 368 48)" fill="#4ade80" />

      {/* Wooden Signboard */}
      <rect x="40" y="20" width="340" height="82" rx="20" fill="#3f230d" />
      <rect x="44" y="16" width="332" height="78" rx="18" fill="url(#woodPlank)" stroke="#d97706" strokeWidth="3" />

      {/* Title Text */}
      <text
        x="210"
        y="55"
        textAnchor="middle"
        fill="url(#goldTitle)"
        stroke="#431407"
        strokeWidth="4"
        paintOrder="stroke"
        style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '33px', letterSpacing: '0.5px' }}
      >
        JUNGLE ADVENTURE
      </text>
      <text
        x="210"
        y="83"
        textAnchor="middle"
        fill="#bbf7d0"
        stroke="#14532d"
        strokeWidth="3.5"
        paintOrder="stroke"
        style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '21px', letterSpacing: '4px' }}
      >
        KIDS
      </text>
    </svg>
  </div>
);
