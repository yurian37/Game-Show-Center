import React, { useState, useEffect, useRef } from 'react';
import Modal from '../Modal';
import SvgEmoji from '../SvgEmoji';
import soundManager from '../../services/soundManager';

export default function ArenaCoinFlipModal({
  isOpen,
  onClose,
  viewRole = 'host',
  syncedState = null,
  onEmitState,
}) {
  const isAudience = viewRole === 'audience';

  const [headsLabel, setHeadsLabel] = useState('Heads');
  const [tailsLabel, setTailsLabel] = useState('Tails');
  const [showCustomize, setShowCustomize] = useState(false);

  const [isFlipping, setIsFlipping] = useState(false);
  const [rotationY, setRotationY] = useState(0);
  const [result, setResult] = useState(null); // 'heads' | 'tails' | null
  const [tally, setTally] = useState({ heads: 0, tails: 0 });
  const timerRef = useRef(null);
  const onEmitStateRef = useRef(onEmitState);

  useEffect(() => {
    onEmitStateRef.current = onEmitState;
  }, [onEmitState]);

  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      if (!isAudience) {
        soundManager.stopAll();
      }
    };
  }, [isAudience]);

  // Emit public state from Host to Screen 2
  useEffect(() => {
    if (isAudience || !isOpen) return;
    onEmitStateRef.current?.({
      headsLabel,
      tailsLabel,
      isFlipping,
      rotationY,
      result,
      tally,
    });
  }, [isAudience, isOpen, headsLabel, tailsLabel, isFlipping, rotationY, result, tally]);

  const effectiveHeadsLabel = isAudience
    ? (typeof syncedState?.headsLabel === 'string' ? syncedState.headsLabel : 'Heads')
    : headsLabel;
  const effectiveTailsLabel = isAudience
    ? (typeof syncedState?.tailsLabel === 'string' ? syncedState.tailsLabel : 'Tails')
    : tailsLabel;
  const effectiveIsFlipping = isAudience ? Boolean(syncedState?.isFlipping) : isFlipping;
  const effectiveRotationY = isAudience
    ? (Number.isFinite(Number(syncedState?.rotationY)) ? Number(syncedState.rotationY) : 0)
    : rotationY;
  const effectiveResult = isAudience ? (syncedState?.result ?? null) : result;
  const effectiveTally = isAudience
    ? {
        heads: Number(syncedState?.tally?.heads) || 0,
        tails: Number(syncedState?.tally?.tails) || 0,
      }
    : tally;

  const flipCoin = () => {
    if (isAudience || isFlipping) return;
    setIsFlipping(true);
    setResult(null);

    soundManager.playDynamicSfx('flipcoin', 'flip', 0.9);

    const outcome = Math.random() < 0.5 ? 'heads' : 'tails';
    // Ensure at least 5 full spins (1800deg) and land on 0 (heads) or 180 (tails)
    const nextBase = Math.ceil(rotationY / 360) * 360 + 1800;
    const targetRotation = outcome === 'heads' ? nextBase : nextBase + 180;
    setRotationY(targetRotation);

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setIsFlipping(false);
      setResult(outcome);
      setTally((prev) => ({ ...prev, [outcome]: prev[outcome] + 1 }));
      soundManager.playDynamicSfx('flipcoin', 'win', 0.85);
    }, 1500);
  };

  if (!isOpen) return null;

  const cleanHeads = effectiveHeadsLabel.trim() || 'Heads';
  const cleanTails = effectiveTailsLabel.trim() || 'Tails';

  return (
    <Modal
      isOpen={isOpen}
      onClose={isAudience ? undefined : onClose}
      canClose={!isAudience && !effectiveIsFlipping}
      closeOnBackdrop={!isAudience}
      closeOnEscape={!isAudience}
      ariaLabelledBy="chance-coin-title"
      panelClassName="relative w-full max-w-lg gsc-panel border-emerald-500/35 p-6 md:p-8 flex flex-col items-center max-h-[90vh] overflow-y-auto"
    >
        {!isAudience && (
          <button
            type="button"
            onClick={onClose}
            disabled={effectiveIsFlipping}
            aria-label="Close Coin Flip modal"
            className="gsc-btn-secondary absolute top-4 right-4 py-2 px-3.5 text-xs"
          >
            <SvgEmoji name="close" size={14} /> Close
          </button>
        )}

        {/* HEADER */}
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-lg text-gsc-success-text text-xs font-bold uppercase tracking-wider mb-2">
            <SvgEmoji name="circle-dot" size={14} />
            <span>Chance · Coin Flip</span>
          </div>
          <h2 id="chance-coin-title" className="text-xl md:text-2xl font-extrabold text-gsc-text-primary">
            Heads or Tails
          </h2>
          {!isAudience && (
            <p className="text-sm text-gsc-text-secondary mt-1">
              Instant 50 / 50 tie-breaker for turns, duels, or bonus rounds.
            </p>
          )}
        </div>

        {/* TALLY + OPTIONAL LABEL CUSTOMIZER TOGGLE (EDIT HOST ONLY) */}
        <div className="w-full flex items-center justify-between gsc-inset px-3.5 py-2 mb-4">
          <span className="text-xs font-mono font-bold gsc-tabular text-gsc-text-secondary">
            {cleanHeads}: <strong className="text-gsc-gold-text">{effectiveTally.heads}</strong> · {cleanTails}:{' '}
            <strong className="text-gsc-accent-text">{effectiveTally.tails}</strong>
          </span>
          {!isAudience && (
            <button
              type="button"
              disabled={effectiveIsFlipping}
              onClick={() => setShowCustomize((v) => !v)}
              className="min-h-[44px] px-2 text-xs font-bold text-gsc-accent-text hover:underline cursor-pointer"
            >
              {showCustomize ? 'Hide Labels' : 'Customize Sides'}
            </button>
          )}
        </div>

        {!isAudience && showCustomize && (
          <div className="w-full grid grid-cols-2 gap-2.5 mb-4 animate-fadeIn">
            <div>
              <label htmlFor="coin-heads-input" className="block text-[10px] font-bold uppercase text-gsc-gold-text mb-1">
                Heads Side
              </label>
              <input
                id="coin-heads-input"
                type="text"
                maxLength={20}
                value={headsLabel}
                onChange={(e) => setHeadsLabel(e.target.value)}
                placeholder="Heads"
                className="gsc-input text-xs font-bold"
              />
            </div>
            <div>
              <label htmlFor="coin-tails-input" className="block text-[10px] font-bold uppercase text-gsc-accent-text mb-1">
                Tails Side
              </label>
              <input
                id="coin-tails-input"
                type="text"
                maxLength={20}
                value={tailsLabel}
                onChange={(e) => setTailsLabel(e.target.value)}
                placeholder="Tails"
                className="gsc-input text-xs font-bold"
              />
            </div>
          </div>
        )}

        {/* 3D METALLIC COIN */}
        <div className="my-4 flex items-center justify-center" style={{ perspective: '1000px' }}>
          <div
            className="relative w-44 h-44 md:w-48 md:h-48"
            style={{
              transformStyle: 'preserve-3d',
              transform: `rotateY(${effectiveRotationY}deg) ${effectiveIsFlipping ? 'scale(1.06)' : 'scale(1)'}`,
              transition: effectiveIsFlipping
                ? 'transform 1.5s cubic-bezier(0.22, 1, 0.36, 1)'
                : 'transform 0.3s ease'
            }}
          >
            {/* FRONT FACE: HEADS (GOLD) */}
            <div
              className="absolute inset-0 rounded-full flex flex-col items-center justify-center p-4 text-center border-4 border-amber-300 shadow-[0_0_35px_rgba(245,158,11,0.35)]"
              style={{
                backfaceVisibility: 'hidden',
                background: 'radial-gradient(circle at 30% 25%, #fde68a 0%, #f59e0b 55%, #b45309 100%)'
              }}
            >
              <div className="w-full h-full rounded-full border-2 border-dashed border-amber-950/35 flex flex-col items-center justify-center gap-1 px-2">
                <SvgEmoji name="crown" size={34} />
                <span className="text-lg font-black uppercase tracking-wider text-slate-950 leading-tight break-words max-w-full">
                  {cleanHeads}
                </span>
              </div>
            </div>

            {/* BACK FACE: TAILS (INDIGO SILVER) */}
            <div
              className="absolute inset-0 rounded-full flex flex-col items-center justify-center p-4 text-center border-4 border-indigo-300 shadow-[0_0_35px_rgba(99,102,241,0.35)]"
              style={{
                backfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
                background: 'radial-gradient(circle at 30% 25%, #e0e7ff 0%, #6366f1 55%, #312e81 100%)'
              }}
            >
              <div className="w-full h-full rounded-full border-2 border-dashed border-white/35 flex flex-col items-center justify-center gap-1 px-2">
                <SvgEmoji name="star" size={34} />
                <span className="text-lg font-black uppercase tracking-wider text-white leading-tight break-words max-w-full drop-shadow">
                  {cleanTails}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* RESULT + ACTIONS */}
        <div className="w-full mt-3 flex flex-col items-center">
          {effectiveResult ? (
            <div className="w-full bg-amber-500/15 border border-amber-400/45 rounded-xl p-3 text-center animate-fadeIn mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-gsc-gold-text inline-flex items-center gap-1.5">
                <SvgEmoji name="party" size={14} /> Coin Landed On
              </span>
              <h3 className="text-2xl font-extrabold text-gsc-text-primary mt-0.5">
                {effectiveResult === 'heads' ? cleanHeads : cleanTails}
              </h3>
            </div>
          ) : (
            <div className="h-6 mb-3 text-xs text-gsc-text-secondary font-semibold uppercase tracking-wider">
              {effectiveIsFlipping ? 'Flipping coin…' : 'Ready to flip'}
            </div>
          )}

          {!isAudience && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={flipCoin}
                disabled={effectiveIsFlipping}
                className="gsc-btn-gold px-7 py-3"
              >
                {effectiveIsFlipping ? (
                  <>
                    <SvgEmoji name="vortex" size={16} /> Flipping…
                  </>
                ) : effectiveResult ? (
                  <>
                    <SvgEmoji name="refresh" size={16} /> Flip Again
                  </>
                ) : (
                  <>
                    <SvgEmoji name="lightning" size={16} /> Flip Coin
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={effectiveIsFlipping}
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
