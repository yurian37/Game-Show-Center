import React, { useState, useEffect, useRef, useMemo } from 'react';
import colonImg from '../../../../assets/zeromargin/colon.webp';
import digit0 from '../../../../assets/zeromargin/digits/0.webp';
import digit1 from '../../../../assets/zeromargin/digits/1.webp';
import digit2 from '../../../../assets/zeromargin/digits/2.webp';
import digit3 from '../../../../assets/zeromargin/digits/3.webp';
import digit4 from '../../../../assets/zeromargin/digits/4.webp';
import digit5 from '../../../../assets/zeromargin/digits/5.webp';
import digit6 from '../../../../assets/zeromargin/digits/6.webp';
import digit7 from '../../../../assets/zeromargin/digits/7.webp';
import digit8 from '../../../../assets/zeromargin/digits/8.webp';
import digit9 from '../../../../assets/zeromargin/digits/9.webp';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const DIGIT_IMGS = [digit0, digit1, digit2, digit3, digit4, digit5, digit6, digit7, digit8, digit9];
const DEFAULT_POOL = [5.0, 10.0, 15.0, 7.5, 20.0];

// Pick random target time with up to 3 attempts to avoid repeating the last time
function pickTargetTime(pool, lastTime) {
  const validPool = Array.isArray(pool) && pool.length > 0 ? pool : DEFAULT_POOL;
  let chosen = validPool[Math.floor(Math.random() * validPool.length)];
  for (let i = 0; i < 3; i += 1) {
    if (chosen !== lastTime) break;
    chosen = validPool[Math.floor(Math.random() * validPool.length)];
  }
  return chosen;
}

function DigitalStopwatchDisplay({ timeInSec, isHiddenMode, timerState }) {
  if (isHiddenMode && timerState === 'running') {
    return (
      <div className="flex items-center justify-center gap-2 bg-[#101422] px-8 py-5 rounded-2xl border-2 border-amber-500 shadow-inner my-2 font-mono">
        <span className="text-xl md:text-2xl font-black text-amber-300 animate-pulse flex items-center gap-2">
          <SvgEmoji name="monkey-hide" className="mr-1.5 inline" /> HIDDEN TIMER (Running...)
        </span>
      </div>
    );
  }

  const safeSec = Math.max(0, Number.isFinite(Number(timeInSec)) ? Number(timeInSec) : 0);
  const sec = Math.floor(safeSec);
  const centis = Math.floor((safeSec - sec) * 100);

  const secStr = sec < 10 ? `0${sec}` : `${sec}`;
  const csStr = centis < 10 ? `0${centis}` : `${centis}`;

  return (
    <div className="flex items-center justify-center gap-1 bg-[#101422] px-6 py-4 rounded-2xl border-2 border-gsc-border-strong shadow-inner my-2">
      {secStr.split('').map((ch, idx) => (
        <img
          key={`s-${idx}`}
          src={DIGIT_IMGS[parseInt(ch, 10)] || digit0}
          alt={ch}
          className="h-12 md:h-14 object-contain drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]"
        />
      ))}

      <img
        src={colonImg}
        alt=":"
        className="h-10 md:h-12 object-contain mx-1 animate-pulse"
      />

      {csStr.split('').map((ch, idx) => (
        <img
          key={`cs-${idx}`}
          src={DIGIT_IMGS[parseInt(ch, 10)] || digit0}
          alt={ch}
          className="h-12 md:h-14 object-contain drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]"
        />
      ))}
    </div>
  );
}

export default function ZeroMarginPlay({
  profiles = [],
  setupData = {},
  onSelectWinner,
  viewRole = 'host',
  syncedPublicState = null,
  onSyncState,
}) {
  const isAudience = viewRole === 'audience';

  const activeProfiles = useMemo(
    () =>
      Array.isArray(profiles) && profiles.length > 0
        ? profiles
        : [{ id: 'p1', name: 'Player 1' }, { id: 'p2', name: 'Player 2' }],
    [profiles]
  );

  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 3;
  const targetTimesPool = useMemo(() => {
    const rawPool = setupData?.target_times_pool || setupData?.targetTimesPool;
    return Array.isArray(rawPool) && rawPool.length > 0 ? rawPool : DEFAULT_POOL;
  }, [setupData]);

  // Host state
  const [currentRound, setCurrentRound] = useState(1);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [roundTargetTime, setRoundTargetTime] = useState(() => pickTargetTime(targetTimesPool, null));
  const [timerState, setTimerState] = useState('idle'); // 'idle' | 'running' | 'stopped' | 'match_completed'
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [startedAt, setStartedAt] = useState(null); // Epoch ms synced once on Start
  const [elapsedMs, setElapsedMs] = useState(0); // Exact final ms synced once on Stop
  const [playerResults, setPlayerResults] = useState([]);
  const [isHiddenMode, setIsHiddenMode] = useState(false);

  // Audience local smooth stopwatch animation state (driven from synced startedAt)
  const [audienceElapsedSeconds, setAudienceElapsedSeconds] = useState(0);

  const animFrameRef = useRef(null);
  const startPerfRef = useRef(0);
  const onSyncStateRef = useRef(onSyncState);

  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  // Clean up animation frame on unmount
  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const activePlayer = activeProfiles[currentPlayerIndex] || activeProfiles[0];

  // Host: emit publicState ONLY on state transitions (idle/running/stopped/completed/hidden toggle)
  // NEVER emits on animation frame ticks — zero BroadcastChannel spam!
  useEffect(() => {
    if (isAudience) return;

    const publicState = {
      game: 'zero-margin',
      currentRound,
      roundsPerPlayer,
      currentPlayerIndex,
      activePlayerName: activePlayer?.name || 'Player 1',
      totalPlayers: activeProfiles.length,
      roundTargetTime,
      timerState,
      startedAt,
      elapsedMs,
      isHiddenMode,
      playerResults: playerResults.map((res) => ({
        round: res.round,
        playerName: res.player?.name || 'Player',
        target: res.target,
        stopped: res.stopped,
        diff: res.diff,
        absDiff: res.absDiff,
      })),
    };

    onSyncStateRef.current?.({ publicState, hostSecret: null });
  }, [
    isAudience,
    currentRound,
    roundsPerPlayer,
    currentPlayerIndex,
    activePlayer,
    activeProfiles.length,
    roundTargetTime,
    timerState,
    startedAt,
    elapsedMs,
    isHiddenMode,
    playerResults,
  ]);

  // Audience: drive smooth 60fps LED timer locally from synced `startedAt` when running & not hidden
  const audiencePub = isAudience && syncedPublicState?.game === 'zero-margin' ? syncedPublicState : null;
  const audienceTimerState = audiencePub?.timerState;
  const audienceHiddenMode = Boolean(audiencePub?.isHiddenMode);
  const audienceStartedAt = audiencePub?.startedAt ?? null;

  useEffect(() => {
    if (!isAudience || audienceTimerState !== 'running' || audienceHiddenMode || !audienceStartedAt) {
      return undefined;
    }

    let rafId = null;

    const tick = () => {
      const nextSec = Math.min(900, Math.max(0, (Date.now() - audienceStartedAt) / 1000));
      setAudienceElapsedSeconds(nextSec);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isAudience, audienceTimerState, audienceHiddenMode, audienceStartedAt]);

  const handleStopTimer = (forcedSeconds = null) => {
    if (isAudience) return;
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);

    const rawElapsedSec =
      forcedSeconds !== null
        ? forcedSeconds
        : Math.max(0, (performance.now() - startPerfRef.current) / 1000);
    const exactMs = Math.round(rawElapsedSec * 1000);
    const exactSeconds = exactMs / 1000;

    setElapsedSeconds(exactSeconds);
    setElapsedMs(exactMs);
    setStartedAt(null);
    setTimerState('stopped');

    const isBullseye = Math.abs(exactSeconds - roundTargetTime) <= 0.15;
    if (!(isBullseye && soundManager.playDynamicSfx('zeromargin', 'bullseye', 0.9))) {
      soundManager.playDynamicSfx('zeromargin', 'timer_stop', 0.85);
    }
  };

  const handleStartTimer = () => {
    if (isAudience || timerState === 'running') return;
    const nowEpoch = Date.now();
    startPerfRef.current = performance.now();
    setStartedAt(nowEpoch);
    setElapsedMs(0);
    setElapsedSeconds(0);
    setTimerState('running');
    soundManager.playDynamicSfx('zeromargin', 'timer_start', 0.8);

    const tick = () => {
      const elapsed = (performance.now() - startPerfRef.current) / 1000;
      if (elapsed >= 900) {
        handleStopTimer(900);
        return;
      }
      setElapsedSeconds(elapsed);
      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
  };

  const handleNextTurn = () => {
    if (isAudience) return;
    const stoppedSeconds = elapsedMs / 1000;
    const currentPlayer = activeProfiles[currentPlayerIndex];
    const diff = stoppedSeconds - roundTargetTime;

    const newResults = [
      ...playerResults,
      {
        round: currentRound,
        player: currentPlayer,
        target: roundTargetTime,
        stopped: stoppedSeconds,
        diff,
        absDiff: Math.abs(diff)
      }
    ];
    setPlayerResults(newResults);

    if (currentPlayerIndex < activeProfiles.length - 1) {
      setCurrentPlayerIndex((prev) => prev + 1);
      setTimerState('idle');
      setElapsedSeconds(0);
      setElapsedMs(0);
      setStartedAt(null);
    } else if (currentRound < roundsPerPlayer) {
      const nextRoundNum = currentRound + 1;
      const nextTarget = pickTargetTime(targetTimesPool, roundTargetTime);
      setCurrentRound(nextRoundNum);
      setCurrentPlayerIndex(0);
      setRoundTargetTime(nextTarget);
      setTimerState('idle');
      setElapsedSeconds(0);
      setElapsedMs(0);
      setStartedAt(null);
    } else {
      setTimerState('match_completed');
      setStartedAt(null);

      const playerStats = {};
      newResults.forEach((res) => {
        const pId = res.player.id || res.player.name;
        if (!playerStats[pId]) {
          playerStats[pId] = { player: res.player, totalAbsDiff: 0, count: 0 };
        }
        playerStats[pId].totalAbsDiff += res.absDiff;
        playerStats[pId].count += 1;
      });

      let bestPlayer = activeProfiles[0];
      let lowestAvg = Infinity;

      Object.values(playerStats).forEach((stat) => {
        const avg = stat.totalAbsDiff / stat.count;
        if (avg < lowestAvg) {
          lowestAvg = avg;
          bestPlayer = stat.player;
        }
      });

      if (onSelectWinner) {
        onSelectWinner(bestPlayer);
      }
    }
  };

  const handleRestartMatch = () => {
    if (isAudience) return;
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setRoundTargetTime(pickTargetTime(targetTimesPool, null));
    setCurrentRound(1);
    setCurrentPlayerIndex(0);
    setTimerState('idle');
    setElapsedSeconds(0);
    setElapsedMs(0);
    setStartedAt(null);
    setPlayerResults([]);
  };

  // Host keyboard shortcut listener for Enter key (Start / Stop / Next Turn)
  const actionsRef = useRef({
    timerState,
    handleStartTimer,
    handleStopTimer,
    handleNextTurn,
  });

  useEffect(() => {
    actionsRef.current = {
      timerState,
      handleStartTimer,
      handleStopTimer,
      handleNextTurn,
    };
  });

  useEffect(() => {
    if (isAudience) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const { timerState: state, handleStartTimer: start, handleStopTimer: stop, handleNextTurn: next } = actionsRef.current;
        if (state === 'idle') {
          start();
        } else if (state === 'running') {
          stop();
        } else if (state === 'stopped') {
          next();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAudience]);

  // =========================================================================
  // AUDIENCE VIEW (EXACT LED CLOCK + BLIND MODE + FINAL RESULT — READ ONLY)
  // =========================================================================
  if (isAudience) {
    if (!audiencePub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="stopwatch" size={36} className="mb-3 text-gsc-accent-text" />
          <p className="text-sm font-bold">Preparando Zero Margin…</p>
        </div>
      );
    }

    const pubTarget = Number(audiencePub.roundTargetTime) || 5.0;
    const pubStoppedSec = (Number(audiencePub.elapsedMs) || 0) / 1000;
    const pubDisplaySec =
      audiencePub.timerState === 'stopped'
        ? pubStoppedSec
        : audiencePub.timerState === 'running'
          ? audienceElapsedSeconds
          : 0;
    const pubDiff = pubStoppedSec - pubTarget;
    const pubAbsDiff = Math.abs(pubDiff);
    const pubIsTooSlow = pubDiff > 0;
    const pubResults = Array.isArray(audiencePub.playerResults) ? audiencePub.playerResults : [];

    return (
      <div className="w-full flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-fadeIn max-w-3xl mx-auto text-gsc-text-primary">
        <div className="mb-6 flex flex-col items-center gap-3">
          <span className="text-xs sm:text-sm font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-4 py-1.5 rounded-full border border-indigo-500/30">
            <SvgEmoji name="stopwatch" className="mr-1.5 inline" /> Zero Margin • Round {audiencePub.currentRound} of {audiencePub.roundsPerPlayer}
          </span>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-xs sm:text-sm font-black uppercase text-gsc-gold-text bg-gsc-gold-soft px-4 py-2 rounded-xl border border-amber-600/35">
              Active Turn: <strong className="text-gsc-text-primary font-extrabold">{audiencePub.activePlayerName}</strong> ({audiencePub.currentPlayerIndex + 1} of {audiencePub.totalPlayers})
            </span>

            {audiencePub.isHiddenMode && (
              <span className="text-xs font-black px-3.5 py-2 rounded-xl bg-gsc-elevated border border-amber-500/40 text-gsc-gold-text inline-flex items-center gap-1.5">
                <SvgEmoji name="monkey-hide" /> Blind Mode Active
              </span>
            )}
          </div>
        </div>

        {audiencePub.timerState === 'match_completed' ? (
          <div className="w-full gsc-panel border-2 border-amber-500 p-8 text-center animate-fadeIn my-4 flex flex-col items-center gap-4">
            <div className="text-4xl flex items-center justify-center"><SvgEmoji name="flag" size={40} /></div>
            <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
              ZERO MARGIN MATCH COMPLETED!
            </h3>
            <div className="w-full max-h-56 overflow-y-auto gsc-inset p-3 my-2 space-y-2 text-xs">
              {pubResults.map((res, idx) => (
                <div key={idx} className="flex justify-between items-center bg-gsc-surface px-3 py-2 rounded-xl border border-gsc-border-subtle font-mono gap-2 flex-wrap">
                  <span className="text-gsc-accent-text font-bold">R{res.round} • {res.playerName}</span>
                  <span className="text-gsc-text-secondary">Target: {Number(res.target).toFixed(2)}s | Stopped: {Number(res.stopped).toFixed(2)}s</span>
                  <span className={res.absDiff < 0.3 ? 'text-gsc-success-text font-black' : 'text-gsc-danger-text font-black'}>
                    {res.diff >= 0 ? `+${Number(res.diff).toFixed(2)}s` : `${Number(res.diff).toFixed(2)}s`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="w-full gsc-panel border-2 border-gsc-border-strong p-8 mb-4 flex flex-col items-center gap-6">
            <div className="space-y-1">
              <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest block">
                TARGET TIME TO HIT
              </span>
              <div className="text-4xl md:text-5xl font-black text-gsc-gold-text bg-gsc-gold-soft px-7 py-2.5 rounded-2xl border border-amber-600/40 inline-block font-mono">
                <SvgEmoji name="target" className="mr-1.5 inline" /> {pubTarget.toFixed(2)}s
              </div>
            </div>

            <div className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold text-gsc-text-muted uppercase tracking-widest">
                Stopwatch (Seconds : Centiseconds)
              </span>
              <DigitalStopwatchDisplay
                timeInSec={pubDisplaySec}
                isHiddenMode={audiencePub.isHiddenMode}
                timerState={audiencePub.timerState}
              />
            </div>

            {audiencePub.timerState === 'stopped' && (
              <div className="w-full max-w-lg gsc-inset p-4 animate-fadeIn space-y-2">
                <span className="text-[10px] font-black text-gsc-text-secondary uppercase tracking-widest block">
                  Result &amp; Precision Difference
                </span>

                <div
                  className={`text-lg md:text-xl font-black py-3 px-4 rounded-xl border flex items-center justify-center gap-2 flex-wrap ${
                    pubAbsDiff < 0.2
                      ? 'bg-gsc-success-soft border-emerald-600 text-gsc-success-text'
                      : pubAbsDiff < 0.6
                        ? 'bg-gsc-gold-soft border-amber-600 text-gsc-gold-text'
                        : 'bg-gsc-danger-soft border-rose-600 text-gsc-danger-text'
                  }`}
                >
                  <span>
                    {pubAbsDiff < 0.2 ? (
                      <span className="inline-flex items-center gap-1"><SvgEmoji name="target" /> AMAZING PRECISION!</span>
                    ) : pubIsTooSlow ? (
                      <span className="inline-flex items-center gap-1"><SvgEmoji name="hourglass" /> TOO SLOW!</span>
                    ) : (
                      <span className="inline-flex items-center gap-1"><SvgEmoji name="lightning" /> TOO FAST!</span>
                    )}
                  </span>
                  <span>•</span>
                  <span>Missed by {pubIsTooSlow ? `+${pubDiff.toFixed(2)}` : `${pubDiff.toFixed(2)}`}s</span>
                </div>

                <p className="text-xs text-gsc-text-secondary">
                  Stopped at <strong className="text-gsc-text-primary font-mono">{pubStoppedSec.toFixed(2)}s</strong> (Target: <strong className="text-gsc-gold-text font-mono">{pubTarget.toFixed(2)}s</strong>)
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // HOST VIEW (FULL CONTROLS + SINGLE-SCREEN COMPATIBLE)
  // =========================================================================
  const stoppedSeconds = elapsedMs / 1000;
  const currentDiff = stoppedSeconds - roundTargetTime;
  const absDiff = Math.abs(currentDiff);
  const isTooSlow = currentDiff > 0;

  return (
    <div className="w-full flex flex-col items-center justify-center p-6 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-primary">

      {/* ROUND & PLAYER BADGES + HIDDEN TIMER CHECKBOX */}
      <div className="mb-6 flex flex-col items-center gap-3">
        <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-3.5 py-1 rounded-full border border-indigo-500/30">
          <SvgEmoji name="stopwatch" className="mr-1.5 inline" /> Zero Margin • Round {currentRound} of {roundsPerPlayer}
        </span>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="text-xs font-black uppercase text-gsc-gold-text bg-gsc-gold-soft px-4 py-2 rounded-xl border border-amber-600/35">
            Active Turn: <strong className="text-gsc-text-primary font-extrabold">{activePlayer.name}</strong> ({currentPlayerIndex + 1} of {activeProfiles.length})
          </span>

          <label className="gsc-interactive-card flex items-center gap-2 px-3.5 py-2 text-xs font-black text-gsc-text-primary select-none">
            <input
              type="checkbox"
              checked={isHiddenMode}
              onChange={(e) => setIsHiddenMode(e.target.checked)}
              className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
            />
            <span className="inline-flex items-center gap-1"><SvgEmoji name="monkey-hide" /> Hidden</span>
          </label>
        </div>
      </div>

      {/* MATCH COMPLETED VIEW */}
      {timerState === 'match_completed' ? (
        <div className="w-full gsc-panel border-2 border-amber-500 p-8 text-center animate-fadeIn my-4 flex flex-col items-center gap-4">
          <div className="text-4xl flex items-center justify-center"><SvgEmoji name="flag" size={40} /></div>
          <h3 className="text-xl font-black text-gsc-gold-text uppercase tracking-wider">
            ZERO MARGIN MATCH COMPLETED!
          </h3>
          <p className="text-xs font-bold text-gsc-text-secondary leading-relaxed max-w-md">
            All {roundsPerPlayer} rounds for all {activeProfiles.length} competitors have been completed.
          </p>

          <div className="w-full max-h-48 overflow-y-auto gsc-inset p-3 my-2 space-y-2 text-xs">
            {playerResults.map((res, idx) => (
              <div key={idx} className="flex justify-between items-center bg-gsc-surface px-3 py-2 rounded-xl border border-gsc-border-subtle font-mono gap-2 flex-wrap">
                <span className="text-gsc-accent-text font-bold">R{res.round} • {res.player.name}</span>
                <span className="text-gsc-text-secondary">Target: {res.target.toFixed(2)}s | Stopped: {res.stopped.toFixed(2)}s</span>
                <span className={res.absDiff < 0.3 ? 'text-gsc-success-text font-black' : 'text-gsc-danger-text font-black'}>
                  {res.diff >= 0 ? `+${res.diff.toFixed(2)}s` : `${res.diff.toFixed(2)}s`}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRestartMatch}
            className="gsc-btn-primary mt-2 px-8 py-3.5 text-xs uppercase tracking-wider"
          >
            <SvgEmoji name="refresh" className="mr-1.5" /> Start Next Round
          </button>
        </div>
      ) : (
        /* MAIN GAME CARD */
        <div className="w-full gsc-panel border-2 border-gsc-border-strong p-6 md:p-8 mb-6 relative overflow-hidden flex flex-col items-center gap-6">
          <div className="space-y-1 z-10">
            <span className="text-[10px] font-black text-gsc-accent-text uppercase tracking-widest block">
              TARGET TIME TO HIT
            </span>
            <div className="text-3xl md:text-4xl font-black text-gsc-gold-text bg-gsc-gold-soft px-6 py-2 rounded-2xl border border-amber-600/40 inline-block font-mono">
              <SvgEmoji name="target" className="mr-1.5 inline" /> {roundTargetTime.toFixed(2)}s
            </div>
          </div>

          <div className="z-10 flex flex-col items-center gap-1">
            <span className="text-[10px] font-bold text-gsc-text-muted uppercase tracking-widest">
              Stopwatch (Seconds : Centiseconds)
            </span>
            <DigitalStopwatchDisplay
              timeInSec={timerState === 'stopped' ? stoppedSeconds : elapsedSeconds}
              isHiddenMode={isHiddenMode}
              timerState={timerState}
            />
          </div>

          {timerState === 'stopped' && (
            <div className="w-full max-w-md gsc-inset p-4 z-10 animate-fadeIn space-y-2">
              <span className="text-[10px] font-black text-gsc-text-secondary uppercase tracking-widest block">
                Result &amp; Precision Difference
              </span>

              <div className={`text-base md:text-lg font-black py-2.5 px-4 rounded-xl border flex items-center justify-center gap-2 flex-wrap ${
                absDiff < 0.2
                  ? 'bg-gsc-success-soft border-emerald-600 text-gsc-success-text'
                  : absDiff < 0.6
                    ? 'bg-gsc-gold-soft border-amber-600 text-gsc-gold-text'
                    : 'bg-gsc-danger-soft border-rose-600 text-gsc-danger-text'
              }`}>
                <span>
                  {absDiff < 0.2 ? (
                    <span className="inline-flex items-center gap-1"><SvgEmoji name="target" /> AMAZING PRECISION!</span>
                  ) : isTooSlow ? (
                    <span className="inline-flex items-center gap-1"><SvgEmoji name="hourglass" /> TOO SLOW!</span>
                  ) : (
                    <span className="inline-flex items-center gap-1"><SvgEmoji name="lightning" /> TOO FAST!</span>
                  )}
                </span>
                <span>•</span>
                <span>Missed by {isTooSlow ? `+${currentDiff.toFixed(2)}` : `${currentDiff.toFixed(2)}`}s</span>
              </div>

              <p className="text-[11px] text-gsc-text-secondary">
                Stopped at <strong className="text-gsc-text-primary font-mono">{stoppedSeconds.toFixed(2)}s</strong> (Target: <strong className="text-gsc-gold-text font-mono">{roundTargetTime.toFixed(2)}s</strong>)
              </p>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-4 z-10 pt-2 w-full">
            {timerState === 'idle' && (
              <button
                type="button"
                onClick={handleStartTimer}
                className="gsc-btn-success w-full max-w-xs text-sm uppercase tracking-wider py-4 px-8"
              >
                <span className="inline-flex items-center gap-1.5"><SvgEmoji name="play" /> Start Timer</span>
                <span className="text-[10px] bg-black/25 px-2 py-0.5 rounded-md font-mono">↵ Enter</span>
              </button>
            )}

            {timerState === 'running' && (
              <button
                type="button"
                onClick={() => handleStopTimer()}
                className="gsc-btn-danger w-full max-w-xs text-sm uppercase tracking-wider py-4 px-8 animate-pulse"
              >
                <span className="inline-flex items-center gap-1.5"><SvgEmoji name="stop" /> Stop Timer</span>
                <span className="text-[10px] bg-black/25 px-2 py-0.5 rounded-md font-mono">↵ Enter</span>
              </button>
            )}

            {timerState === 'stopped' && (
              <button
                type="button"
                onClick={handleNextTurn}
                className="gsc-btn-primary w-full max-w-xs text-xs uppercase tracking-wider py-4 px-8"
              >
                <span className="inline-flex items-center gap-1.5">Next Turn <SvgEmoji name="arrow-right" /></span>
                <span className="text-[10px] bg-black/25 px-2 py-0.5 rounded-md font-mono">↵ Enter</span>
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
