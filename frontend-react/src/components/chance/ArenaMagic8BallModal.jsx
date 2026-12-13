import React, { useState, useEffect, useRef } from 'react';
import SvgEmoji from '../SvgEmoji';
import flipMp3 from '../../assets/roulette/flip.mp3';
import winMp3 from '../../assets/roulette/win.mp3';
import soundManager from '../../services/soundManager';

const STORAGE_KEY = 'gsc_chance_8ball_options_v1';

const DEFAULT_CHALLENGES = [
  'Double Points Next Round!',
  'Steal 10 pts from the Leader',
  'Answer in 5 Seconds!',
  'Swap Scores with a Rival',
  'Host Mystery Bonus (+20)',
  'Skip Next Turn',
  'Team Up for Next Question',
  'Safe! Keep Your Score'
];

function loadInitialOptions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CHALLENGES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((s) => typeof s === 'string' && s.trim().length > 0);
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_CHALLENGES;
}

export default function ArenaMagic8BallModal({ isOpen, onClose }) {
  const [options, setOptions] = useState(loadInitialOptions);
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [newOptionText, setNewOptionText] = useState('');
  const [editingIndex, setEditingIndex] = useState(null);
  const [editingText, setEditingText] = useState('');

  const [isShaking, setIsShaking] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);
  const [avoidRepeat, setAvoidRepeat] = useState(true);
  const [usedIndices, setUsedIndices] = useState([]);
  const shakeTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [options]);

  useEffect(() => {
    if (!isOpen) {
      clearTimeout(shakeTimerRef.current);
      setIsShaking(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      clearTimeout(shakeTimerRef.current);
      soundManager.stopAll();
    };
  }, []);

  const handleAddOption = (e) => {
    e.preventDefault();
    const cleaned = newOptionText.trim();
    if (!cleaned) return;
    setOptions((prev) => [...prev, cleaned]);
    setNewOptionText('');
  };

  const handleStartEdit = (idx) => {
    setEditingIndex(idx);
    setEditingText(options[idx]);
  };

  const handleSaveEdit = () => {
    if (editingIndex === null) return;
    const cleaned = editingText.trim();
    if (!cleaned) return;
    setOptions((prev) => prev.map((item, i) => (i === editingIndex ? cleaned : item)));
    setEditingIndex(null);
    setEditingText('');
  };

  const handleDeleteOption = (idx) => {
    if (options.length <= 1) return;
    const removed = options[idx];
    setOptions((prev) => prev.filter((_, i) => i !== idx));
    setUsedIndices([]);
    if (selectedOption === removed) {
      setSelectedOption(null);
    }
    if (editingIndex === idx) {
      setEditingIndex(null);
      setEditingText('');
    }
  };

  const handleResetDefaults = () => {
    setOptions(DEFAULT_CHALLENGES);
    setUsedIndices([]);
    setSelectedOption(null);
    setEditingIndex(null);
  };

  const shakeBall = () => {
    if (isShaking || options.length === 0) return;
    setIsShaking(true);
    setSelectedOption(null);
    soundManager.playSfx(flipMp3, 0.85);

    let candidateIndices = options.map((_, i) => i);
    if (avoidRepeat && options.length > 1) {
      const remaining = candidateIndices.filter((i) => !usedIndices.includes(i));
      candidateIndices = remaining.length > 0 ? remaining : options.map((_, i) => i);
    }

    const pickedIdx = candidateIndices[Math.floor(Math.random() * candidateIndices.length)];

    clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => {
      setIsShaking(false);
      setSelectedOption(options[pickedIdx]);
      setUsedIndices((prev) => {
        const next = prev.includes(pickedIdx) ? [pickedIdx] : [...prev, pickedIdx];
        return next.length >= options.length ? [] : next;
      });
      soundManager.playSfx(winMp3, 0.9);
    }, 1100);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chance-8ball-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn"
    >
      <div className="relative w-full max-w-xl gsc-panel border-purple-500/40 p-6 md:p-8 flex flex-col items-center max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          disabled={isShaking}
          className="gsc-btn-secondary absolute top-4 right-4 py-1.5 px-3 text-xs"
        >
          <SvgEmoji name="close" size={14} /> Close
        </button>

        {/* HEADER */}
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 bg-purple-500/15 border border-purple-500/35 px-3 py-1 rounded-lg text-purple-300 text-xs font-bold uppercase tracking-wider mb-2">
            <SvgEmoji name="target" size={14} />
            <span>Chance · Magic 8-Ball</span>
          </div>
          <h2 id="chance-8ball-title" className="text-xl md:text-2xl font-extrabold text-gsc-text-primary">
            Challenge Oracle
          </h2>
          <p className="text-sm text-gsc-text-secondary mt-1">
            Shake the 8-Ball for a live twist. Edit challenges in real time anytime.
          </p>
        </div>

        {/* STAGE / MANAGE MODE SWITCH */}
        <div className="w-full flex items-center justify-between gsc-inset px-3.5 py-2 mb-4">
          <span className="text-xs font-mono font-bold gsc-tabular text-gsc-text-secondary">
            Active Challenges: <strong className="text-purple-300">{options.length}</strong>
          </span>
          <button
            type="button"
            disabled={isShaking}
            onClick={() => setIsManageOpen((v) => !v)}
            className="text-xs font-bold text-gsc-gold-text hover:underline cursor-pointer inline-flex items-center gap-1"
          >
            <SvgEmoji name="gear" size={13} />
            {isManageOpen ? 'Back to 8-Ball' : 'Manage Challenges'}
          </button>
        </div>

        {isManageOpen ? (
          /* REAL-TIME CRUD MANAGER PANEL */
          <div className="w-full flex flex-col gap-3 animate-fadeIn">
            <form onSubmit={handleAddOption} className="flex gap-2">
              <input
                type="text"
                value={newOptionText}
                onChange={(e) => setNewOptionText(e.target.value)}
                maxLength={80}
                placeholder="Add a new challenge or twist…"
                className="flex-1 bg-gsc-inset border border-gsc-border-strong rounded-xl px-3.5 py-2 text-xs font-semibold text-gsc-text-primary placeholder:text-gsc-text-muted focus:outline-none focus:border-purple-400"
              />
              <button
                type="submit"
                disabled={!newOptionText.trim()}
                className="gsc-btn-primary py-2 px-4 text-xs"
              >
                <SvgEmoji name="plus" size={13} /> Add
              </button>
            </form>

            <div className="flex items-center justify-between text-xs px-1">
              <label className="inline-flex items-center gap-2 text-gsc-text-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={avoidRepeat}
                  onChange={(e) => {
                    setAvoidRepeat(e.target.checked);
                    setUsedIndices([]);
                  }}
                  className="accent-indigo-500 cursor-pointer"
                />
                <span>Avoid repeating until all challenges appear</span>
              </label>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="text-xs font-bold text-gsc-text-muted hover:text-gsc-text-primary cursor-pointer"
              >
                Reset Defaults
              </button>
            </div>

            <div className="w-full max-h-60 overflow-y-auto space-y-2 pr-1">
              {options.map((opt, idx) => {
                const isEditing = editingIndex === idx;
                return (
                  <div
                    key={`${idx}-${opt.slice(0, 12)}`}
                    className="gsc-card px-3 py-2 flex items-center justify-between gap-2 border-gsc-border-subtle"
                  >
                    {isEditing ? (
                      <>
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit();
                            if (e.key === 'Escape') setEditingIndex(null);
                          }}
                          autoFocus
                          maxLength={80}
                          className="flex-1 bg-gsc-inset border border-indigo-400 rounded-lg px-2.5 py-1 text-xs font-semibold text-gsc-text-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          className="px-2.5 py-1 rounded-lg bg-gsc-success text-white text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(null)}
                          className="px-2 py-1 rounded-lg bg-gsc-inset text-gsc-text-secondary text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="text-xs font-semibold text-gsc-text-primary text-left flex-1 break-words">
                          <span className="font-mono text-gsc-text-muted mr-2">#{idx + 1}</span>
                          {opt}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(idx)}
                            className="px-2 py-1 rounded-lg bg-gsc-inset hover:bg-indigo-500/20 text-gsc-accent-text text-[11px] font-bold cursor-pointer border border-gsc-border-subtle"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={options.length <= 1}
                            onClick={() => handleDeleteOption(idx)}
                            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-400 hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                            title={options.length <= 1 ? 'At least 1 challenge is required' : 'Delete challenge'}
                          >
                            <SvgEmoji name="trash" size={12} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                className="gsc-btn-gold px-6 py-2.5 text-xs"
              >
                Done · Return to 8-Ball
              </button>
            </div>
          </div>
        ) : (
          /* LIVE 8-BALL STAGE */
          <>
            <div className="my-2 flex items-center justify-center">
              <button
                type="button"
                onClick={shakeBall}
                disabled={isShaking}
                title="Click to shake the Magic 8-Ball"
                className={`relative w-64 h-64 md:w-72 md:h-72 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-300 select-none ${
                  isShaking ? 'gsc-motion-wiggle scale-95' : 'hover:scale-[1.02] active:scale-[0.98]'
                }`}
                style={{
                  background:
                    'radial-gradient(circle at 30% 24%, #475569 0%, #1e293b 18%, #090b10 56%, #020305 100%)',
                  boxShadow:
                    '0 22px 50px rgba(0,0,0,0.8), inset 0 -14px 28px rgba(99,102,241,0.22), inset 0 8px 18px rgba(255,255,255,0.16)'
                }}
              >
                {/* SPECULAR STUDIO HIGHLIGHT */}
                <div
                  className="absolute top-6 left-10 w-20 h-10 rounded-full pointer-events-none opacity-25"
                  style={{
                    background: 'radial-gradient(ellipse, #ffffff 0%, transparent 72%)',
                    transform: 'rotate(-24deg)'
                  }}
                />

                {/* CENTER WINDOW */}
                {selectedOption && !isShaking ? (
                  <div
                    className="w-36 h-36 md:w-40 md:h-40 rounded-full flex items-center justify-center p-3 border-4 border-slate-800 shadow-inner animate-fadeIn relative overflow-hidden"
                    style={{
                      background: 'radial-gradient(circle at 50% 45%, #1e1b4b 0%, #090d24 78%, #02040d 100%)'
                    }}
                  >
                    {/* ICONIC BLUE ORACLE TRIANGLE */}
                    <svg
                      viewBox="0 0 120 120"
                      className="absolute inset-0 w-full h-full opacity-90 pointer-events-none"
                      aria-hidden="true"
                    >
                      <polygon
                        points="60,12 108,96 12,96"
                        fill="#1d4ed8"
                        stroke="#60a5fa"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="relative z-10 text-[11px] md:text-xs font-extrabold uppercase tracking-wide text-white text-center leading-tight px-3 pt-4 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                      {selectedOption}
                    </span>
                  </div>
                ) : (
                  <div className="w-28 h-28 md:w-32 md:h-32 rounded-full bg-slate-100 border-4 border-slate-300 shadow-inner flex items-center justify-center">
                    <span
                      className={`font-black text-slate-950 leading-none select-none ${
                        isShaking ? 'text-4xl animate-pulse' : 'text-6xl'
                      }`}
                    >
                      {isShaking ? '…' : '8'}
                    </span>
                  </div>
                )}
              </button>
            </div>

            {/* SELECTED CHALLENGE READOUT FOR PROJECTOR LEGIBILITY */}
            <div className="w-full mt-3 flex flex-col items-center">
              {selectedOption && !isShaking ? (
                <div className="w-full bg-purple-500/15 border border-purple-400/45 rounded-xl p-3.5 text-center animate-fadeIn mb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-300 inline-flex items-center gap-1.5">
                    <SvgEmoji name="sparkles" size={14} /> Selected Challenge
                  </span>
                  <h3 className="text-lg md:text-xl font-extrabold text-gsc-text-primary mt-0.5">
                    {selectedOption}
                  </h3>
                </div>
              ) : (
                <div className="h-6 mb-3 text-xs text-gsc-text-secondary font-semibold uppercase tracking-wider">
                  {isShaking ? 'Shaking the 8-Ball…' : 'Click the 8-Ball or press Shake'}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={shakeBall}
                  disabled={isShaking || options.length === 0}
                  className="gsc-btn-gold px-7 py-3"
                >
                  {isShaking ? (
                    <>
                      <SvgEmoji name="vortex" size={16} /> Shaking…
                    </>
                  ) : selectedOption ? (
                    <>
                      <SvgEmoji name="refresh" size={16} /> Shake Again
                    </>
                  ) : (
                    <>
                      <SvgEmoji name="sparkles" size={16} /> Shake 8-Ball
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isShaking}
                  className="gsc-btn-secondary px-5 py-3"
                >
                  Back to Arena
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
