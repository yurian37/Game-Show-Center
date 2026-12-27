import React, { useState, useEffect, useRef, useMemo } from 'react';
import colonImg from '../../../../assets/guessthecharacter/colon.webp';
import digit0 from '../../../../assets/guessthecharacter/digits/0.webp';
import digit1 from '../../../../assets/guessthecharacter/digits/1.webp';
import digit2 from '../../../../assets/guessthecharacter/digits/2.webp';
import digit3 from '../../../../assets/guessthecharacter/digits/3.webp';
import digit4 from '../../../../assets/guessthecharacter/digits/4.webp';
import digit5 from '../../../../assets/guessthecharacter/digits/5.webp';
import digit6 from '../../../../assets/guessthecharacter/digits/6.webp';
import digit7 from '../../../../assets/guessthecharacter/digits/7.webp';
import digit8 from '../../../../assets/guessthecharacter/digits/8.webp';
import digit9 from '../../../../assets/guessthecharacter/digits/9.webp';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const DIGIT_IMGS = [digit0, digit1, digit2, digit3, digit4, digit5, digit6, digit7, digit8, digit9];

const DEFAULT_CHARACTERS = [
  { image: "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=1000&q=80", text: "Manga Hero" },
  { image: "https://images.unsplash.com/photo-1563089145-599997674d42?auto=format&fit=crop&w=1000&q=80", text: "Neon Cyber" },
  { image: "https://images.unsplash.com/photo-1608889175123-8ee362201f81?auto=format&fit=crop&w=1000&q=80", text: "Toy Hero" },
  { image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=1000&q=80", text: "Classic Portrait" },
  { image: "https://images.unsplash.com/photo-1569003339405-ea396a5a8a90?auto=format&fit=crop&w=1000&q=80", text: "Comic Legend" },
  { image: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1000&q=80", text: "Star Voyager" },
  { image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80", text: "Dark Castle" },
  { image: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1000&q=80", text: "Anime Warrior" },
  { image: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1000&q=80", text: "Festival Mask" },
  { image: "https://images.unsplash.com/photo-1589254065878-42c9da997008?auto=format&fit=crop&w=1000&q=80", text: "Retro Robot" },
  { image: "https://images.unsplash.com/photo-1618336753974-aae8e04506aa?auto=format&fit=crop&w=1000&q=80", text: "Pixel Fighter" },
  { image: "https://images.unsplash.com/photo-1535223289827-42f1e9919769?auto=format&fit=crop&w=1000&q=80", text: "VR Explorer" }
];

const FALLBACK_CHARACTER_SVG =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="680" height="380" viewBox="0 0 24 24" fill="none" stroke="%236366f1" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>';

function drawNextCharacter(sourcePool) {
  const pool = Array.isArray(sourcePool) && sourcePool.length > 0
    ? [...sourcePool]
    : [...DEFAULT_CHARACTERS];
  const randomIndex = Math.floor(Math.random() * pool.length);
  const chosen = pool[randomIndex] || DEFAULT_CHARACTERS[0];
  pool.splice(randomIndex, 1);
  return { pool, chosen };
}

function DigitalLedTimer({ secondsRemaining, isRunning }) {
  const safeSeconds = Math.max(0, Number.isFinite(Number(secondsRemaining)) ? Math.floor(Number(secondsRemaining)) : 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const secStr = seconds < 10 ? `0${seconds}` : `${seconds}`;

  const isUrgent = safeSeconds <= 5 && safeSeconds > 0;
  const isTimesUp = safeSeconds === 0;

  return (
    <div
      className={`flex items-center justify-center gap-1 bg-[#101422] px-5 py-2.5 rounded-2xl border-2 transition-all duration-300 ${
        isTimesUp
          ? 'border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.5)] animate-pulse'
          : isUrgent
            ? 'border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
            : 'border-gsc-border-strong shadow-md'
      }`}
    >
      {minStr.split('').map((ch, idx) => (
        <img
          key={`m-${idx}`}
          src={DIGIT_IMGS[parseInt(ch, 10)] || digit0}
          alt={ch}
          className="h-9 md:h-11 object-contain drop-shadow-[0_0_6px_rgba(99,102,241,0.5)]"
        />
      ))}

      <img
        src={colonImg}
        alt=":"
        className={`h-7 md:h-9 object-contain mx-0.5 ${isRunning ? 'animate-pulse' : ''}`}
      />

      {secStr.split('').map((ch, idx) => (
        <img
          key={`s-${idx}`}
          src={DIGIT_IMGS[parseInt(ch, 10)] || digit0}
          alt={ch}
          className={`h-9 md:h-11 object-contain ${
            isTimesUp
              ? 'drop-shadow-[0_0_8px_rgba(244,63,94,0.8)]'
              : 'drop-shadow-[0_0_6px_rgba(99,102,241,0.5)]'
          }`}
        />
      ))}
    </div>
  );
}

export default function GuessCharacterPlay({
  profiles = [],
  setupData = {},
  onSelectWinner: _onSelectWinner,
  viewRole = 'host',
  syncedPublicState = null,
  onSyncState,
}) {
  const isAudience = viewRole === 'audience';

  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 3;
  const numPlayers = Array.isArray(profiles) && profiles.length > 0 ? profiles.length : 1;
  const totalMatchRounds = numPlayers * roundsPerPlayer;

  const enableTimer = setupData?.enable_timer !== false && setupData?.enableTimer !== false;
  const timerInitialDuration = setupData?.timer_seconds || setupData?.timerSeconds || 30;

  const initialPool = useMemo(() => {
    const rawPool = setupData?.media_pool || setupData?.mediaPool;
    if (Array.isArray(rawPool) && rawPool.length > 0) {
      const valid = rawPool
        .map((entry, idx) => {
          if (typeof entry === 'string') {
            return { image: entry.trim(), text: `Character #${idx + 1}` };
          }
          return {
            image: (entry?.image || entry?.url || '').trim(),
            text: (entry?.text || entry?.answer || entry?.name || '').trim()
          };
        })
        .filter((item) => item.image.length > 0);
      if (valid.length > 0) return valid;
    }
    return DEFAULT_CHARACTERS;
  }, [setupData]);

  const [roundState, setRoundState] = useState(() => {
    const { pool, chosen } = drawNextCharacter(initialPool);
    return {
      workingPool: pool,
      currentCharacter: chosen,
      isRoundActive: false,
      isAnswerRevealed: false,
      roundNumber: 1,
      isMatchFinished: false,
    };
  });

  const [loadedImageUrl, setLoadedImageUrl] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(timerInitialDuration);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  const timerIntervalRef = useRef(null);
  const onSyncStateRef = useRef(onSyncState);

  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  // Host countdown timer
  useEffect(() => {
    if (isAudience || !isTimerRunning || !enableTimer) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      return undefined;
    }

    timerIntervalRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current);
          setIsTimerRunning(false);
          setRoundState((s) => ({ ...s, isAnswerRevealed: true }));
          soundManager.playDynamicSfx('guessthecharacter', 'time_over', 0.9);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isAudience, isTimerRunning, enableTimer]);

  // Emit strictly separated publicState (NEVER include character name until revealed) and hostSecret
  useEffect(() => {
    if (isAudience) return;

    const {
      currentCharacter,
      isRoundActive,
      isAnswerRevealed,
      roundNumber,
      isMatchFinished,
    } = roundState;

    const publicState = {
      game: 'guess-character',
      roundNumber,
      totalMatchRounds,
      numPlayers,
      roundsPerPlayer,
      enableTimer,
      timerInitialDuration,
      timeRemaining,
      isTimerRunning,
      isRoundActive,
      isMatchFinished,
      currentImageSrc: isRoundActive ? (currentCharacter?.image || '') : '',
      isAnswerRevealed,
      revealedCharacterName: isAnswerRevealed ? (currentCharacter?.text || '') : null,
    };

    const hostSecret =
      !isMatchFinished && currentCharacter?.image
        ? {
            title: `Guess The Character · Turn ${Math.min(roundNumber, totalMatchRounds)} of ${totalMatchRounds}`,
            answer: currentCharacter.text || 'Sin nombre configurado',
            hint: enableTimer ? `Reloj: ${timeRemaining}s restantes` : 'Temporizador desactivado',
            details: !isRoundActive
              ? 'Pantalla del Público en espera hasta pulsar "Start Turn".'
              : isAnswerRevealed
                ? 'Nombre del personaje ya revelado al público.'
                : 'Oculto al público hasta pulsar "Reveal Answer" o finalizar el tiempo.',
          }
        : null;

    onSyncStateRef.current?.({ publicState, hostSecret });
  }, [
    isAudience,
    roundState,
    totalMatchRounds,
    numPlayers,
    roundsPerPlayer,
    enableTimer,
    timerInitialDuration,
    timeRemaining,
    isTimerRunning,
  ]);

  const handleStartTurn = () => {
    if (isAudience) return;
    setRoundState((prev) => ({
      ...prev,
      isRoundActive: true,
      isAnswerRevealed: false,
    }));
    setTimeRemaining(timerInitialDuration);
    soundManager.playDynamicSfx('guessthecharacter', 'start_game', 0.85);
    if (enableTimer) {
      setIsTimerRunning(true);
    }
  };

  const handleRevealAnswer = () => {
    if (isAudience) return;
    setRoundState((prev) => ({ ...prev, isAnswerRevealed: true }));
    setIsTimerRunning(false);
    soundManager.playDynamicSfx('guessthecharacter', 'bullseye', 0.85);
  };

  const handleNextImage = () => {
    if (isAudience) return;
    if (roundState.roundNumber >= totalMatchRounds) {
      setRoundState((prev) => ({
        ...prev,
        isMatchFinished: true,
        isRoundActive: false,
        isAnswerRevealed: false,
      }));
      setIsTimerRunning(false);
      soundManager.playDynamicSfx('guessthecharacter', 'round_end', 0.9);
      return;
    }

    const sourcePool = roundState.workingPool.length > 0 ? roundState.workingPool : initialPool;
    const { pool, chosen } = drawNextCharacter(sourcePool);

    setRoundState((prev) => ({
      workingPool: pool,
      currentCharacter: chosen,
      isRoundActive: true,
      isAnswerRevealed: false,
      roundNumber: prev.roundNumber + 1,
      isMatchFinished: false,
    }));
    soundManager.playDynamicSfx('guessthecharacter', 'next_image', 0.8);

    setTimeRemaining(timerInitialDuration);
    if (enableTimer) {
      setIsTimerRunning(true);
    }
  };

  // =========================================================================
  // AUDIENCE VIEW (STRICTLY READ-ONLY FROM syncedPublicState — ZERO SPOILERS)
  // =========================================================================
  if (isAudience) {
    const pub = syncedPublicState?.game === 'guess-character' ? syncedPublicState : null;

    if (!pub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="masks" size={36} className="mb-3 text-gsc-gold-text" />
          <p className="text-sm font-bold">Preparando Guess The Character…</p>
        </div>
      );
    }

    const isImgLoaded = Boolean(pub.currentImageSrc) && loadedImageUrl === pub.currentImageSrc;

    return (
      <div className="w-full flex flex-col items-center justify-center text-center animate-fadeIn select-none text-gsc-text-primary">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs sm:text-sm font-black text-gsc-gold-text uppercase tracking-widest bg-gsc-gold-soft px-4 py-1.5 rounded-full border border-amber-600/35 shadow-sm flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="masks" /> Guess The Character</span>
            <span>•</span>
            <span>Image {Math.min(pub.roundNumber, pub.totalMatchRounds)} of {pub.totalMatchRounds}</span>
          </span>
        </div>

        {pub.isMatchFinished ? (
          <div className="w-full max-w-[720px] h-[380px] gsc-panel border-2 border-amber-500 p-8 flex flex-col items-center justify-center gap-4 animate-fadeIn text-center">
            <div className="w-16 h-16 rounded-2xl bg-gsc-gold-soft border border-amber-600/35 flex items-center justify-center text-4xl shadow-inner">
              <SvgEmoji name="trophy" size={40} />
            </div>
            <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
              ALL GUESS THE CHARACTER ROUNDS COMPLETED!
            </h3>
            <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
              All {pub.totalMatchRounds} scheduled character clues have been presented.
            </p>
          </div>
        ) : !pub.isRoundActive ? (
          <div className="w-full max-w-[720px] h-[380px] gsc-panel border-2 border-gsc-border-strong p-8 flex flex-col items-center justify-center gap-5 animate-fadeIn text-center">
            <div className="w-20 h-20 rounded-3xl bg-gsc-accent-soft border border-indigo-500/35 flex items-center justify-center text-4xl shadow-inner">
              <SvgEmoji name="masks" size={40} />
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest block">
                Turn {pub.roundNumber} of {pub.totalMatchRounds}
              </span>
              <h3 className="text-2xl md:text-3xl font-black text-gsc-text-primary uppercase tracking-tight">
                Ready to Guess the Mystery Character?
              </h3>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center gap-4">
            {pub.enableTimer && (
              <div className="z-20">
                <DigitalLedTimer
                  secondsRemaining={pub.timeRemaining}
                  isRunning={pub.isTimerRunning}
                />
              </div>
            )}

            <div className="w-full max-w-[720px] h-[400px] rounded-3xl overflow-hidden relative border-2 border-gsc-border-strong bg-gsc-stage-3d shadow-xl flex items-center justify-center">
              {!isImgLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gsc-stage-3d z-10">
                  <div className="w-8 h-8 border-3 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
                  <span className="text-[10px] font-bold text-slate-300 tracking-wider uppercase">Loading Character…</span>
                </div>
              )}

              <img
                src={pub.currentImageSrc}
                alt={`Character ${pub.roundNumber}`}
                onLoad={() => setLoadedImageUrl(pub.currentImageSrc)}
                onError={(e) => {
                  setLoadedImageUrl(pub.currentImageSrc);
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_CHARACTER_SVG;
                }}
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  isImgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />

              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 shadow-lg">
                <span className="text-xs font-black text-white tracking-wider">
                  <SvgEmoji name="masks" className="mr-1.5 inline" /> {pub.roundNumber} / {pub.totalMatchRounds}
                </span>
              </div>
            </div>

            <div
              className={`w-full max-w-[720px] rounded-2xl border-2 px-6 py-4 transition-all duration-300 ${
                pub.isAnswerRevealed
                  ? 'bg-emerald-500/15 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                  : 'bg-gsc-elevated border-gsc-border-subtle'
              }`}
            >
              {pub.isAnswerRevealed && pub.revealedCharacterName ? (
                <div className="flex flex-col items-center gap-0.5 animate-fadeIn">
                  <span className="text-[10px] font-black text-gsc-success-text uppercase tracking-widest flex items-center gap-1">
                    <SvgEmoji name="eye" /> Answer Revealed
                  </span>
                  <span className="text-2xl md:text-3xl font-black text-gsc-text-primary tracking-tight">
                    {pub.revealedCharacterName}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 text-sm font-bold text-gsc-text-secondary">
                  <SvgEmoji name="lock" />
                  <span>Answer Hidden</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // HOST VIEW (FULL CONTROLS + SINGLE-SCREEN COMPATIBLE)
  // =========================================================================
  const {
    workingPool,
    currentCharacter,
    isRoundActive,
    isAnswerRevealed,
    roundNumber,
    isMatchFinished,
  } = roundState;

  const imageLoaded = Boolean(currentCharacter?.image) && loadedImageUrl === currentCharacter.image;

  return (
    <div className="w-full flex flex-col items-center justify-center text-center animate-fadeIn select-none text-gsc-text-primary">

      {/* HEADER STATUS / BADGES */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs font-black text-gsc-gold-text uppercase tracking-widest bg-gsc-gold-soft px-3.5 py-1 rounded-full border border-amber-600/35 shadow-sm flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5"><SvgEmoji name="masks" /> Guess The Character</span>
          <span>•</span>
          <span>Image {Math.min(roundNumber, totalMatchRounds)} of {totalMatchRounds}</span>
        </span>
        <span className="text-[11px] font-bold text-gsc-text-secondary bg-gsc-elevated px-3 py-1 rounded-full border border-gsc-border-subtle">
          Unseen Pool: {workingPool.length}
        </span>
      </div>

      {isMatchFinished ? (
        <div className="w-full max-w-[680px] h-[380px] gsc-panel border-2 border-amber-500 p-8 flex flex-col items-center justify-center gap-4 animate-fadeIn text-center">
          <div className="w-16 h-16 rounded-2xl bg-gsc-gold-soft border border-amber-600/35 flex items-center justify-center text-4xl shadow-inner animate-bounce">
            <SvgEmoji name="trophy" size={40} />
          </div>
          <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
            ALL GUESS THE CHARACTER ROUNDS COMPLETED!
          </h3>
          <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
            All {totalMatchRounds} scheduled character clues have been presented ({numPlayers} competitor(s) × {roundsPerPlayer} round/player). Adjust final scores above or proceed to the next game!
          </p>
          <div className="flex items-center gap-2 text-[11px] font-bold text-gsc-text-secondary mt-2 bg-gsc-elevated px-4 py-2 rounded-xl border border-gsc-border-subtle">
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="flag" /> Ready for Winner Announcement or Next Minigame</span>
          </div>
        </div>
      ) : !isRoundActive ? (
        <div className="w-full max-w-[680px] h-[380px] gsc-panel border-2 border-gsc-border-strong p-8 flex flex-col items-center justify-center gap-5 animate-fadeIn text-center relative overflow-hidden group">
          <div className="w-20 h-20 rounded-3xl bg-gsc-accent-soft border border-indigo-500/35 flex items-center justify-center text-4xl shadow-inner group-hover:scale-105 transition-transform duration-300">
            <SvgEmoji name="masks" size={40} />
          </div>

          <div className="space-y-1.5 z-10">
            <span className="text-[10px] font-black text-gsc-accent-text uppercase tracking-widest block">
              Turn {roundNumber} of {totalMatchRounds}
            </span>
            <h3 className="text-xl md:text-2xl font-black text-gsc-text-primary uppercase tracking-tight">
              Ready to Guess the Mystery Character?
            </h3>
            <p className="text-xs font-medium text-gsc-text-secondary max-w-sm mx-auto leading-relaxed">
              Decide which contestant will play this turn. {enableTimer ? `Timer is set to ${timerInitialDuration} seconds.` : 'Timer is disabled.'} Press start to reveal the character image!
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartTurn}
            className="gsc-btn-gold z-10 px-8 py-3.5 text-xs uppercase tracking-wider font-mono"
          >
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="rocket" /> Start Turn</span>
          </button>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center gap-4">
          {enableTimer && (
            <div className="z-20">
              <DigitalLedTimer
                secondsRemaining={timeRemaining}
                isRunning={isTimerRunning}
              />
            </div>
          )}

          <div className="w-full max-w-[680px] h-[380px] rounded-3xl overflow-hidden relative border-2 border-gsc-border-strong bg-gsc-stage-3d shadow-xl flex items-center justify-center group">
            {!imageLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gsc-stage-3d z-10">
                <div className="w-8 h-8 border-3 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
                <span className="text-[10px] font-bold text-slate-300 tracking-wider uppercase">Loading Character...</span>
              </div>
            )}

            <img
              src={currentCharacter.image}
              alt={`Character ${roundNumber}`}
              onLoad={() => setLoadedImageUrl(currentCharacter.image)}
              onError={(e) => {
                setLoadedImageUrl(currentCharacter.image);
                e.currentTarget.onerror = null;
                e.currentTarget.src = FALLBACK_CHARACTER_SVG;
              }}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 shadow-lg">
              <span className="text-xs font-black text-white tracking-wider">
                <SvgEmoji name="masks" className="mr-1.5 inline" /> {roundNumber} / {totalMatchRounds}
              </span>
            </div>
          </div>

          <div className={`w-full max-w-[680px] rounded-2xl border-2 px-6 py-3.5 transition-all duration-300 ${
            isAnswerRevealed
              ? 'bg-emerald-500/15 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
              : 'bg-gsc-elevated border-gsc-border-subtle'
          }`}>
            {isAnswerRevealed ? (
              <div className="flex flex-col items-center gap-0.5 animate-fadeIn">
                <span className="text-[10px] font-black text-gsc-success-text uppercase tracking-widest flex items-center gap-1">
                  <SvgEmoji name="eye" /> Answer Revealed
                </span>
                <span className="text-xl md:text-2xl font-black text-gsc-text-primary tracking-tight">
                  {currentCharacter.text || '—'}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-gsc-text-secondary">
                <SvgEmoji name="eye-off" />
                <span>Answer Hidden — Press &quot;Reveal Answer&quot; or wait for the timer to expire</span>
              </div>
            )}
          </div>

          <div className="w-full max-w-[680px] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleRevealAnswer}
              disabled={isAnswerRevealed}
              className={`py-4 px-6 text-sm uppercase tracking-wider font-black rounded-xl transition-all ${
                isAnswerRevealed
                  ? 'gsc-btn-secondary opacity-50 cursor-not-allowed'
                  : 'gsc-btn-gold'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <SvgEmoji name={isAnswerRevealed ? 'check' : 'eye'} />
                {isAnswerRevealed ? 'Answer Revealed' : 'Reveal Answer'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleNextImage}
              className="gsc-btn-primary py-4 px-6 text-sm uppercase tracking-wider"
            >
              <span className="inline-flex items-center gap-1.5">
                {roundNumber >= totalMatchRounds
                  ? <><SvgEmoji name="flag" /> Finish Match</>
                  : <>Next Image <SvgEmoji name="arrow-right" /></>}
              </span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
