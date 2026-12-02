import React, { useState } from 'react';

/**
 * Interactive 2D Broadcast Championship Trophy & 3-Tier Podium for `WinnerStage.jsx`.
 * Pure 2D SVG + CSS animations (zero WebGL / zero GPU requirements — 60 FPS on any device):
 * - Floating golden trophy with subtle levitation & metallic shine.
 * - 3-Tier Gold / Silver / Bronze studio podium with warm stage beams.
 * - Click-to-celebrate interactive bounce & golden sparkle burst.
 */
export default function TrophyPodium3D() {
  const [burstKey, setBurstKey] = useState(0);

  const handleCelebrateClick = () => {
    setBurstKey((k) => k + 1);
  };

  return (
    <div
      onClick={handleCelebrateClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCelebrateClick();
        }
      }}
      title="Click the Championship Trophy to celebrate!"
      aria-label="Interactive 2D Championship Trophy and Podium"
      className="w-full max-w-md h-52 mb-6 rounded-2xl border border-amber-500/35 relative overflow-hidden cursor-pointer select-none flex items-center justify-center shadow-lg"
      style={{
        background:
          'radial-gradient(ellipse at 50% 35%, rgba(245, 158, 11, 0.24) 0%, rgba(15, 23, 42, 0.94) 72%)',
      }}
    >
      <style>{`
        @keyframes gscTrophyFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-7px); }
        }
        @keyframes gscTrophyCelebrate {
          0% { transform: scale(1) rotate(0deg); }
          25% { transform: scale(1.12) rotate(-5deg); }
          55% { transform: scale(1.12) rotate(5deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        @keyframes gscSparkleTwinkle {
          0%, 100% { opacity: 0.35; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.25); }
        }
        @keyframes gscBurstRing {
          0% { transform: scale(0.4); opacity: 0.95; }
          100% { transform: scale(2.1); opacity: 0; }
        }
        .gsc-trophy-float {
          animation: gscTrophyFloat 3s ease-in-out infinite;
        }
        .gsc-trophy-celebrate {
          transform-origin: 210px 84px;
          animation: gscTrophyCelebrate 480ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .gsc-sparkle-twinkle {
          transform-box: fill-box;
          transform-origin: center;
          animation: gscSparkleTwinkle 2.2s ease-in-out infinite;
        }
        .gsc-burst-ring {
          transform-origin: 210px 84px;
          animation: gscBurstRing 650ms ease-out forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .gsc-trophy-float, .gsc-sparkle-twinkle {
            animation: none !important;
          }
        }
      `}</style>

      <svg
        viewBox="0 0 420 210"
        className="w-full h-full max-w-[420px]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="gscGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="45%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="gscSilverGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id="gscBronzeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fdba74" />
            <stop offset="100%" stopColor="#9a3412" />
          </linearGradient>
          <linearGradient id="gscPodiumBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="gscBeam" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Stage Spotlight Beams */}
        <polygon points="155,0 265,0 320,210 100,210" fill="url(#gscBeam)" />

        {/* Celebratory click shockwave */}
        {burstKey > 0 && (
          <circle
            key={`burst-${burstKey}`}
            cx="210"
            cy="84"
            r="34"
            fill="none"
            stroke="#fde047"
            strokeWidth="3"
            className="gsc-burst-ring"
          />
        )}

        {/* Twinkling Golden Sparkles */}
        {[
          { x: 112, y: 52, r: 3.5, delay: '0s' },
          { x: 308, y: 48, r: 3.5, delay: '0.5s' },
          { x: 145, y: 98, r: 2.6, delay: '1.1s' },
          { x: 278, y: 92, r: 2.6, delay: '0.8s' },
          { x: 170, y: 34, r: 2.2, delay: '0.3s' },
          { x: 252, y: 32, r: 2.8, delay: '1.4s' },
        ].map((sp, i) => (
          <g key={i} className="gsc-sparkle-twinkle" style={{ animationDelay: sp.delay }}>
            <path
              d={`M ${sp.x} ${sp.y - sp.r * 2} L ${sp.x + sp.r * 0.65} ${sp.y - sp.r * 0.65} L ${sp.x + sp.r * 2} ${sp.y} L ${sp.x + sp.r * 0.65} ${sp.y + sp.r * 0.65} L ${sp.x} ${sp.y + sp.r * 2} L ${sp.x - sp.r * 0.65} ${sp.y + sp.r * 0.65} L ${sp.x - sp.r * 2} ${sp.y} L ${sp.x - sp.r * 0.65} ${sp.y - sp.r * 0.65} Z`}
              fill="#fef08a"
            />
          </g>
        ))}

        {/* 3-Tier Broadcast Podium */}
        {/* Tier 2 (Left - Silver) */}
        <rect x="86" y="152" width="76" height="46" rx="6" fill="url(#gscPodiumBody)" stroke="#475569" strokeWidth="1.5" />
        <rect x="82" y="146" width="84" height="9" rx="4" fill="url(#gscSilverGrad)" />
        <text x="124" y="182" textAnchor="middle" fill="#cbd5e1" fontSize="18" fontWeight="900" fontFamily="ui-monospace, monospace">
          2
        </text>

        {/* Tier 3 (Right - Bronze) */}
        <rect x="258" y="164" width="76" height="34" rx="6" fill="url(#gscPodiumBody)" stroke="#475569" strokeWidth="1.5" />
        <rect x="254" y="158" width="84" height="9" rx="4" fill="url(#gscBronzeGrad)" />
        <text x="296" y="188" textAnchor="middle" fill="#fdba74" fontSize="16" fontWeight="900" fontFamily="ui-monospace, monospace">
          3
        </text>

        {/* Tier 1 (Center - Gold) */}
        <rect x="164" y="132" width="92" height="66" rx="7" fill="url(#gscPodiumBody)" stroke="#f59e0b" strokeWidth="2" />
        <rect x="159" y="125" width="102" height="10" rx="4.5" fill="url(#gscGoldGrad)" />
        <text x="210" y="172" textAnchor="middle" fill="#fbbf24" fontSize="24" fontWeight="900" fontFamily="ui-monospace, monospace">
          1
        </text>

        {/* Floating Golden Championship Trophy */}
        <g className="gsc-trophy-float">
          <g key={`celebrate-${burstKey}`} className={burstKey > 0 ? 'gsc-trophy-celebrate' : ''}>
            {/* Left & Right Handles */}
            <path
              d="M 184 56 C 166 56, 166 86, 188 86"
              fill="none"
              stroke="url(#gscGoldGrad)"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M 236 56 C 254 56, 254 86, 232 86"
              fill="none"
              stroke="url(#gscGoldGrad)"
              strokeWidth="5"
              strokeLinecap="round"
            />

            {/* Trophy Cup Body */}
            <path
              d="M 180 46 L 240 46 L 234 84 C 231 98, 222 104, 210 104 C 198 104, 189 98, 186 84 Z"
              fill="url(#gscGoldGrad)"
              stroke="#fef08a"
              strokeWidth="1.5"
            />
            {/* Glossy Cup Highlight */}
            <path
              d="M 189 52 L 196 52 L 194 84 C 193 90, 196 94, 199 96 C 192 94, 188 89, 188 81 Z"
              fill="#ffffff"
              opacity="0.32"
            />

            {/* Stem & Pedestal Base */}
            <rect x="204" y="102" width="12" height="12" rx="2" fill="url(#gscGoldGrad)" />
            <rect x="190" y="112" width="40" height="7" rx="3.5" fill="url(#gscGoldGrad)" stroke="#fef08a" strokeWidth="1" />

            {/* Crown Star Emblem on Cup */}
            <polygon
              points="210,58 213.5,66 222,67 215.5,73 217,81.5 210,77.5 203,81.5 204.5,73 198,67 206.5,66"
              fill="#fffbeb"
              opacity="0.92"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
