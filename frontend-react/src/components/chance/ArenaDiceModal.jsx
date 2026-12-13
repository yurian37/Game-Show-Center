import React, { useState, useEffect, useRef } from 'react';
import SvgEmoji from '../SvgEmoji';
import flipMp3 from '../../assets/roulette/flip.mp3';
import winMp3 from '../../assets/roulette/win.mp3';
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
          ? 'bg-indigo-600/25 border-indigo-400 scale-95 rotate-6 shadow-[0_0_32px_rgba(99,102,241,0.45)]'
          : 'bg-gsc-elevated border-amber-400/60 shadow-[0_14px_34px_rgba(0,0,0,0.45)]'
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
              fill={isRolling ? '#a5b4fc' : '#fbbf24'}
            />
          ))}
        </svg>
      ) : (
        <span
          className={`font-mono font-black gsc-tabular tracking-tight ${
            value >= 100 ? 'text-4xl' : 'text-5xl md:text-6xl'
          } ${isRolling ? 'text-indigo-300' : 'text-gsc-gold-text'}`}
        >
          {value}
        </span>
      )}
    </div>
  );
}

export default function ArenaDiceModal({ isOpen, onClose }) {
  const [faces, setFaces] = useState(6);
  const [customFacesInput, setCustomFacesInput] = useState('6');
  const [diceCount, setDiceCount] = useState(1);
  const [values, setValues] = useState([6]);
  const [isRolling, setIsRolling] = useState(false);
  const [hasRolled, setHasRolled] = useState(false);
  const [history, setHistory] = useState([]);
  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      clearInterval(intervalRef.current);
      clearTimeout(timeoutRef.current);
      setIsRolling(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current);
      clearTimeout(timeoutRef.current);
      soundManager.stopAll();
    };
  }, []);

  const handleSelectFaces = (nextFaces) => {
    if (isRolling) return;
    const clamped = Math.max(2, Math.min(999, parseInt(nextFaces, 10) || 6));
    setFaces(clamped);
    setCustomFacesInput(String(clamped));
    setValues(Array.from({ length: diceCount }, () => clamped));
    setHasRolled(false);
  };

  const handleDiceCountChange = (count) => {
    if (isRolling) return;
    setDiceCount(count);
    setValues(Array.from({ length: count }, () => faces));
    setHasRolled(false);
  };

  const rollDice = () => {
    if (isRolling) return;
    setIsRolling(true);
    setHasRolled(false);

    soundManager.playSfx(flipMp3, 0.8);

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
      soundManager.playSfx(winMp3, 0.85);

      const total = finalValues.reduce((acc, n) => acc + n, 0);
      setHistory((prev) => [
        { id: Date.now(), faces, values: finalValues, total },
        ...prev.slice(0, 4)
      ]);
    }, 1150);
  };

  if (!isOpen) return null;

  const totalSum = values.reduce((acc, n) => acc + n, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chance-dice-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn"
    >
      <div className="relative w-full max-w-xl gsc-panel border-indigo-500/35 p-6 md:p-8 flex flex-col items-center max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          disabled={isRolling}
          className="gsc-btn-secondary absolute top-4 right-4 py-1.5 px-3 text-xs"
        >
          <SvgEmoji name="close" size={14} /> Close
        </button>

        {/* HEADER */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/30 px-3 py-1 rounded-lg text-gsc-accent-text text-xs font-bold uppercase tracking-wider mb-2">
            <SvgEmoji name="dice" size={14} />
            <span>Chance · Dice</span>
          </div>
          <h2 id="chance-dice-title" className="text-xl md:text-2xl font-extrabold text-gsc-text-primary">
            Adjustable Studio Dice
          </h2>
          <p className="text-sm text-gsc-text-secondary mt-1">
            Choose the number of faces or enter a custom range, then roll live.
          </p>
        </div>

        {/* CONFIGURATION BAR */}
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
                  disabled={isRolling}
                  onClick={() => handleDiceCountChange(count)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono cursor-pointer border transition-all ${
                    diceCount === count
                      ? 'bg-gsc-accent text-white border-indigo-400'
                      : 'bg-gsc-surface text-gsc-text-secondary border-gsc-border-subtle hover:border-gsc-border-strong'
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
                disabled={isRolling}
                onClick={() => handleSelectFaces(preset)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold font-mono gsc-tabular cursor-pointer border transition-all ${
                  faces === preset
                    ? 'bg-amber-500/20 text-gsc-gold-text border-amber-400/60'
                    : 'bg-gsc-surface text-gsc-text-secondary border-gsc-border-subtle hover:border-gsc-border-strong'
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
                disabled={isRolling}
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
                className="w-16 bg-gsc-surface border border-gsc-border-strong rounded-lg px-2 py-1 text-xs font-mono font-bold text-gsc-text-primary text-center focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>
        </div>

        {/* DICE STAGE */}
        <div className="w-full py-5 flex items-center justify-center gap-5">
          {values.map((val, idx) => (
            <DieVisual key={idx} value={val} faces={faces} isRolling={isRolling} />
          ))}
        </div>

        {/* RESULT BANNER */}
        <div className="w-full mt-2 flex flex-col items-center">
          {hasRolled ? (
            <div className="w-full bg-amber-500/15 border border-amber-400/45 rounded-xl p-3 text-center animate-fadeIn mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-gsc-gold-text inline-flex items-center gap-1.5">
                <SvgEmoji name="sparkles" size={14} /> Result ({diceCount}×D{faces})
              </span>
              <h3 className="text-2xl font-black font-mono gsc-tabular text-gsc-text-primary mt-0.5">
                {diceCount > 1 ? `${values.join(' + ')} = ${totalSum}` : totalSum}
              </h3>
            </div>
          ) : (
            <div className="h-6 mb-3 text-xs text-gsc-text-secondary font-semibold uppercase tracking-wider">
              {isRolling ? 'Rolling…' : `Ready to roll ${diceCount}×D${faces}`}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={rollDice}
              disabled={isRolling}
              className="gsc-btn-gold px-7 py-3"
            >
              {isRolling ? (
                <>
                  <SvgEmoji name="vortex" size={16} /> Rolling…
                </>
              ) : hasRolled ? (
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
              disabled={isRolling}
              className="gsc-btn-secondary px-5 py-3"
            >
              Back to Arena
            </button>
          </div>
        </div>

        {/* RECENT HISTORY */}
        {history.length > 0 && (
          <div className="w-full mt-5 pt-3 border-t border-gsc-border-subtle flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gsc-text-muted">
              Recent:
            </span>
            {history.map((item) => (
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
      </div>
    </div>
  );
}
