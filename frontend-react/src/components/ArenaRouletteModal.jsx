import React, { useState, useMemo, useEffect, useRef } from 'react';
import Modal from './Modal';
import SvgEmoji from './SvgEmoji';
import soundManager from '../services/soundManager';

const SLICE_COLORS = [
  '#6366f1', // Electric Indigo
  '#ec4899', // Magenta Pink
  '#f59e0b', // Amber Gold
  '#10b981', // Emerald Green
  '#8b5cf6', // Royal Violet
  '#06b6d4', // Cyan Sky
  '#f97316', // Orange
  '#14b8a6', // Teal
  '#e11d48', // Rose
  '#84cc16'  // Lime
];

const SLICE_BORDER_COLORS = [
  '#818cf8',
  '#f472b6',
  '#fbbf24',
  '#34d399',
  '#a78bfa',
  '#22d3ee',
  '#fb923c',
  '#2dd4bf',
  '#fb7185',
  '#a3e635'
];

export default function ArenaRouletteModal({
  isOpen,
  onClose,
  profiles = [],
  viewRole = 'host',
  syncedState = null,
  onEmitState,
}) {
  const isAudience = viewRole === 'audience';

  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState(null);
  const [rotationDegrees, setRotationDegrees] = useState(0);
  const [excludedIds, setExcludedIds] = useState(() => new Set());
  const spinTimerRef = useRef(null);
  const onEmitStateRef = useRef(onEmitState);

  useEffect(() => {
    onEmitStateRef.current = onEmitState;
  }, [onEmitState]);

  // Stop any audio & clear timer on unmount
  useEffect(() => {
    return () => {
      clearTimeout(spinTimerRef.current);
      if (!isAudience) {
        soundManager.stopAll();
      }
    };
  }, [isAudience]);

  // Resolve effective display state based on role (Host local vs Audience synced)
  const effectiveIsSpinning = isAudience ? Boolean(syncedState?.isSpinning) : isSpinning;
  const effectiveWinner = isAudience ? (syncedState?.winner ?? null) : winner;
  const effectiveRotationDegrees = isAudience
    ? (Number.isFinite(Number(syncedState?.rotationDegrees)) ? Number(syncedState.rotationDegrees) : 0)
    : rotationDegrees;

  const effectiveExcludedSet = useMemo(() => {
    if (isAudience) {
      const keys = Array.isArray(syncedState?.excludedKeys) ? syncedState.excludedKeys : [];
      return new Set(keys);
    }
    return excludedIds;
  }, [isAudience, syncedState, excludedIds]);

  // Emit state snapshot to Screen 2 whenever Host state changes
  useEffect(() => {
    if (isAudience || !isOpen) return;
    onEmitStateRef.current?.({
      excludedKeys: Array.from(excludedIds),
      rotationDegrees,
      isSpinning,
      winner: winner ? { id: winner.id, name: winner.name, color: winner.color } : null,
    });
  }, [isAudience, isOpen, excludedIds, rotationDegrees, isSpinning, winner]);

  // Filter active competitors
  const activeCompetitors = useMemo(() => {
    return (profiles || []).filter((p) => !effectiveExcludedSet.has(p.id || p.name));
  }, [profiles, effectiveExcludedSet]);

  const toggleExclude = (competitor) => {
    if (isAudience || isSpinning) return;
    const key = competitor.id || competitor.name;
    const nextSet = new Set(excludedIds);

    if (nextSet.has(key)) {
      nextSet.delete(key);
      setExcludedIds(nextSet);
      setWinner(null);
    } else {
      if (activeCompetitors.length <= 2) {
        return;
      }
      nextSet.add(key);
      setExcludedIds(nextSet);
      setWinner(null);
    }
  };

  // Equal weights (each active competitor has weight = 1.0)
  const sliceData = useMemo(() => {
    if (!activeCompetitors || activeCompetitors.length === 0) return [];

    const totalCount = activeCompetitors.length;
    const sliceAngle = 360 / totalCount;

    return activeCompetitors.map((p, idx) => {
      const startAngle = idx * sliceAngle;
      const endAngle = (idx + 1) * sliceAngle;
      const midAngle = startAngle + sliceAngle / 2;

      return {
        competitor: p,
        weight: 1.0,
        color: SLICE_COLORS[idx % SLICE_COLORS.length],
        borderColor: SLICE_BORDER_COLORS[idx % SLICE_BORDER_COLORS.length],
        startAngle,
        endAngle,
        sliceAngle,
        midAngle,
        percentage: 100 / totalCount
      };
    });
  }, [activeCompetitors]);

  // Helper to build SVG Arc path
  const describeArc = (cx, cy, r, startAngle, endAngle) => {
    if (endAngle - startAngle >= 359.99) {
      return `M ${cx - r}, ${cy} a ${r},${r} 0 1,0 ${r * 2},0 a ${r},${r} 0 1,0 -${r * 2},0`;
    }

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);

    const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
  };

  // Trigger spin with equal probability (Host only)
  const spinRoulette = () => {
    if (isAudience || isSpinning || !sliceData || sliceData.length < 2) return;

    setIsSpinning(true);
    setWinner(null);

    soundManager.playDynamicSfx('roulette', 'flip', 0.9);

    // Pick uniform random winner
    const chosenIndex = Math.floor(Math.random() * sliceData.length);
    const chosenSlice = sliceData[chosenIndex];
    if (!chosenSlice) {
      setIsSpinning(false);
      return;
    }

    // Align slice under the top pointer (270 deg / 12 o'clock)
    const midAngle = chosenSlice.midAngle;
    let targetLandingBase = 270 - midAngle;
    while (targetLandingBase < 0) targetLandingBase += 360;

    const halfSpan = chosenSlice.sliceAngle * 0.35;
    const randomOffset = (Math.random() * 2 - 1) * halfSpan;

    const baseRotation = Math.ceil(rotationDegrees / 360) * 360 + 2160;
    const targetAngle = baseRotation + targetLandingBase + randomOffset;

    setRotationDegrees(targetAngle);

    clearTimeout(spinTimerRef.current);
    spinTimerRef.current = setTimeout(() => {
      setIsSpinning(false);
      setWinner(chosenSlice.competitor);
      soundManager.playDynamicSfx('roulette', 'win', 0.9);
    }, 3500);
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isAudience ? undefined : onClose}
      canClose={!isAudience && !effectiveIsSpinning}
      closeOnBackdrop={!isAudience}
      closeOnEscape={!isAudience}
      ariaLabelledBy="roulette-title"
      panelClassName="relative w-full max-w-2xl gsc-panel border-amber-500/35 p-6 md:p-8 flex flex-col items-center max-h-[90vh] overflow-y-auto"
    >
        {/* CLOSE BUTTON (HOST ONLY) */}
        {!isAudience && (
          <button
            type="button"
            onClick={onClose}
            disabled={effectiveIsSpinning}
            aria-label="Close roulette modal"
            className="gsc-btn-secondary absolute top-4 right-4 py-2 px-3.5 text-xs"
          >
            <SvgEmoji name="close" size={14} /> Close
          </button>
        )}

        {/* MODAL HEADER */}
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-lg text-gsc-gold-text text-xs font-bold uppercase tracking-wider mb-2">
            <SvgEmoji name="slot-machine" size={14} />
            <span>Arena Roulette</span>
          </div>
          <h2 id="roulette-title" className="text-xl md:text-2xl font-extrabold text-gsc-text-primary">
            Quick Draw · Equal Probability
          </h2>
          {!isAudience && (
            <p className="text-sm text-gsc-text-secondary mt-1">
              Spin at any moment. Temporarily exclude contestants as needed (minimum 2).
            </p>
          )}
        </div>

        {/* CONTESTANT SELECTOR / REMOVER CHIPS (HOST ONLY) */}
        {!isAudience && (
          <div className="w-full gsc-inset p-3.5 mb-4">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-bold font-mono gsc-tabular text-gsc-text-secondary">
                Contestants ({activeCompetitors.length} / {profiles.length} active)
              </span>
              <span className="text-xs text-gsc-gold-text font-medium">
                Minimum 2 to spin
              </span>
            </div>

            <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto pr-1">
              {profiles.map((p) => {
                const key = p.id || p.name;
                const isExcluded = effectiveExcludedSet.has(key);
                const canRemove = activeCompetitors.length > 2 || isExcluded;

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={effectiveIsSpinning || (!canRemove && !isExcluded)}
                    onClick={() => toggleExclude(p)}
                    aria-pressed={!isExcluded}
                    className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer border ${
                      isExcluded
                        ? 'bg-gsc-surface/60 border-gsc-border-subtle text-gsc-text-muted line-through opacity-75 hover:opacity-100'
                        : 'bg-gsc-interactive hover:bg-gsc-interactive-hover border-gsc-interactive-border text-gsc-text-primary shadow-sm hover:border-rose-500/70'
                    } ${!canRemove && !isExcluded ? 'cursor-not-allowed opacity-80' : ''}`}
                    title={
                      isExcluded
                        ? 'Click to include again'
                        : canRemove
                        ? 'Click to exclude from roulette'
                        : 'At least 2 contestants are required to spin'
                    }
                  >
                    <div
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: p.color || '#f59e0b' }}
                    />
                    <span className="truncate max-w-[120px]">{p.name}</span>
                    <span
                      className={`text-xs px-1 rounded inline-flex items-center ${
                        isExcluded
                          ? 'text-gsc-success-text bg-emerald-500/15'
                          : canRemove
                          ? 'text-gsc-danger-text hover:bg-rose-500/15'
                          : 'text-gsc-text-muted'
                      }`}
                    >
                      {isExcluded ? <SvgEmoji name="plus" size={12} /> : canRemove ? <SvgEmoji name="close" size={12} /> : <SvgEmoji name="lock" size={12} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ROULETTE WHEEL CONTAINER */}
        <div
          className={`relative flex items-center justify-center my-2 ${
            isAudience ? 'w-72 h-72 md:w-80 md:h-80' : 'w-64 h-64 md:w-72 md:h-72'
          }`}
        >
          {/* TOP POINTER */}
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]">
            <div className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[22px] border-t-amber-400 filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
            <div className="w-2.5 h-2.5 rounded-full bg-white -mt-1 shadow-sm" />
          </div>

          {/* SVG WHEEL */}
          <svg
            viewBox="0 0 320 320"
            className="w-full h-full drop-shadow-[0_0_25px_rgba(99,102,241,0.25)]"
            style={{
              transform: `rotate(${effectiveRotationDegrees}deg)`,
              transition: effectiveIsSpinning ? 'transform 3.5s cubic-bezier(0.15, 0.9, 0.25, 1)' : 'none'
            }}
          >
            <circle cx="160" cy="160" r="156" fill="#0f121d" stroke="#334155" strokeWidth="6" />

            {sliceData.map((slice, idx) => {
              const pathD = describeArc(160, 160, 150, slice.startAngle, slice.endAngle);
              const textRad = (slice.midAngle * Math.PI) / 180;
              const textR = 105;
              const tx = 160 + textR * Math.cos(textRad);
              const ty = 160 + textR * Math.sin(textRad);
              const rotDeg = slice.midAngle + (slice.midAngle > 90 && slice.midAngle < 270 ? 180 : 0);

              const displayName = slice.competitor.name || `P${idx + 1}`;
              const truncatedName = displayName.length > 10 ? displayName.substring(0, 9) + '…' : displayName;

              return (
                <g key={idx}>
                  <path
                    d={pathD}
                    fill={slice.color}
                    stroke={slice.borderColor}
                    strokeWidth="2.5"
                    className="transition-colors"
                  />
                  <text
                    x={tx}
                    y={ty}
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${rotDeg}, ${tx}, ${ty})`}
                    style={{ textShadow: '0 2px 4px rgba(0,0,0,0.9)' }}
                  >
                    {truncatedName}
                  </text>
                </g>
              );
            })}

            {/* CENTER HUB */}
            <circle cx="160" cy="160" r="28" fill="#1e293b" stroke="#f59e0b" strokeWidth="4" />
            <circle cx="160" cy="160" r="16" fill="#0f172a" />
            <text
              x="160"
              y="160"
              fill="#f59e0b"
              fontSize="14"
              fontWeight="900"
              textAnchor="middle"
              dominantBaseline="central"
            >
              <SvgEmoji name="star" />
            </text>
          </svg>
        </div>

        {/* WINNER DISPLAY OR ACTION BUTTON */}
        <div className="w-full mt-3 flex flex-col items-center">
          {effectiveWinner ? (
            <div className="w-full bg-amber-500/15 border border-amber-400/45 rounded-xl p-3.5 text-center animate-fadeIn mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-gsc-gold-text inline-flex items-center gap-1.5">
                <SvgEmoji name="party" size={14} /> Contestant Selected
              </span>
              <h3 className="text-xl md:text-2xl font-extrabold text-gsc-text-primary mt-0.5">
                {effectiveWinner.name}
              </h3>
            </div>
          ) : (
            <div className="h-6 mb-3 text-xs text-gsc-text-secondary font-semibold uppercase tracking-wider">
              {effectiveIsSpinning ? 'Spinning wheel…' : 'Ready to spin'}
            </div>
          )}

          {!isAudience && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={spinRoulette}
                disabled={effectiveIsSpinning || !sliceData || sliceData.length < 2}
                className="gsc-btn-gold px-7 py-3"
              >
                {effectiveIsSpinning ? (
                  <>
                    <SvgEmoji name="vortex" size={16} /> Spinning…
                  </>
                ) : effectiveWinner ? (
                  <>
                    <SvgEmoji name="refresh" size={16} /> Spin Again
                  </>
                ) : (
                  <>
                    <SvgEmoji name="target" size={16} /> Spin Wheel
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={effectiveIsSpinning}
                className="gsc-btn-secondary px-5 py-3"
              >
                Back to Arena
              </button>
            </div>
          )}
        </div>
    </Modal>
  );
}
