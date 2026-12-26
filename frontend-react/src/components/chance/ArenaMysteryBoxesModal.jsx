import React, { useState, useEffect, useRef } from 'react';
import Modal from '../Modal';
import SvgEmoji from '../SvgEmoji';
import soundManager from '../../services/soundManager';

const STORAGE_KEY = 'gsc_chance_mystery_boxes_v1';
const BOX_COUNTS = [3, 4, 5, 6];

const DEFAULT_PRIZES = [
  { id: 'box_1', text: '+30 Bonus Points!', type: 'bonus' },
  { id: 'box_2', text: 'Double Points Next Round (×2)', type: 'bonus' },
  { id: 'box_3', text: 'Steal 15 pts from Leader', type: 'twist' },
  { id: 'box_4', text: 'Swap Score with a Rival', type: 'twist' },
  { id: 'box_5', text: 'Empty Box — Safe!', type: 'trap' },
  { id: 'box_6', text: '-10 Points Trap!', type: 'trap' }
];

const TYPE_STYLES = {
  bonus: {
    label: 'Bonus',
    badge: 'bg-emerald-500/20 text-gsc-success-text border-emerald-400/45',
    card: 'bg-emerald-500/15 border-emerald-400/60 shadow-[0_0_24px_rgba(16,185,129,0.25)]',
    icon: 'trophy'
  },
  twist: {
    label: 'Twist',
    badge: 'bg-purple-500/20 text-purple-800 dark:text-purple-300 border-purple-500/45',
    card: 'bg-purple-500/15 border-purple-500/60 shadow-[0_0_24px_rgba(168,85,247,0.22)]',
    icon: 'lightning'
  },
  trap: {
    label: 'Trap',
    badge: 'bg-rose-500/20 text-gsc-danger-text border-rose-400/45',
    card: 'bg-rose-500/15 border-rose-400/60 shadow-[0_0_24px_rgba(244,63,94,0.22)]',
    icon: 'warning'
  }
};

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadSavedConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { boxCount: 4, prizes: DEFAULT_PRIZES };
    const parsed = JSON.parse(raw);
    const validCount = BOX_COUNTS.includes(parsed?.boxCount) ? parsed.boxCount : 4;
    const validPrizes =
      Array.isArray(parsed?.prizes) && parsed.prizes.length >= 6
        ? parsed.prizes.slice(0, 6).map((item, idx) => ({
            id: item?.id || `box_${idx + 1}`,
            text: typeof item?.text === 'string' && item.text.trim() ? item.text : DEFAULT_PRIZES[idx].text,
            type: TYPE_STYLES[item?.type] ? item.type : DEFAULT_PRIZES[idx].type
          }))
        : DEFAULT_PRIZES;
    return { boxCount: validCount, prizes: validPrizes };
  } catch {
    return { boxCount: 4, prizes: DEFAULT_PRIZES };
  }
}

export default function ArenaMysteryBoxesModal({
  isOpen,
  onClose,
  viewRole = 'host',
  syncedState = null,
  onEmitState,
}) {
  const isAudience = viewRole === 'audience';

  const [initialConfig] = useState(() => loadSavedConfig());
  const [boxCount, setBoxCount] = useState(initialConfig.boxCount);
  const [prizes, setPrizes] = useState(initialConfig.prizes);
  const [boardOrder, setBoardOrder] = useState(() =>
    shuffleArray(initialConfig.prizes.slice(0, initialConfig.boxCount))
  );
  const [openedIds, setOpenedIds] = useState(() => new Set());
  const [openingId, setOpeningId] = useState(null);
  const [lastRevealed, setLastRevealed] = useState(null);
  const [isManageOpen, setIsManageOpen] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);

  const openTimerRef = useRef(null);
  const shuffleTimerRef = useRef(null);
  const onEmitStateRef = useRef(onEmitState);

  useEffect(() => {
    onEmitStateRef.current = onEmitState;
  }, [onEmitState]);

  useEffect(() => {
    if (isAudience) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ boxCount, prizes }));
    } catch {
      // Ignore storage errors in private mode
    }
  }, [isAudience, boxCount, prizes]);

  useEffect(() => {
    return () => {
      clearTimeout(openTimerRef.current);
      clearTimeout(shuffleTimerRef.current);
      if (!isAudience) {
        soundManager.stopAll();
      }
    };
  }, [isAudience]);

  // Emit strictly sanitized public boxes state:
  // CLOSED OR OPENING BOXES NEVER INCLUDE `text` OR `type` IN `syncedState`!
  useEffect(() => {
    if (isAudience || !isOpen) return;

    const publicBoxes = boardOrder.map((box, idx) => {
      const isOpened = openedIds.has(box.id);
      if (isOpened) {
        return {
          id: box.id,
          boxNumber: idx + 1,
          isOpened: true,
          isOpening: false,
          text: box.text,
          type: box.type,
        };
      }
      return {
        id: box.id,
        boxNumber: idx + 1,
        isOpened: false,
        isOpening: openingId === box.id,
      };
    });

    onEmitStateRef.current?.({
      boxCount,
      boxes: publicBoxes,
      isShuffling,
      lastRevealed: lastRevealed
        ? {
            id: lastRevealed.id,
            boxNumber: lastRevealed.boxNumber,
            text: lastRevealed.text,
            type: lastRevealed.type,
          }
        : null,
    });
  }, [isAudience, isOpen, boxCount, boardOrder, openedIds, openingId, isShuffling, lastRevealed]);

  const syncAndShuffleBoard = (nextCount = boxCount, nextPrizes = prizes, playAudio = true) => {
    if (isAudience || openingId || isShuffling) return;
    setIsShuffling(true);
    setOpenedIds(new Set());
    setLastRevealed(null);

    if (playAudio) {
      soundManager.playDynamicSfx('roulette', 'flip', 0.8);
    }

    clearTimeout(shuffleTimerRef.current);
    shuffleTimerRef.current = setTimeout(() => {
      setBoardOrder(shuffleArray(nextPrizes.slice(0, nextCount)));
      setIsShuffling(false);
    }, 360);
  };

  const handleBoxCountChange = (count) => {
    if (isAudience || openingId || isShuffling) return;
    setBoxCount(count);
    setOpenedIds(new Set());
    setLastRevealed(null);
    setBoardOrder(shuffleArray(prizes.slice(0, count)));
  };

  const handleOpenBox = (box, boxNumber) => {
    if (isAudience || openingId || isShuffling || openedIds.has(box.id)) return;
    setOpeningId(box.id);
    soundManager.playDynamicSfx('roulette', 'flip', 0.85);

    clearTimeout(openTimerRef.current);
    openTimerRef.current = setTimeout(() => {
      setOpeningId(null);
      setOpenedIds((prev) => {
        const next = new Set(prev);
        next.add(box.id);
        return next;
      });
      setLastRevealed({ ...box, boxNumber });
      soundManager.playDynamicSfx('roulette', 'win', 0.9);
    }, 620);
  };

  const handleRevealAll = () => {
    if (isAudience || openingId || isShuffling) return;
    setOpenedIds(new Set(boardOrder.map((b) => b.id)));
    soundManager.playDynamicSfx('roulette', 'win', 0.75);
  };

  const handlePrizeChange = (idx, field, value) => {
    if (isAudience) return;
    const nextPrizes = prizes.map((item, i) =>
      i === idx ? { ...item, [field]: value } : item
    );
    setPrizes(nextPrizes);
    setBoardOrder((prev) =>
      prev.map((box) => {
        const updated = nextPrizes.find((p) => p.id === box.id);
        return updated || box;
      })
    );
  };

  const handleResetDefaults = () => {
    if (isAudience) return;
    setPrizes(DEFAULT_PRIZES);
    setOpenedIds(new Set());
    setLastRevealed(null);
    setBoardOrder(shuffleArray(DEFAULT_PRIZES.slice(0, boxCount)));
  };

  if (!isOpen) return null;

  const effectiveBoxCount = isAudience
    ? (BOX_COUNTS.includes(syncedState?.boxCount) ? syncedState.boxCount : 4)
    : boxCount;
  const effectiveIsShuffling = isAudience ? Boolean(syncedState?.isShuffling) : isShuffling;
  const effectiveLastRevealed = isAudience ? (syncedState?.lastRevealed ?? null) : lastRevealed;

  const displayBoxes = isAudience
    ? (Array.isArray(syncedState?.boxes) && syncedState.boxes.length > 0
        ? syncedState.boxes
        : Array.from({ length: effectiveBoxCount }, (_, idx) => ({
            id: `sealed_${idx + 1}`,
            boxNumber: idx + 1,
            isOpened: false,
            isOpening: false,
          })))
    : boardOrder.map((box, idx) => ({
        id: box.id,
        boxNumber: idx + 1,
        isOpened: openedIds.has(box.id),
        isOpening: openingId === box.id,
        text: box.text,
        type: box.type,
        rawBox: box,
      }));

  const openedCount = displayBoxes.filter((b) => b.isOpened).length;
  const isBusy = isAudience
    ? (effectiveIsShuffling || displayBoxes.some((b) => b.isOpening))
    : (Boolean(openingId) || isShuffling);
  const allRevealed = displayBoxes.length > 0 && openedCount >= displayBoxes.length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isAudience ? undefined : onClose}
      canClose={!isAudience && !isBusy}
      closeOnBackdrop={!isAudience}
      closeOnEscape={!isAudience}
      ariaLabelledBy="chance-mystery-title"
      panelClassName="relative w-full max-w-2xl gsc-panel border-amber-500/40 p-6 md:p-8 flex flex-col items-center max-h-[90vh] overflow-y-auto"
    >
        {!isAudience && (
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close Mystery Boxes modal"
            className="gsc-btn-secondary absolute top-4 right-4 py-2 px-3.5 text-xs"
          >
            <SvgEmoji name="close" size={14} /> Close
          </button>
        )}

        {/* HEADER */}
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-2 bg-amber-500/15 border border-amber-500/35 px-3 py-1 rounded-lg text-gsc-gold-text text-xs font-bold uppercase tracking-wider mb-2">
            <SvgEmoji name="inbox" size={14} />
            <span>Chance · Mystery Boxes</span>
          </div>
          <h2 id="chance-mystery-title" className="text-xl md:text-2xl font-extrabold text-gsc-text-primary">
            Pick a Mystery Box
          </h2>
          {!isAudience && (
            <p className="text-sm text-gsc-text-secondary mt-1">
              Select a sealed box to reveal a surprise bonus, twist, or trap. Customize rewards live anytime.
            </p>
          )}
        </div>

        {/* CONTROL STRIP (HOST ONLY) */}
        {!isAudience && (
          <div className="w-full flex flex-wrap items-center justify-between gap-2 gsc-inset px-3.5 py-2.5 mb-5">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono font-bold text-gsc-text-muted mr-1">Boxes:</span>
              {BOX_COUNTS.map((count) => (
                <button
                  key={count}
                  type="button"
                  disabled={isBusy}
                  aria-pressed={effectiveBoxCount === count}
                  onClick={() => handleBoxCountChange(count)}
                  className={`gsc-touch-target px-3 py-2 rounded-lg text-xs font-extrabold font-mono gsc-tabular cursor-pointer transition-all ${
                    effectiveBoxCount === count
                      ? 'bg-gsc-accent text-white border-2 border-indigo-400'
                      : 'gsc-interactive-card text-gsc-text-primary'
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => setIsManageOpen((v) => !v)}
              className="min-h-[44px] px-2 text-xs font-bold text-gsc-gold-text hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              <SvgEmoji name="gear" size={13} />
              {isManageOpen ? 'Back to Boxes' : 'Edit Rewards'}
            </button>
          </div>
        )}

        {!isAudience && isManageOpen ? (
          /* LIVE REWARDS EDITOR (HOST ONLY) */
          <div className="w-full flex flex-col gap-3 animate-fadeIn">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-gsc-text-secondary">
                Editing contents for the {boxCount} active boxes (shuffled when hidden):
              </span>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="text-xs font-bold text-gsc-text-muted hover:text-gsc-text-primary cursor-pointer"
              >
                Reset Defaults
              </button>
            </div>

            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {prizes.slice(0, boxCount).map((prize, idx) => (
                <div
                  key={prize.id}
                  className="gsc-card p-3 border-gsc-border-subtle flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                >
                  <span className="font-mono text-xs font-extrabold text-gsc-gold-text w-12 shrink-0">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={70}
                    value={prize.text}
                    onChange={(e) => handlePrizeChange(idx, 'text', e.target.value)}
                    placeholder={`Reward for Box #${idx + 1}…`}
                    className="gsc-input flex-1 text-xs font-semibold"
                  />
                  <div className="flex items-center gap-1 shrink-0">
                    {Object.entries(TYPE_STYLES).map(([typeKey, meta]) => (
                      <button
                        key={typeKey}
                        type="button"
                        aria-pressed={prize.type === typeKey}
                        onClick={() => handlePrizeChange(idx, 'type', typeKey)}
                        className={`min-h-[44px] px-2.5 py-1.5 rounded-md text-[11px] font-bold uppercase tracking-wider border cursor-pointer transition-all ${
                          prize.type === typeKey
                            ? meta.badge
                            : 'bg-gsc-inset text-gsc-text-muted border-gsc-border-subtle opacity-60 hover:opacity-100'
                        }`}
                      >
                        {meta.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsManageOpen(false);
                  syncAndShuffleBoard(boxCount, prizes, true);
                }}
                className="gsc-btn-gold px-6 py-2.5 text-xs"
              >
                <SvgEmoji name="refresh" size={14} /> Save &amp; Shuffle Boxes
              </button>
              <button
                type="button"
                onClick={() => setIsManageOpen(false)}
                className="gsc-btn-secondary px-5 py-2.5 text-xs"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* LIVE MYSTERY BOXES STAGE */
          <>
            <div
              className={`w-full grid gap-3.5 mb-5 ${
                effectiveBoxCount === 3
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : effectiveBoxCount === 4
                    ? 'grid-cols-2'
                    : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {displayBoxes.map((box) => {
                const { boxNumber, isOpened, isOpening } = box;
                const styleMeta = TYPE_STYLES[box.type] || TYPE_STYLES.bonus;

                const boxInner = isOpened ? (
                  <>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border mb-2 inline-flex items-center gap-1 ${styleMeta.badge}`}
                    >
                      <SvgEmoji name={styleMeta.icon} size={11} />
                      Box #{boxNumber} · {styleMeta.label}
                    </span>
                    <span className="text-sm md:text-base font-extrabold text-gsc-text-primary leading-snug">
                      {box.text}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="absolute top-2.5 left-3 text-[10px] font-mono font-bold uppercase tracking-widest text-gsc-text-muted">
                      BOX
                    </span>
                    <div
                      className={`w-14 h-14 rounded-2xl border flex items-center justify-center font-mono font-black text-2xl gsc-tabular mb-2 ${
                        isOpening
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-gsc-inset text-gsc-gold-text border-amber-500/35'
                      }`}
                    >
                      {isOpening ? '…' : String(boxNumber).padStart(2, '0')}
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-gsc-text-secondary">
                      {isOpening ? 'Opening…' : isAudience ? 'Sealed Box' : 'Click to Open'}
                    </span>
                  </>
                );

                const sharedClassName = `relative min-h-[132px] rounded-2xl border-2 p-4 flex flex-col items-center justify-center text-center transition-all duration-200 select-none ${
                  effectiveIsShuffling ? 'opacity-50 scale-95' : ''
                } ${
                  isOpening
                    ? 'gsc-motion-wiggle bg-amber-500/20 border-amber-500 shadow-[0_0_28px_rgba(245,158,11,0.45)]'
                    : isOpened
                      ? `${styleMeta.card} animate-fadeIn`
                      : 'gsc-interactive-card'
                }`;

                if (isAudience) {
                  return (
                    <div key={box.id} className={sharedClassName}>
                      {boxInner}
                    </div>
                  );
                }

                return (
                  <button
                    key={box.id}
                    type="button"
                    disabled={isBusy || isOpened}
                    onClick={() => handleOpenBox(box.rawBox, boxNumber)}
                    className={`${sharedClassName} ${
                      isOpening
                        ? 'cursor-wait'
                        : isOpened
                          ? 'cursor-default'
                          : 'hover:border-gsc-gold hover:-translate-y-1 cursor-pointer active:scale-[0.98]'
                    }`}
                  >
                    {boxInner}
                  </button>
                );
              })}
            </div>

            {/* LAST REVEALED BANNER */}
            {effectiveLastRevealed ? (
              <div className="w-full bg-amber-500/15 border border-amber-400/45 rounded-xl p-3.5 text-center animate-fadeIn mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-gsc-gold-text inline-flex items-center gap-1.5">
                  <SvgEmoji name="sparkles" size={14} /> Box #{effectiveLastRevealed.boxNumber} Revealed
                </span>
                <h3 className="text-lg md:text-xl font-extrabold text-gsc-text-primary mt-0.5">
                  {effectiveLastRevealed.text}
                </h3>
              </div>
            ) : (
              <div className="h-6 mb-3 text-xs text-gsc-text-secondary font-semibold uppercase tracking-wider">
                {effectiveIsShuffling
                  ? 'Shuffling boxes…'
                  : `${displayBoxes.length - openedCount} sealed box(es) remaining`}
              </div>
            )}

            {/* FOOTER ACTIONS (HOST ONLY) */}
            {!isAudience && (
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => syncAndShuffleBoard(boxCount, prizes, true)}
                  disabled={isBusy}
                  className="gsc-btn-gold px-5 py-2.5 text-xs"
                >
                  <SvgEmoji name="refresh" size={15} /> Shuffle &amp; Hide All
                </button>
                <button
                  type="button"
                  onClick={handleRevealAll}
                  disabled={isBusy || allRevealed}
                  className="gsc-btn-secondary px-4 py-2.5 text-xs"
                >
                  <SvgEmoji name="eye" size={15} /> Reveal All
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isBusy}
                  className="gsc-btn-secondary px-4 py-2.5 text-xs"
                >
                  Back to Arena
                </button>
              </div>
            )}
          </>
        )}
    </Modal>
  );
}
