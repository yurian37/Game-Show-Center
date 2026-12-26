import React, { useState, useEffect, useRef } from 'react';
import Modal from '../Modal';
import SvgEmoji from '../SvgEmoji';
import soundManager from '../../services/soundManager';

const FACE_PRESETS = [4, 6, 8, 10, 12, 20, 100];

const D6_PIPS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]]
};

function DieVisual({ value, faces, isRolling }) {
  const showPips = faces === 6 && value >= 1 && value <= 6;

  return (
    <div
      className={`relative w-32 h-32 md:w-36 md:h-36 rounded-3xl flex items-center justify-center border-2 transition-all duration-150 select-none ${
        isRolling
          ? 'bg-gsc-accent-soft border-gsc-accent scale-95 rotate-6 shadow-[0_0_32px_rgba(79,70,229,0.35)]'
          : 'bg-gsc-interactive border-gsc-gold shadow-lg'
      }`}
    >
      <span className="absolute top-2 left-2.5 text-[10px] font-mono font-bold uppercase tracking-wider text-gsc-text-muted">
        D{faces}
      </span>

      {showPips ? (
        <svg viewBox="0 0 100 100" className="w-24 h-24" aria-label={`Rolled ${value}`}>
          {(D6_PIPS[value] || D6_PIPS[1]).map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="9.5"
              fill={isRolling ? 'var(--gsc-accent-text)' : 'var(--gsc-gold-text)'}
            />
          ))}
        </svg>
      ) : (
        <span
          className={`font-mono font-black gsc-tabular tracking-tight ${
            value >= 100 ? 'text-4xl' : 'text-5xl md:text-6xl'
          } ${isRolling ? 'text-gsc-accent-text' : 'text-gsc-gold-text'}`}
        >
          {value}
        </span>
      )}
    </div>
  );
}

export default function ArenaDiceModal({
  isOpen,
  onClose,
  viewRole = 'host',
  syncedState = null,
  onEmitState,
}) {
  const isAudience = viewRole === 'audience';

  const [faces, setFaces] = useState(6);
  const [customFacesInput, setCustomFacesInput] = useState('6');
  const [diceCount, setDiceCount] = useState(1);
  const [values, setValues] = useState([6]);
  const [isRolling, setIsRolling] = useState(false);
  const [hasRolled, setHasRolled] = useState(false);
  const [history, setHistory] = useState([]);

  // Local tumble display for Audience while syncedState.isRolling is true
  const [audienceTumbleValues, setAudienceTumbleValues] = useState([6]);

  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);
  const onEmitStateRef = useRef(onEmitState);

  useEffect(() => {
    onEmitStateRef.current = onEmitState;
  }, [onEmitState]);

  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current);
      clearTimeout(timeoutRef.current);
      if (!isAudience) {
        soundManager.stopAll();
      }
    };
  }, [isAudience]);

  // Derived effective values for Audience vs Host
  const effectiveFaces = isAudience
    ? (Number.isFinite(Number(syncedState?.faces)) ? Number(syncedState.faces) : 6)
    : faces;
  const effectiveDiceCount = isAudience
    ? (Number.isFinite(Number(syncedState?.diceCount)) ? Number(syncedState.diceCount) : 1)
    : diceCount;
  const effectiveIsRolling = isAudience ? Boolean(syncedState?.isRolling) : isRolling;
  const effectiveHasRolled = isAudience ? Boolean(syncedState?.hasRolled) : hasRolled;
  const effectiveHistory = isAudience
    ? (Array.isArray(syncedState?.history) ? syncedState.history : [])
    : history;
  const syncedValues =
    Array.isArray(syncedState?.values) && syncedState.values.length > 0
      ? syncedState.values
      : Array.from({ length: effectiveDiceCount }, () => effectiveFaces);

  // Run smooth visual tumble on Audience while Host is rolling
  useEffect(() => {
    if (!isAudience || !isOpen || !effectiveIsRolling) return undefined;
    const timer = window.setInterval(() => {
      setAudienceTumbleValues(
        Array.from({ length: effectiveDiceCount }, () => Math.floor(Math.random() * effectiveFaces) + 1)
      );
    }, 65);
    return () => window.clearInterval(timer);
  }, [isAudience, isOpen, effectiveIsRolling, effectiveDiceCount, effectiveFaces]);

  // Emit state snapshot from Host to Screen 2 (only on meaningful state transitions, not every 65ms tick)
  useEffect(() => {
    if (isAudience || !isOpen) return;
    onEmitStateRef.current?.({
      faces,
      diceCount,
      values: isRolling ? Array.from({ length: diceCount }, () => faces) : values,
      isRolling,
      hasRolled,
      history,
    });
  }, [isAudience, isOpen, faces, diceCount, isRolling, hasRolled, history, values]);

  const effectiveValues = isAudience
    ? (effectiveIsRolling && audienceTumbleValues.length === effectiveDiceCount
        ? audienceTumbleValues
        : syncedValues)
    : values;

  const handleSelectFaces = (nextFaces) => {
    if (isAudience || isRolling) return;
    const clamped = Math.max(2, Math.min(999, parseInt(nextFaces, 10) || 6));
    setFaces(clamped);
    setCustomFacesInput(String(clamped));
    setValues(Array.from({ length: diceCount }, () => clamped));
    setHasRolled(false);
  };

  const handleDiceCountChange = (count) => {
    if (isAudience || isRolling) return;
    setDiceCount(count);
    setValues(Array.from({ length: count }, () => faces));
    setHasRolled(false);
  };

  const rollDice = () => {
    if (isAudience || isRolling) return;
    setIsRolling(true);
    setHasRolled(false);

    soundManager.playDynamicSfx('roulette', 'flip', 0.8);

    clearInterval(intervalRef.current);
    clearTimeout(timeoutRef.current);

    intervalRef.current = setInterval(() => {
      setValues(
        Array.from({ length: diceCount }, () => Math.floor(Math.random() * faces) + 1)
      );
    }, 65);

    timeoutRef.current = setTimeout(() => {
      clearInterval(intervalRef.current);
      const finalValues = Array.from(
        { length: diceCount },
        () => Math.floor(Math.random() * faces) + 1
      );
      setValues(finalValues);
      setIsRolling(false);
      setHasRolled(true);
      soundManager.playDynamicSfx('roulette', 'win', 0.85);

      const total = finalValues.reduce((acc, n) => acc + n, 0);
      setHistory((prev) => [
        { id: Date.now(), faces, values: finalValues, total },
        ...prev.slice(0, 4)
      ]);
    }, 1150);
  };

  if (!isOpen) return null;

  const totalSum = effectiveValues.reduce((acc, n) => acc + n, 0);

  return (
    <Modal
      isOpen={isOpen}
      onClose={isAudience ? undefined : onClose}
      canClose={!isAudience && !effectiveIsRolling}
      closeOnBackdrop={!isAudience}
      closeOnEscape={!isAudience}
      ariaLabelledBy="chance-dice-title"
      panelClassName="relative w-full max-w-xl gsc-panel border-indigo-500/35 p-6 md:p-8 flex flex-col items-center max-h-[90vh] overflow-y-auto"
    >
        {!isAudience && (
          <button
            type="button"
            onClick={onClose}
            disabled={effectiveIsRolling}
            aria-label="Close Dice modal"
            className="gsc-btn-secondary absolute top-4 right-4 py-2 px-3.5 text-xs"
          >
            <SvgEmoji name="close" size={14} /> Close
          </button>
        )}

        {/* HEADER */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/30 px-3 py-1 rounded-lg text-gsc-accent-text text-xs font-bold uppercase tracking-wider mb-2">
            <SvgEmoji name="dice" size={14} />
            <span>Chance · Dice</span>
          </div>
          <h2 id="chance-dice-title" className="text-xl md:text-2xl font-extrabold text-gsc-text-primary">
            Adjustable Studio Dice
          </h2>
          {!isAudience && (
            <p className="text-sm text-gsc-text-secondary mt-1">
              Choose the number of faces or enter a custom range, then roll live.
            </p>
          )}
        </div>

        {/* CONFIGURATION BAR (HOST ONLY) */}
        {!isAudience && (
          <div className="w-full gsc-inset p-3.5 mb-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gsc-text-secondary font-mono">
                Faces (2–999)
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2].map((count) => (
                  <button
                    key={count}
                    type="button"
                    disabled={effectiveIsRolling}
                    aria-pressed={effectiveDiceCount === count}
                    onClick={() => handleDiceCountChange(count)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold font-mono cursor-pointer transition-all ${
                      effectiveDiceCount === count
                        ? 'bg-gsc-accent text-white border-2 border-indigo-400'
                        : 'gsc-interactive-card text-gsc-text-primary'
                    }`}
                  >
                    {count} {count === 1 ? 'Die' : 'Dice'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {FACE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={effectiveIsRolling}
                  aria-pressed={effectiveFaces === preset}
                  onClick={() => handleSelectFaces(preset)}
                  className={`gsc-touch-target px-3 py-2 rounded-lg text-xs font-extrabold font-mono gsc-tabular cursor-pointer transition-all ${
                    effectiveFaces === preset
                      ? 'bg-gsc-gold-soft text-gsc-gold-text border-2 border-gsc-gold'
                      : 'gsc-interactive-card text-gsc-text-primary'
                  }`}
                >
                  D{preset}
                </button>
              ))}

              <div className="flex items-center gap-1.5 ml-auto">
                <label htmlFor="custom-dice-faces" className="text-[11px] font-bold text-gsc-text-muted">
                  Custom:
                </label>
                <input
                  id="custom-dice-faces"
                  type="number"
                  min="2"
                  max="999"
                  disabled={effectiveIsRolling}
                  value={customFacesInput}
                  onChange={(e) => {
                    setCustomFacesInput(e.target.value);
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed) && parsed >= 2 && parsed <= 999) {
                      setFaces(parsed);
                      setValues(Array.from({ length: diceCount }, () => parsed));
                      setHasRolled(false);
                    }
                  }}
                  onBlur={() => handleSelectFaces(customFacesInput)}
                  className="gsc-input !w-20 px-2 py-2 text-xs font-mono font-bold text-center"
                />
              </div>
            </div>
          </div>
        )}

        {/* DICE STAGE */}
        <div className="w-full py-5 flex items-center justify-center gap-5">
          {effectiveValues.map((val, idx) => (
            <DieVisual key={idx} value={val} faces={effectiveFaces} isRolling={effectiveIsRolling} />
          ))}
        </div>

        {/* RESULT BANNER */}
        <div className="w-full mt-2 flex flex-col items-center">
          {effectiveHasRolled ? (
            <div className="w-full bg-amber-500/15 border border-amber-400/45 rounded-xl p-3 text-center animate-fadeIn mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-gsc-gold-text inline-flex items-center gap-1.5">
                <SvgEmoji name="sparkles" size={14} /> Result ({effectiveDiceCount}×D{effectiveFaces})
              </span>
              <h3 className="text-2xl font-black font-mono gsc-tabular text-gsc-text-primary mt-0.5">
                {effectiveDiceCount > 1 ? `${effectiveValues.join(' + ')} = ${totalSum}` : totalSum}
              </h3>
            </div>
          ) : (
            <div className="h-6 mb-3 text-xs text-gsc-text-secondary font-semibold uppercase tracking-wider">
              {effectiveIsRolling ? 'Rolling…' : `Ready to roll ${effectiveDiceCount}×D${effectiveFaces}`}
            </div>
          )}

          {!isAudience && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={rollDice}
                disabled={effectiveIsRolling}
                className="gsc-btn-gold px-7 py-3"
              >
                {effectiveIsRolling ? (
                  <>
                    <SvgEmoji name="vortex" size={16} /> Rolling…
                  </>
                ) : effectiveHasRolled ? (
                  <>
                    <SvgEmoji name="refresh" size={16} /> Roll Again
                  </>
                ) : (
                  <>
                    <SvgEmoji name="dice" size={16} /> Roll Dice
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={effectiveIsRolling}
                className="gsc-btn-secondary px-5 py-3"
              >
                Back to Arena
              </button>
            </div>
          )}
        </div>

        {/* RECENT HISTORY */}
        {effectiveHistory.length > 0 && (
          <div className="w-full mt-5 pt-3 border-t border-gsc-border-subtle flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gsc-text-muted">
              Recent:
            </span>
            {effectiveHistory.map((item) => (
              <span
                key={item.id}
                className="text-xs font-mono font-bold gsc-tabular px-2.5 py-0.5 rounded-md bg-gsc-inset border border-gsc-border-subtle text-gsc-text-secondary"
              >
                {item.values.length > 1 ? `${item.values.join('+')}=${item.total}` : item.total}
                <span className="text-[10px] text-gsc-text-muted ml-1">(D{item.faces})</span>
              </span>
            ))}
          </div>
        )}
    </Modal>
  );
}
