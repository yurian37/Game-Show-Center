import React, { useEffect, useRef, useState } from 'react';

const MODE_THEMES = {
  '1vs1': {
    primary: '#6366f1',
    light: '#a5b4fc',
    glow: 'rgba(99, 102, 241, 0.35)',
    label: '1 VS 1',
  },
  team: {
    primary: '#10b981',
    light: '#6ee7b7',
    glow: 'rgba(16, 185, 129, 0.35)',
    label: 'TEAMS',
  },
  freeforall: {
    primary: '#f59e0b',
    light: '#fde68a',
    glow: 'rgba(245, 158, 11, 0.35)',
    label: 'FREE FOR ALL',
  },
  default: {
    primary: '#64748b',
    light: '#cbd5e1',
    glow: 'rgba(100, 116, 139, 0.25)',
    label: 'STANDBY',
  },
};

/**
 * Interactive 2D Vector Mechanical Puzzle Core for Match Summary (`Settings.jsx`).
 * Pure 2D SVG + CSS transforms (zero WebGL / zero GPU requirements — 60 FPS on any device):
 * - Counter-rotating outer (CCW) & inner (CW) precision puzzle rings.
 * - Mode selection smoothly morphs core seams, glow, and triggers a tactile spring pulse + ripple.
 * - Selected activities appear as radial 2D energy cartridge tubes (Indigo = Basic, Gold = Premium).
 * - On Start Match (`isAbsorbing`), all tubes slide straight inward into the core with an energy surge.
 */
export default function SettingsStage3D({
  gameMode,
  selectedGames = [],
  isAbsorbing = false,
  onBuzzerClick,
}) {
  const [pulseKey, setPulseKey] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);
  const prevSignatureRef = useRef(`${gameMode || ''}|${selectedGames.length}`);

  const theme = MODE_THEMES[gameMode] || MODE_THEMES.default;

  // Trigger tactile pulse & ripple whenever mode or selected activities change
  useEffect(() => {
    const nextSig = `${gameMode || ''}|${selectedGames.length}`;
    if (nextSig !== prevSignatureRef.current) {
      prevSignatureRef.current = nextSig;
      setPulseKey((k) => k + 1);
      setRippleKey((k) => k + 1);
    }
  }, [gameMode, selectedGames.length]);

  const handleCoreClick = () => {
    setPulseKey((k) => k + 1);
    setRippleKey((k) => k + 1);
    if (onBuzzerClick) onBuzzerClick();
  };

  const count = selectedGames.length;
  const cx = 120;
  const cy = 80;

  return (
    <div
      onClick={handleCoreClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCoreClick();
        }
      }}
      title="Click the Puzzle Core to pulse"
      aria-label="Interactive 2D Mechanical Puzzle Core"
      className="w-full h-40 rounded-xl gsc-stage-3d relative overflow-hidden cursor-pointer select-none outline-none flex items-center justify-center"
      style={{
        background: `radial-gradient(circle at 50% 50%, ${theme.glow} 0%, rgba(15, 23, 42, 0.92) 72%)`,
        transition: 'background 320ms ease',
      }}
    >
      <style>{`
        @keyframes gsc2dSpinCCW {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        @keyframes gsc2dSpinCW {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes gsc2dPulsePop {
          0% { transform: scale(1); }
          35% { transform: scale(0.88); }
          70% { transform: scale(1.07); }
          100% { transform: scale(1); }
        }
        @keyframes gsc2dRippleOut {
          0% { transform: scale(0.55); opacity: 0.85; }
          100% { transform: scale(1.75); opacity: 0; }
        }
        @keyframes gsc2dTubeBob {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(2.5px); }
        }
        .gsc2d-ring-ccw {
          transform-origin: 120px 80px;
          animation: gsc2dSpinCCW 16s linear infinite;
        }
        .gsc2d-ring-cw {
          transform-origin: 120px 80px;
          animation: gsc2dSpinCW 11s linear infinite;
        }
        .gsc2d-ring-fast-ccw {
          transform-origin: 120px 80px;
          animation: gsc2dSpinCCW 1.4s linear infinite;
        }
        .gsc2d-ring-fast-cw {
          transform-origin: 120px 80px;
          animation: gsc2dSpinCW 1.1s linear infinite;
        }
        .gsc2d-core-pop {
          transform-origin: 120px 80px;
          animation: gsc2dPulsePop 320ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .gsc2d-ripple {
          transform-origin: 120px 80px;
          animation: gsc2dRippleOut 560ms ease-out forwards;
        }
        .gsc2d-tube-bob {
          animation: gsc2dTubeBob 2.2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .gsc2d-ring-ccw, .gsc2d-ring-cw, .gsc2d-tube-bob {
            animation: none !important;
          }
        }
      `}</style>

      <svg
        viewBox="0 0 240 160"
        className="w-full h-full max-w-[240px] max-h-[160px] overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="gsc2dChassis" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="gsc2dBasicTube" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="50%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
          <linearGradient id="gsc2dPremiumTube" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="50%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* Subtle technical orbit track */}
        <circle
          cx={cx}
          cy={cy}
          r="64"
          fill="none"
          stroke={theme.primary}
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {/* Expanding shockwave ripple on mode/game/click */}
        {rippleKey > 0 && (
          <circle
            key={`ripple-${rippleKey}`}
            cx={cx}
            cy={cy}
            r="34"
            fill="none"
            stroke={theme.light}
            strokeWidth="2.5"
            className="gsc2d-ripple"
          />
        )}

        {/* Outer Counter-Clockwise Segmented Ring (Top Half equivalent) */}
        <g className={isAbsorbing ? 'gsc2d-ring-fast-ccw' : 'gsc2d-ring-ccw'}>
          <circle
            cx={cx}
            cy={cy}
            r="46"
            fill="none"
            stroke={theme.primary}
            strokeWidth="3.5"
            strokeDasharray="24 12"
            strokeLinecap="round"
            opacity="0.85"
          />
          {[0, 90, 180, 270].map((deg) => (
            <rect
              key={`notch-${deg}`}
              x={cx - 3}
              y={cy - 52}
              width="6"
              height="7"
              rx="2"
              fill={theme.light}
              transform={`rotate(${deg} ${cx} ${cy})`}
            />
          ))}
        </g>

        {/* Inner Clockwise Precision Puzzle Ring (Bottom Half equivalent) */}
        <g className={isAbsorbing ? 'gsc2d-ring-fast-cw' : 'gsc2d-ring-cw'}>
          <circle
            cx={cx}
            cy={cy}
            r="35"
            fill="none"
            stroke={theme.light}
            strokeWidth="2"
            strokeDasharray="12 8"
            strokeLinecap="round"
            opacity="0.7"
          />
          {[45, 135, 225, 315].map((deg) => (
            <circle
              key={`rivet-${deg}`}
              cx={cx}
              cy={cy - 35}
              r="2.4"
              fill={theme.primary}
              transform={`rotate(${deg} ${cx} ${cy})`}
            />
          ))}
        </g>

        {/* Radial 2D Activity Cartridge Tubes */}
        {selectedGames.map((game, idx) => {
          const isPremium = game?.plan === 'premium';
          const angleDeg = (360 / Math.max(1, count)) * idx - 90;
          const hoverX = 52;
          const targetX = isAbsorbing ? 8 : hoverX;

          return (
            <g
              key={game?.name || idx}
              transform={`translate(${cx}, ${cy}) rotate(${angleDeg})`}
            >
              <g
                style={{
                  transform: `translateX(${targetX}px) scale(${isAbsorbing ? 0.35 : 1})`,
                  opacity: isAbsorbing ? 0 : 1,
                  transition: isAbsorbing
                    ? `transform 520ms cubic-bezier(0.5, 0, 0.75, 0) ${idx * 30}ms, opacity 420ms ease-in ${idx * 30 + 120}ms`
                    : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 250ms ease',
                }}
              >
                <g className={isAbsorbing ? '' : 'gsc2d-tube-bob'} style={{ animationDelay: `${idx * 160}ms` }}>
                  {/* Tube connector pin */}
                  <rect
                    x="-4"
                    y="-2.2"
                    width="6"
                    height="4.4"
                    rx="1.5"
                    fill={isPremium ? '#fbbf24' : '#818cf8'}
                  />
                  {/* Main cartridge body */}
                  <rect
                    x="0"
                    y="-5"
                    width="20"
                    height="10"
                    rx="3.5"
                    fill={isPremium ? 'url(#gsc2dPremiumTube)' : 'url(#gsc2dBasicTube)'}
                    stroke={isPremium ? '#fef08a' : '#c7d2fe'}
                    strokeWidth="1"
                  />
                  {/* End cap */}
                  <rect
                    x="18"
                    y="-5.8"
                    width="4"
                    height="11.6"
                    rx="1.5"
                    fill={isPremium ? '#b45309' : '#334155'}
                  />
                </g>
              </g>
            </g>
          );
        })}

        {/* Central Interlocking 2D Mechanical Puzzle Core */}
        <g
          key={`core-${pulseKey}`}
          className={pulseKey > 0 ? 'gsc2d-core-pop' : ''}
          style={{
            transform: isAbsorbing ? 'scale(1.16)' : undefined,
            transformOrigin: `${cx}px ${cy}px`,
            transition: 'transform 280ms ease-out',
          }}
        >
          {/* Main square chassis with rounded chamfer */}
          <rect
            x={cx - 24}
            y={cy - 24}
            width="48"
            height="48"
            rx="11"
            fill="url(#gsc2dChassis)"
            stroke={theme.primary}
            strokeWidth="2.5"
          />

          {/* Interlocking puzzle tabs (top & right subtle bevels) */}
          <circle cx={cx} cy={cy - 24} r="5.5" fill="url(#gsc2dChassis)" stroke={theme.primary} strokeWidth="2" />
          <circle cx={cx + 24} cy={cy} r="5.5" fill="url(#gsc2dChassis)" stroke={theme.primary} strokeWidth="2" />

          {/* Glowing mode-colored cross seams */}
          <line x1={cx - 21} y1={cy} x2={cx + 21} y2={cy} stroke={theme.primary} strokeWidth="2.5" opacity="0.9" />
          <line x1={cx} y1={cy - 21} x2={cx} y2={cy + 21} stroke={theme.primary} strokeWidth="2.5" opacity="0.9" />

          {/* Center energy jewel */}
          <circle
            cx={cx}
            cy={cy}
            r="12"
            fill="#0b1120"
            stroke={theme.light}
            strokeWidth="2"
          />
          <text
            x={cx}
            y={cy + 4.5}
            textAnchor="middle"
            fill={theme.light}
            fontSize="12"
            fontWeight="900"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
          >
            {count}
          </text>
        </g>
      </svg>
    </div>
  );
}
