import React, { useState, useEffect, useMemo, useRef } from 'react';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const FALLBACK_EVENTS = [
  { id: 'ev_1', title: 'Invention of the Wheel', year: -3500, description: 'Earliest records in Mesopotamia' },
  { id: 'ev_2', title: 'Gutenberg Printing Press', year: 1440, description: 'Revolution in printing and bookmaking' },
  { id: 'ev_3', title: 'Apollo 11 Moon Landing', year: 1969, description: 'First humans land on the Moon' },
  { id: 'ev_4', title: 'First Voyage of Columbus', year: 1492, description: 'Arrival in the Americas' },
  { id: 'ev_5', title: 'Discovery of Penicillin', year: 1928, description: 'Dawn of the modern antibiotic era' }
];

// Format year for display (e.g. -450 -> 450 BC, 1969 -> 1969 AD)
const formatYear = (year) => {
  const y = parseInt(year, 10);
  if (Number.isNaN(y)) return '';
  if (y < 0) return `${Math.abs(y)} BC`;
  return `${y} AD`;
};

// Subtle web audio chime for instant feedback
function playChime(isCorrect) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (isCorrect) {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(196, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch {
    // AudioContext may be restricted before user gesture
  }
}

function buildInitialTimelineState(rawEvents) {
  let pool = Array.isArray(rawEvents) && rawEvents.length >= 3 ? [...rawEvents] : [...FALLBACK_EVENTS];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const anchors = shuffled.splice(0, 2).sort((a, b) => a.year - b.year);
  return {
    timeline: anchors,
    deck: shuffled,
    currentEvent: shuffled.length > 0 ? shuffled[0] : null,
    currentPlayerIndex: 0,
    lastPlacedId: null,
    turnFeedback: null,
    isCompleted: false,
  };
}

function buildPositionHint(timeline, currentEvent) {
  if (!currentEvent || !Array.isArray(timeline) || timeline.length === 0) return '';
  if (currentEvent.year <= timeline[0].year) {
    return `Antes de ${formatYear(timeline[0].year)} (${timeline[0].title})`;
  }
  const last = timeline[timeline.length - 1];
  if (currentEvent.year >= last.year) {
    return `Después de ${formatYear(last.year)} (${last.title})`;
  }
  for (let i = 0; i < timeline.length - 1; i += 1) {
    if (currentEvent.year >= timeline[i].year && currentEvent.year <= timeline[i + 1].year) {
      return `Entre ${formatYear(timeline[i].year)} y ${formatYear(timeline[i + 1].year)}`;
    }
  }
  return '';
}

export default function TimeLinePlay({
  profiles = [],
  setupData = {},
  onSelectWinner,
  viewRole = 'host',
  syncedPublicState = null,
  onSyncState,
}) {
  const isAudience = viewRole === 'audience';

  const activeProfiles = useMemo(() => {
    return Array.isArray(profiles) && profiles.length > 0
      ? profiles
      : [{ id: 'p1', name: 'Player 1' }, { id: 'p2', name: 'Player 2' }];
  }, [profiles]);

  const rawEvents = useMemo(
    () => (Array.isArray(setupData?.events) ? setupData.events : []),
    [setupData]
  );

  const [matchState, setMatchState] = useState(() => buildInitialTimelineState(rawEvents));
  const timelineContainerRef = useRef(null);
  const onSyncStateRef = useRef(onSyncState);

  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  const {
    timeline,
    deck,
    currentEvent,
    currentPlayerIndex,
    lastPlacedId,
    turnFeedback,
    isCompleted,
  } = matchState;

  const activePlayer = activeProfiles[currentPlayerIndex] || activeProfiles[0];

  // Emit strictly separated publicState (NEVER include currentEvent.year before verification!)
  // and hostSecret (correct chronological order & years exclusively for Host)
  useEffect(() => {
    if (isAudience) return;

    const isVerified = Boolean(turnFeedback);
    const remainingCount = deck.length + (currentEvent && !isVerified ? 1 : 0);

    const publicState = {
      game: 'timeline',
      isCompleted,
      remainingCount,
      activePlayerName: activePlayer?.name || 'Player 1',
      lastPlacedId,
      turnFeedback: turnFeedback
        ? {
            correct: Boolean(turnFeedback.correct),
            message: turnFeedback.message,
          }
        : null,
      // Placed timeline milestones already have their years revealed on the axis
      timeline: timeline.map((ev) => ({
        id: ev.id,
        title: ev.title,
        description: ev.description || '',
        year: ev.year,
      })),
      // ANTI-SPOILER: `revealedYear` is strictly `null` until the host verifies placement!
      currentEvent: currentEvent
        ? {
            id: currentEvent.id,
            title: currentEvent.title,
            description: currentEvent.description || '',
            revealedYear: isVerified ? currentEvent.year : null,
          }
        : null,
    };

    let hostSecret = null;
    if (!isCompleted && currentEvent) {
      const combinedSorted = isVerified
        ? [...timeline]
        : [...timeline, currentEvent].sort((a, b) => a.year - b.year);

      hostSecret = {
        title: `TimeLine · Turno de ${activePlayer?.name || 'Player'}`,
        answer: `${currentEvent.title} — ${formatYear(currentEvent.year)}`,
        hint: isVerified
          ? 'Verificado y revelado en la Pantalla del Público.'
          : `Ubicación correcta: ${buildPositionHint(timeline, currentEvent)}`,
        details: combinedSorted.map(
          (ev, idx) => `${idx + 1}. ${formatYear(ev.year)} — ${ev.title}`
        ),
      };
    }

    onSyncStateRef.current?.({ publicState, hostSecret });
  }, [
    isAudience,
    timeline,
    deck.length,
    currentEvent,
    activePlayer,
    lastPlacedId,
    turnFeedback,
    isCompleted,
  ]);

  const handleRestartMatch = () => {
    if (isAudience) return;
    setMatchState(buildInitialTimelineState(rawEvents));
  };

  // Evaluate chosen slot (Host only)
  const handleSelectSlot = (slotIndex) => {
    if (isAudience || turnFeedback || !currentEvent || isCompleted) return;

    let isCorrect = false;
    if (slotIndex === 0) {
      isCorrect = currentEvent.year <= timeline[0].year;
    } else if (slotIndex === timeline.length) {
      isCorrect = currentEvent.year >= timeline[timeline.length - 1].year;
    } else {
      const prevYear = timeline[slotIndex - 1].year;
      const nextYear = timeline[slotIndex].year;
      isCorrect = currentEvent.year >= prevYear && currentEvent.year <= nextYear;
    }

    const playedCustom = soundManager.playDynamicSfx(
      'timeline',
      isCorrect ? 'place_correct' : 'place_wrong',
      0.85
    );
    if (!playedCustom && soundManager.shouldOutputAudio()) {
      playChime(isCorrect);
    }

    const feedback = isCorrect
      ? {
          correct: true,
          message: `CORRECT! ${currentEvent.title} occurred in ${formatYear(currentEvent.year)}. The host can award points in the Arena.`,
          chosenSlot: slotIndex
        }
      : {
          correct: false,
          message: `INCORRECT! ${currentEvent.title} occurred in ${formatYear(currentEvent.year)}.`,
          chosenSlot: slotIndex
        };

    const updatedTimeline = [...timeline, currentEvent].sort((a, b) => a.year - b.year);
    const updatedDeck = deck.slice(1);

    setMatchState((prev) => ({
      ...prev,
      turnFeedback: feedback,
      timeline: updatedTimeline,
      lastPlacedId: currentEvent.id,
      deck: updatedDeck,
    }));
  };

  // Next Turn Advance (Host only)
  const handleNextTurn = () => {
    if (isAudience) return;

    if (deck.length === 0) {
      setMatchState((prev) => ({
        ...prev,
        turnFeedback: null,
        isCompleted: true,
      }));
      soundManager.playDynamicSfx('timeline', 'round_complete', 0.9);
      if (onSelectWinner) {
        onSelectWinner(activePlayer);
      }
      return;
    }

    const nextPlayerIndex = (currentPlayerIndex + 1) % activeProfiles.length;
    setMatchState((prev) => ({
      ...prev,
      turnFeedback: null,
      currentPlayerIndex: nextPlayerIndex,
      currentEvent: prev.deck[0] || null,
    }));
  };

  // =========================================================================
  // AUDIENCE VIEW (STRICTLY READ-ONLY FROM syncedPublicState — ZERO SPOILERS)
  // =========================================================================
  if (isAudience) {
    const pub = syncedPublicState?.game === 'timeline' ? syncedPublicState : null;

    if (!pub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="hourglass" size={36} className="mb-3 text-gsc-gold-text" />
          <p className="text-sm font-bold">Preparando TimeLine…</p>
        </div>
      );
    }

    const pubTimeline = Array.isArray(pub.timeline) ? pub.timeline : [];

    return (
      <div className="w-full flex flex-col items-center select-none text-gsc-text-primary py-2">
        <div className="w-full max-w-4xl flex items-center justify-between gap-3 gsc-card px-6 py-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xl flex items-center justify-center"><SvgEmoji name="hourglass" /></span>
            <span className="font-black text-gsc-gold-text text-lg uppercase tracking-wider">TimeLine</span>
          </div>
          <span className="text-xs bg-gsc-elevated border border-gsc-border-subtle px-3 py-1.5 rounded-full font-mono text-gsc-text-secondary font-bold">
            {pub.remainingCount} milestones remaining
          </span>
        </div>

        {!pub.isCompleted ? (
          <div className="w-full max-w-5xl flex flex-col items-center gap-5">
            {pub.currentEvent && (
              <div className="w-full max-w-xl">
                <div
                  className={`relative overflow-hidden rounded-2xl p-6 border-2 transition-all duration-300 shadow-xl ${
                    pub.turnFeedback
                      ? pub.turnFeedback.correct
                        ? 'bg-gsc-success-soft border-emerald-600'
                        : 'bg-gsc-danger-soft border-rose-600'
                      : 'bg-gsc-surface border-amber-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs text-gsc-text-secondary font-bold">Milestone to place:</span>
                    <div
                      className={`font-mono text-base font-black px-3.5 py-1 rounded-xl border transition-all ${
                        pub.turnFeedback && pub.currentEvent.revealedYear !== null
                          ? 'bg-amber-400 text-[#1c170e] border-amber-500 scale-105'
                          : 'bg-gsc-gold-soft text-gsc-gold-text border-amber-600/40 animate-pulse'
                      }`}
                    >
                      {pub.turnFeedback && pub.currentEvent.revealedYear !== null
                        ? formatYear(pub.currentEvent.revealedYear)
                        : '??? Hidden Year'}
                    </div>
                  </div>

                  <h3 className="text-xl md:text-2xl font-black text-gsc-text-primary mb-2">
                    {pub.currentEvent.title}
                  </h3>
                  <p className="text-xs md:text-sm text-gsc-text-secondary leading-relaxed">
                    {pub.currentEvent.description}
                  </p>

                  {pub.turnFeedback && (
                    <div
                      className={`mt-4 p-3 rounded-xl text-center text-xs md:text-sm font-black border ${
                        pub.turnFeedback.correct
                          ? 'bg-gsc-surface text-gsc-success-text border-emerald-600/50'
                          : 'bg-gsc-surface text-gsc-danger-text border-rose-600/50'
                      }`}
                    >
                      {pub.turnFeedback.message}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* RESPONSIVE CHRONOLOGICAL MATRIX (NO HORIZONTAL SCROLLBAR ON PROJECTOR) */}
            <div className="w-full px-2 sm:px-4 pt-2 pb-4">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-gsc-text-muted mb-3 px-1">
                <span className="inline-flex items-center gap-1.5">
                  <SvgEmoji name="hourglass" size={13} /> Chronological Order ({pubTimeline.length})
                </span>
                <span className="font-mono text-gsc-gold-text">
                  Oldest → Newest
                </span>
              </div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 items-stretch">
                {pubTimeline.map((ev, idx) => {
                  const isNewlyPlaced = ev.id === pub.lastPlacedId;

                  return (
                    <div
                      key={ev.id || `${ev.title}_${idx}`}
                      className="flex flex-col items-center h-full"
                    >
                      <div
                        className={`w-full h-full min-h-[168px] rounded-2xl p-4 shadow-md flex flex-col justify-between gap-2.5 text-left transition-all duration-300 relative overflow-hidden ${
                          isNewlyPlaced
                            ? 'bg-gsc-surface border-2 border-amber-500 ring-4 ring-amber-400/35 shadow-xl'
                            : 'bg-gsc-elevated border border-gsc-border-strong'
                        }`}
                      >
                        {/* Subtle top chronological accent bar */}
                        <div
                          className={`absolute top-0 left-0 right-0 h-1 ${
                            isNewlyPlaced ? 'bg-amber-400' : 'bg-amber-500/45'
                          }`}
                        />

                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2 pt-0.5">
                            <span
                              className={`font-mono text-[10px] font-black px-2 py-0.5 rounded-md border ${
                                isNewlyPlaced
                                  ? 'bg-amber-400 text-[#1c170e] border-amber-500 animate-pulse'
                                  : 'bg-gsc-inset text-gsc-text-muted border-gsc-border-subtle'
                              }`}
                            >
                              {isNewlyPlaced ? (
                                <span className="inline-flex items-center gap-1">
                                  <SvgEmoji name="sparkles" size={11} /> #{idx + 1} New
                                </span>
                              ) : (
                                `#${idx + 1}`
                              )}
                            </span>

                            <span className="font-mono text-xs font-black text-gsc-gold-text bg-gsc-gold-soft px-2.5 py-0.5 rounded-lg border border-amber-600/35 gsc-tabular">
                              {formatYear(ev.year)}
                            </span>
                          </div>

                          <h4 className="text-sm sm:text-base font-extrabold text-gsc-text-primary leading-snug line-clamp-2">
                            {ev.title}
                          </h4>
                        </div>

                        {ev.description && (
                          <p className="text-xs text-gsc-text-secondary line-clamp-3 leading-relaxed">
                            {ev.description}
                          </p>
                        )}
                      </div>

                      {/* Subtle timeline node dot */}
                      <div
                        className={`w-3.5 h-3.5 rounded-full border-2 border-gsc-bg-canvas shadow-md -mt-2 z-10 ${
                          isNewlyPlaced ? 'bg-amber-400 ring-2 ring-amber-500 scale-125' : 'bg-amber-500/85'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-lg gsc-panel border-2 border-amber-500 p-8 text-center animate-fadeIn">
            <span className="text-5xl mb-3 flex items-center justify-center"><SvgEmoji name="scroll" size={48} /></span>
            <h3 className="text-2xl font-black text-gsc-text-primary mb-1">Timeline Completed!</h3>
            <p className="text-xs text-gsc-text-secondary">
              All configured historical milestones have been placed in history successfully.
            </p>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // HOST VIEW (FULL CONTROLS + SINGLE-SCREEN COMPATIBLE)
  // =========================================================================
  return (
    <div className="w-full flex flex-col items-center select-none text-gsc-text-primary py-2">
      {/* Header Banner: Game Title & Milestones Remaining */}
      <div className="w-full max-w-4xl flex items-center justify-between gap-3 gsc-card px-6 py-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xl flex items-center justify-center"><SvgEmoji name="hourglass" /></span>
          <span className="font-black text-gsc-gold-text text-lg uppercase tracking-wider">TimeLine</span>
        </div>
        <span className="text-xs bg-gsc-elevated border border-gsc-border-subtle px-3 py-1.5 rounded-full font-mono text-gsc-text-secondary font-bold">
          {deck.length + (currentEvent && !turnFeedback ? 1 : 0)} milestones remaining
        </span>
      </div>

      {/* Main Game Stage */}
      {!isCompleted ? (
        <div className="w-full max-w-5xl flex flex-col items-center gap-5">
          {/* Mystery Card to Place */}
          {currentEvent && (
            <div className="w-full max-w-lg">
              <div
                className={`relative overflow-hidden rounded-2xl p-5 border-2 transition-all duration-300 shadow-xl ${
                  turnFeedback
                    ? turnFeedback.correct
                      ? 'bg-gsc-success-soft border-emerald-600 animate-bounce'
                      : 'bg-gsc-danger-soft border-rose-600'
                    : 'bg-gsc-surface border-amber-500'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs text-gsc-text-secondary font-bold">Milestone to place:</span>
                  <div
                    className={`font-mono text-base font-black px-3 py-1 rounded-xl border transition-all ${
                      turnFeedback
                        ? 'bg-amber-400 text-[#1c170e] border-amber-500 scale-110'
                        : 'bg-gsc-gold-soft text-gsc-gold-text border-amber-600/40 animate-pulse'
                    }`}
                  >
                    {turnFeedback ? formatYear(currentEvent.year) : '??? Hidden Year'}
                  </div>
                </div>

                <h3 className="text-lg md:text-xl font-black text-gsc-text-primary mb-2">{currentEvent.title}</h3>
                <p className="text-xs md:text-sm text-gsc-text-secondary leading-relaxed">{currentEvent.description}</p>

                {turnFeedback && (
                  <div
                    className={`mt-4 p-3 rounded-xl text-center text-xs md:text-sm font-black border ${
                      turnFeedback.correct
                        ? 'bg-gsc-surface text-gsc-success-text border-emerald-600/50'
                        : 'bg-gsc-surface text-gsc-danger-text border-rose-600/50'
                    }`}
                  >
                    {turnFeedback.message}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Prompt / Next Turn Button */}
          {turnFeedback ? (
            <button
              type="button"
              onClick={handleNextTurn}
              className="gsc-btn-gold px-8 py-3 text-sm"
            >
              <span>Continue</span>
              <span className="text-base flex items-center"><SvgEmoji name="arrow-right" /></span>
            </button>
          ) : (
            <div className="text-xs font-bold text-gsc-text-secondary bg-gsc-elevated px-4 py-1.5 rounded-full border border-gsc-border-subtle">
              <SvgEmoji name="arrow-down" className="mr-1 inline" /> Click a slot <span className="text-gsc-gold-text font-black">[ + ]</span> to place the event in history:
            </div>
          )}

          {/* Horizontal Interactive Timeline Axis */}
          <div
            ref={timelineContainerRef}
            className="w-full overflow-x-auto pb-6 pt-3 px-4 flex items-center gap-2"
          >
            {/* Slot 0: Before first event */}
            <button
              type="button"
              disabled={!!turnFeedback}
              onClick={() => handleSelectSlot(0)}
              className={`flex-shrink-0 group flex flex-col items-center justify-center p-3 h-36 w-24 rounded-2xl border-2 border-dashed transition-all ${
                turnFeedback
                  ? 'opacity-40 cursor-not-allowed border-gsc-border-subtle bg-gsc-surface'
                  : 'cursor-pointer border-gsc-interactive-border hover:border-amber-500 bg-gsc-interactive hover:bg-gsc-interactive-hover shadow-md hover:scale-105 active:scale-95'
              }`}
              title="Place before first event"
            >
              <div className="w-8 h-8 rounded-full bg-gsc-gold-soft group-hover:bg-amber-400 group-hover:text-[#1c170e] text-gsc-gold-text border border-amber-600/40 flex items-center justify-center font-black text-lg transition-colors">
                +
              </div>
              <span className="text-[10px] font-black text-gsc-gold-text mt-2 text-center leading-tight">
                Before everything
              </span>
            </button>

            {/* Timeline Milestones with Interleaved Slots */}
            {timeline.map((ev, idx) => {
              const isNewlyPlaced = ev.id === lastPlacedId;

              return (
                <React.Fragment key={ev.id || `${ev.title}_${idx}`}>
                  {/* Milestone Card (Static display) */}
                  <div className="flex-shrink-0 flex flex-col items-center">
                    <div
                      className={`w-40 sm:w-44 rounded-2xl p-3 shadow-md flex flex-col justify-between h-40 transition-all duration-300 ${
                        isNewlyPlaced
                          ? 'bg-gsc-surface border-2 border-amber-500 ring-4 ring-amber-400/35 scale-105'
                          : 'bg-gsc-elevated border border-gsc-border-strong'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5 gap-1">
                          {isNewlyPlaced ? (
                            <span className="px-2 py-0.5 rounded bg-amber-400 text-[#1c170e] text-[10px] font-black animate-pulse">
                              <SvgEmoji name="sparkles" className="mr-1 inline" /> Just Placed
                            </span>
                          ) : (
                            <span className="text-[10px] text-gsc-text-muted font-bold">Milestone</span>
                          )}
                          <span className="font-mono text-xs font-black text-gsc-gold-text bg-gsc-gold-soft px-2 py-0.5 rounded border border-amber-600/35">
                            {formatYear(ev.year)}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-gsc-text-primary line-clamp-2 leading-snug">{ev.title}</h4>
                      </div>
                      <p className="text-[10px] text-gsc-text-secondary line-clamp-3 leading-tight">{ev.description}</p>
                    </div>

                    {/* Dot on Axis */}
                    <div
                      className={`w-4 h-4 rounded-full border-2 border-gsc-bg-canvas shadow-md -mt-2 z-10 ${
                        isNewlyPlaced ? 'bg-amber-400 ring-2 ring-amber-500 scale-125' : 'bg-amber-500'
                      }`}
                    />
                  </div>

                  {/* Slot between ev[idx] and ev[idx+1] */}
                  <button
                    type="button"
                    disabled={!!turnFeedback}
                    onClick={() => handleSelectSlot(idx + 1)}
                    className={`flex-shrink-0 group flex flex-col items-center justify-center p-3 h-36 w-24 rounded-2xl border-2 border-dashed transition-all ${
                      turnFeedback
                        ? 'opacity-40 cursor-not-allowed border-gsc-border-subtle bg-gsc-surface'
                        : 'cursor-pointer border-gsc-interactive-border hover:border-amber-500 bg-gsc-interactive hover:bg-gsc-interactive-hover shadow-md hover:scale-105 active:scale-95'
                    }`}
                    title="Place in this position"
                  >
                    <div className="w-8 h-8 rounded-full bg-gsc-gold-soft group-hover:bg-amber-400 group-hover:text-[#1c170e] text-gsc-gold-text border border-amber-600/40 flex items-center justify-center font-black text-lg transition-colors">
                      +
                    </div>
                    <span className="text-[10px] font-black text-gsc-gold-text mt-2 text-center leading-tight">
                      {idx === timeline.length - 1 ? 'After everything' : 'Here'}
                    </span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      ) : (
        /* Match Finished Summary */
        <div className="w-full max-w-lg gsc-panel border-2 border-amber-500 p-8 text-center animate-fadeIn">
          <span className="text-5xl mb-3 animate-bounce flex items-center justify-center"><SvgEmoji name="scroll" size={48} /></span>
          <h3 className="text-2xl font-black text-gsc-text-primary mb-1">Timeline Completed!</h3>
          <p className="text-xs text-gsc-text-secondary mb-6">
            All configured historical milestones have been placed in history successfully.
          </p>

          <button
            type="button"
            onClick={handleRestartMatch}
            className="gsc-btn-gold w-full py-3 text-sm"
          >
            Play Again ↺
          </button>
        </div>
      )}
    </div>
  );
}
