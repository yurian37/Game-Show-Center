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

export default function GuessCharacterPlay({ profiles = [], setupData = {}, onSelectWinner }) {
  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 3;
  const numPlayers = Array.isArray(profiles) && profiles.length > 0 ? profiles.length : 1;
  const totalMatchRounds = numPlayers * roundsPerPlayer;

  const enableTimer = setupData?.enable_timer !== false && setupData?.enableTimer !== false;
  const timerInitialDuration = setupData?.timer_seconds || setupData?.timerSeconds || 30;

  // Normalized Character Pool ({ image, text })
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

  // Session State
  const [workingPool, setWorkingPool] = useState([]);
  const [currentCharacter, setCurrentCharacter] = useState({ image: '', text: '' });
  const [isRoundActive, setIsRoundActive] = useState(false); // Rule 1: Hidden before starting turn
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false); // Hidden until Reveal Answer or timer hits 0
  const [roundNumber, setRoundNumber] = useState(1);
  const [isMatchFinished, setIsMatchFinished] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Timer State
  const [timeRemaining, setTimeRemaining] = useState(timerInitialDuration);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  const timerIntervalRef = useRef(null);

  // Initialize pool & first character
  useEffect(() => {
    let pool = [...initialPool];
    if (pool.length === 0) pool = [...DEFAULT_CHARACTERS];

    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosen = pool[randomIndex];
    pool.splice(randomIndex, 1); // Rule: Non-repeating within game session

    setWorkingPool(pool);
    setCurrentCharacter(chosen);
    setIsRoundActive(false);
    setIsAnswerRevealed(false);
    setRoundNumber(1);
    setIsMatchFinished(false);
    setImageLoaded(false);
    setTimeRemaining(timerInitialDuration);
    setIsTimerRunning(false);
  }, [initialPool, timerInitialDuration]);

  // Timer interval effect
  useEffect(() => {
    if (isTimerRunning && enableTimer) {
      timerIntervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            setIsTimerRunning(false);
            setIsAnswerRevealed(true); // Auto-reveal answer when countdown timer expires
            soundManager.playDynamicSfx('guessthecharacter', 'time_over', 0.9);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [isTimerRunning, enableTimer]);

  // Rule 2: Start Turn
  const handleStartTurn = () => {
    setIsRoundActive(true);
    setIsAnswerRevealed(false);
    setImageLoaded(false);
    setTimeRemaining(timerInitialDuration);
    soundManager.playDynamicSfx('guessthecharacter', 'start_game', 0.85);
    if (enableTimer) {
      setIsTimerRunning(true);
    }
  };

  // Manual Reveal Answer
  const handleRevealAnswer = () => {
    setIsAnswerRevealed(true);
    setIsTimerRunning(false);
    soundManager.playDynamicSfx('guessthecharacter', 'bullseye', 0.85);
  };

  // Rule 4: Next Image (Manual advance)
  const handleNextImage = () => {
    if (roundNumber >= totalMatchRounds) {
      // Rule 5: Match finished
      setIsMatchFinished(true);
      setIsRoundActive(false);
      setIsAnswerRevealed(false);
      setIsTimerRunning(false);
      soundManager.playDynamicSfx('guessthecharacter', 'round_end', 0.9);
      return;
    }

    let pool = [...workingPool];
    if (pool.length === 0) {
      pool = [...initialPool];
    }
    if (pool.length === 0) {
      pool = [...DEFAULT_CHARACTERS];
    }

    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosen = pool[randomIndex];
    pool.splice(randomIndex, 1); // Exclude from pool

    setWorkingPool(pool);
    setCurrentCharacter(chosen);
    setIsAnswerRevealed(false);
    setImageLoaded(false);
    setRoundNumber((prev) => prev + 1);
    soundManager.playDynamicSfx('guessthecharacter', 'next_image', 0.8);

    // Reset timer & start counting down for next image
    setTimeRemaining(timerInitialDuration);
    if (enableTimer) {
      setIsTimerRunning(true);
    }
  };

  // Digital Timer Display using image assets (0-9 and colon)
  const renderDigitalTimer = () => {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;

    const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
    const secStr = seconds < 10 ? `0${seconds}` : `${seconds}`;

    const isUrgent = timeRemaining <= 5 && timeRemaining > 0;
    const isTimesUp = timeRemaining === 0;

    return (
      <div className={`flex items-center justify-center gap-1 bg-[#101422] px-5 py-2.5 rounded-2xl border-2 transition-all duration-300 ${
        isTimesUp 
          ? 'border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.5)] animate-pulse'
          : isUrgent 
          ? 'border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.4)]'
          : 'border-gsc-border-strong shadow-md'
      }`}>
        {/* Minutes Digits */}
        {minStr.split('').map((ch, idx) => (
          <img
            key={`m-${idx}`}
            src={DIGIT_IMGS[parseInt(ch)] || digit0}
            alt={ch}
            className="h-9 md:h-11 object-contain drop-shadow-[0_0_6px_rgba(99,102,241,0.5)]"
          />
        ))}

        {/* Colon Separator */}
        <img
          src={colonImg}
          alt=":"
          className={`h-7 md:h-9 object-contain mx-0.5 ${isTimerRunning ? 'animate-pulse' : ''}`}
        />

        {/* Seconds Digits */}
        {secStr.split('').map((ch, idx) => (
          <img
            key={`s-${idx}`}
            src={DIGIT_IMGS[parseInt(ch)] || digit0}
            alt={ch}
            className={`h-9 md:h-11 object-contain ${
              isTimesUp ? 'drop-shadow-[0_0_8px_rgba(244,63,94,0.8)]' : 'drop-shadow-[0_0_6px_rgba(99,102,241,0.5)]'
            }`}
          />
        ))}
      </div>
    );
  };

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

      {/* ========================================================================= */}
      {/* 1. MATCH COMPLETED SCREEN (When all images/rounds are played)             */}
      {/* ========================================================================= */}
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
        /* ========================================================================= */
        /* 2. RULE 1: WAITING SCREEN (Hidden before starting turn)                    */
        /* ========================================================================= */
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
        /* ========================================================================= */
        /* 3. ACTIVE ROUND SCREEN: Fixed Image Viewport + Digital Timer + Controls    */
        /* ========================================================================= */
        <div className="w-full flex flex-col items-center gap-4">
          
          {/* DIGITAL COUNTDOWN TIMER (OUTSIDE IMAGE CONTAINER) */}
          {enableTimer && (
            <div className="z-20">
              {renderDigitalTimer()}
            </div>
          )}

          {/* IMAGE CONTAINER (SPECIFIC FIXED SIZE: 680px x 380px) */}
          <div className="w-full max-w-[680px] h-[380px] rounded-3xl overflow-hidden relative border-2 border-gsc-border-strong bg-gsc-stage-3d shadow-xl flex items-center justify-center group">
            
            {/* SKELETON / LOADING INDICATOR */}
            {!imageLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gsc-stage-3d z-10">
                <div className="w-8 h-8 border-3 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
                <span className="text-[10px] font-bold text-slate-300 tracking-wider uppercase">Loading Character...</span>
              </div>
            )}

            {/* CHARACTER IMAGE */}
            <img
              src={currentCharacter.image}
              alt={`Character ${roundNumber}`}
              onLoad={() => setImageLoaded(true)}
              onError={(e) => {
                setImageLoaded(true);
                e.target.onerror = null;
                e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="680" height="380" viewBox="0 0 24 24" fill="none" stroke="%236366f1" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/></svg>';
              }}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* IMAGE NUMBER / TOTAL PER ROUND BADGE (BOTTOM CENTER) */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 shadow-lg">
              <span className="text-xs font-black text-white tracking-wider">
                <SvgEmoji name="masks" className="mr-1.5 inline" /> {roundNumber} / {totalMatchRounds}
              </span>
            </div>
          </div>

          {/* ANSWER REVEAL BANNER (Hidden until Reveal Answer is pressed or timer hits 0) */}
          <div className={`w-full max-w-[680px] rounded-2xl border-2 px-6 py-3.5 transition-all duration-300 ${
            isAnswerRevealed
              ? 'bg-emerald-500/15 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
              : 'bg-gsc-elevated border-gsc-border-subtle'
          }`}>
            {isAnswerRevealed ? (
              <div className="flex flex-col items-center gap-0.5 animate-fadeIn">
                <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1">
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

          {/* ACTION BUTTONS: REVEAL ANSWER + NEXT IMAGE */}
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
