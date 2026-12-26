import React, { useState, useEffect, useMemo, useRef } from 'react';
import heartFilledImg from '../../../../assets/hangman/heart_filled.webp';
import heartEmptyImg from '../../../../assets/hangman/heart_empty.webp';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const DEFAULT_WORD_POOL = ['CHAMPION', 'VICTORY', 'STUDIO', 'ARENA', 'SHOWCASE', 'OFFLINE'];
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function normalizeWordEntry(entry) {
  if (entry && typeof entry === 'object') {
    const word = String(entry.word || entry.text || 'CHAMPION').toUpperCase().trim();
    const hint = typeof entry.hint === 'string' && entry.hint.trim() ? entry.hint.trim() : '';
    return { word: word || 'CHAMPION', hint };
  }
  const word = String(entry || 'CHAMPION').toUpperCase().trim();
  return { word: word || 'CHAMPION', hint: '' };
}

function drawNextWord(sourcePool) {
  const pool = Array.isArray(sourcePool) && sourcePool.length > 0
    ? [...sourcePool]
    : [...DEFAULT_WORD_POOL];
  const randomIndex = Math.floor(Math.random() * pool.length);
  const chosen = normalizeWordEntry(pool[randomIndex]);
  pool.splice(randomIndex, 1);
  return { pool, chosen };
}

export default function HangmanPlay({
  profiles = [],
  setupData = {},
  _onSelectWinner,
  viewRole = 'host',
  syncedPublicState = null,
  onSyncState,
}) {
  const isAudience = viewRole === 'audience';

  const maxLives = setupData?.lives_per_round || setupData?.livesPerRound || 6;
  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 1;
  const numPlayers = Array.isArray(profiles) && profiles.length > 0 ? profiles.length : 1;
  const totalRounds = numPlayers * roundsPerPlayer;

  const initialPool = useMemo(() => {
    if (Array.isArray(setupData?.wordPool) && setupData.wordPool.length > 0) {
      return setupData.wordPool;
    }
    if (Array.isArray(setupData?.word_pool) && setupData.word_pool.length > 0) {
      return setupData.word_pool;
    }
    return DEFAULT_WORD_POOL;
  }, [setupData]);

  const [roundState, setRoundState] = useState(() => {
    const { pool, chosen } = drawNextWord(initialPool);
    return {
      workingPool: pool,
      currentRoundNumber: 1,
      currentWord: chosen.word,
      currentHint: chosen.hint,
      hintRevealed: false,
      guessedLetters: [],
      usedLetters: [],
      livesLeft: maxLives,
      gameState: 'playing', // 'playing' | 'won' | 'lost'
      endMessage: '',
    };
  });

  const [inputLetter, setInputLetter] = useState('');
  const [inputFullWord, setInputFullWord] = useState('');

  const onSyncStateRef = useRef(onSyncState);
  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  // Emit strictly sanitized publicState (NEVER include unrevealed word characters before won/lost)
  // and hostSecret (complete secret word & hint exclusively for Host)
  useEffect(() => {
    if (isAudience) return;

    const {
      currentRoundNumber,
      currentWord,
      currentHint,
      hintRevealed,
      guessedLetters,
      usedLetters,
      livesLeft,
      gameState,
      endMessage,
    } = roundState;

    const isRoundFinished = gameState !== 'playing';
    const isLastRound = currentRoundNumber >= totalRounds;

    const maskedTiles = currentWord.split('').map((char) => {
      const isSpace = char === ' ';
      const isGuessed = guessedLetters.includes(char);
      const isRevealed = isSpace || isGuessed || isRoundFinished;
      return {
        char: isRevealed ? char : null,
        isRevealed,
        isMissedReveal: gameState === 'lost' && !isGuessed && !isSpace,
        isSpace,
      };
    });

    const usedLettersStatus = [...usedLetters].sort().map((letter) => ({
      letter,
      isCorrect: currentWord.includes(letter),
    }));

    const publicState = {
      game: 'hangman',
      currentRoundNumber,
      totalRounds,
      roundsPerPlayer,
      maxLives,
      livesLeft,
      wordLength: currentWord.length,
      maskedTiles,
      usedLettersStatus,
      gameState,
      endMessage: isRoundFinished ? endMessage : '',
      isLastRound,
      revealedHint: hintRevealed && currentHint ? currentHint : null,
    };

    const hostSecret = {
      title: `Hangman · Round ${currentRoundNumber} of ${totalRounds}`,
      answer: currentWord,
      hint: currentHint || null,
      details: `${currentWord.length} letras · ${livesLeft}/${maxLives} vidas restantes`,
    };

    onSyncStateRef.current?.({ publicState, hostSecret });
  }, [isAudience, roundState, totalRounds, roundsPerPlayer, maxLives]);

  // Advance to next round (Host only)
  const handleNextRound = () => {
    if (isAudience) return;
    let sourcePool = roundState.workingPool.length > 0 ? roundState.workingPool : initialPool;
    const { pool, chosen } = drawNextWord(sourcePool);

    setRoundState((prev) => ({
      workingPool: pool,
      currentRoundNumber: prev.currentRoundNumber + 1,
      currentWord: chosen.word,
      currentHint: chosen.hint,
      hintRevealed: false,
      guessedLetters: [],
      usedLetters: [],
      livesLeft: maxLives,
      gameState: 'playing',
      endMessage: '',
    }));
    setInputLetter('');
    setInputFullWord('');
  };

  // Process a single letter guess (used by both A–Z keyboard and letter form)
  const processLetterGuess = (rawLetter) => {
    if (isAudience || roundState.gameState !== 'playing' || !rawLetter) return;
    const letter = rawLetter.trim().toUpperCase()[0];
    if (!letter) return;

    const { currentWord, usedLetters, guessedLetters, livesLeft } = roundState;

    // Repeated letter deducts 1 life
    if (usedLetters.includes(letter)) {
      const newLives = livesLeft - 1;
      if (newLives <= 0) {
        setRoundState((prev) => ({
          ...prev,
          livesLeft: 0,
          gameState: 'lost',
          endMessage: `Out of hearts! The word was "${currentWord}".`,
        }));
        soundManager.playDynamicSfx('hangman', 'round_lost', 0.9);
      } else {
        setRoundState((prev) => ({ ...prev, livesLeft: newLives }));
        soundManager.playDynamicSfx('hangman', 'letter_miss', 0.8);
      }
      return;
    }

    const updatedUsed = [...usedLetters, letter];

    if (!currentWord.includes(letter)) {
      const newLives = livesLeft - 1;
      if (newLives <= 0) {
        setRoundState((prev) => ({
          ...prev,
          usedLetters: updatedUsed,
          livesLeft: 0,
          gameState: 'lost',
          endMessage: `Out of hearts! The word was "${currentWord}".`,
        }));
        soundManager.playDynamicSfx('hangman', 'round_lost', 0.9);
      } else {
        setRoundState((prev) => ({
          ...prev,
          usedLetters: updatedUsed,
          livesLeft: newLives,
        }));
        soundManager.playDynamicSfx('hangman', 'letter_miss', 0.8);
      }
      return;
    }

    const updatedGuessed = [...guessedLetters, letter];
    const isWordComplete = currentWord
      .split('')
      .every((ch) => ch === ' ' || updatedGuessed.includes(ch));

    if (isWordComplete) {
      setRoundState((prev) => ({
        ...prev,
        usedLetters: updatedUsed,
        guessedLetters: updatedGuessed,
        gameState: 'won',
        endMessage: `CONGRATULATIONS! You solved the word with ${livesLeft} heart(s) remaining!`,
      }));
      soundManager.playDynamicSfx('hangman', 'word_solved', 0.9);
    } else {
      setRoundState((prev) => ({
        ...prev,
        usedLetters: updatedUsed,
        guessedLetters: updatedGuessed,
      }));
      soundManager.playDynamicSfx('hangman', 'letter_hit', 0.8);
    }
  };

  const handleSubmitLetter = (e) => {
    e.preventDefault();
    if (!inputLetter.trim()) return;
    const letter = inputLetter.trim().toUpperCase()[0];
    setInputLetter('');
    processLetterGuess(letter);
  };

  const handleSubmitFullWord = (e) => {
    e.preventDefault();
    if (isAudience || roundState.gameState !== 'playing' || !inputFullWord.trim()) return;

    const attemptedWord = inputFullWord.trim().toUpperCase();
    setInputFullWord('');

    const { currentWord, livesLeft } = roundState;

    if (attemptedWord === currentWord) {
      const allLetters = Array.from(new Set(currentWord.split('').filter((c) => c !== ' ')));
      setRoundState((prev) => ({
        ...prev,
        guessedLetters: allLetters,
        usedLetters: Array.from(new Set([...prev.usedLetters, ...allLetters])),
        gameState: 'won',
        endMessage: `BRILLIANT! You guessed the entire word correctly with ${livesLeft} heart(s) remaining!`,
      }));
      soundManager.playDynamicSfx('hangman', 'word_solved', 0.9);
    } else {
      setRoundState((prev) => ({
        ...prev,
        livesLeft: 0,
        gameState: 'lost',
        endMessage: `Incorrect full word guess! You lost all hearts. The word was "${currentWord}".`,
      }));
      soundManager.playDynamicSfx('hangman', 'round_lost', 0.9);
    }
  };

  const renderHearts = (lives, max) => {
    const hearts = [];
    for (let i = 0; i < max; i += 1) {
      const isFilled = i < lives;
      hearts.push(
        <img
          key={i}
          src={isFilled ? heartFilledImg : heartEmptyImg}
          alt={isFilled ? 'Filled Heart' : 'Empty Heart'}
          className={`w-9 h-9 object-contain transition-all transform ${
            isFilled ? 'drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]' : 'opacity-40'
          }`}
        />
      );
    }
    return hearts;
  };

  // =========================================================================
  // AUDIENCE VIEW (STRICTLY READ-ONLY FROM syncedPublicState — ZERO SPOILERS)
  // =========================================================================
  if (isAudience) {
    const pub = syncedPublicState?.game === 'hangman' ? syncedPublicState : null;

    if (!pub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="letters-abc" size={36} className="mb-3 text-gsc-accent-text" />
          <p className="text-sm font-bold">Preparando Hangman…</p>
        </div>
      );
    }

    const tiles = Array.isArray(pub.maskedTiles) ? pub.maskedTiles : [];
    const usedStatus = Array.isArray(pub.usedLettersStatus) ? pub.usedLettersStatus : [];

    return (
      <div className="w-full flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-fadeIn max-w-3xl mx-auto text-gsc-text-primary">
        <div className="mb-6 flex flex-col items-center gap-2">
          <span className="text-xs sm:text-sm font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-4 py-1.5 rounded-full border border-indigo-500/30">
            Round {pub.currentRoundNumber} of {pub.totalRounds}
          </span>

          <span className="text-xs font-black text-gsc-danger-text uppercase tracking-widest mt-1">
            LIVES REMAINING ({pub.livesLeft} / {pub.maxLives})
          </span>

          <div className="flex gap-2 bg-gsc-surface px-5 py-3 rounded-2xl border border-gsc-border-subtle shadow-inner items-center">
            {renderHearts(pub.livesLeft, pub.maxLives)}
          </div>
        </div>

        {/* REVEALED HINT IF HOST ENABLED IT */}
        {pub.revealedHint && (
          <div className="mb-4 px-4 py-2 rounded-xl bg-gsc-gold-soft border border-amber-500/40 text-xs sm:text-sm font-bold text-gsc-gold-text inline-flex items-center gap-2 animate-fadeIn">
            <SvgEmoji name="bulb" size={16} />
            <span>Hint: {pub.revealedHint}</span>
          </div>
        )}

        {/* MASKED WORD TILES */}
        <div className="flex flex-wrap justify-center gap-3 my-6">
          {tiles.map((tile, idx) =>
            tile.isSpace ? (
              <div key={idx} className="w-6 h-14" aria-hidden="true" />
            ) : (
              <div
                key={idx}
                className={`w-14 h-16 sm:w-16 sm:h-20 rounded-2xl border-2 flex items-center justify-center text-3xl sm:text-4xl font-black shadow-md transition-all ${
                  tile.isRevealed
                    ? tile.isMissedReveal
                      ? 'bg-gsc-danger-soft border-gsc-danger text-gsc-danger-text'
                      : 'bg-gsc-accent-soft border-gsc-accent text-gsc-accent-text'
                    : 'bg-gsc-surface border-gsc-border-strong text-transparent'
                }`}
              >
                {tile.isRevealed ? tile.char : '_'}
              </div>
            )
          )}
        </div>

        <span className="text-xs font-bold text-gsc-text-secondary mb-5 bg-gsc-elevated px-4 py-1.5 rounded-full border border-gsc-border-subtle">
          Word Length: {pub.wordLength} letters
        </span>

        {/* USED LETTERS */}
        <div className="w-full gsc-card p-4 mb-6 flex flex-col items-center gap-2.5">
          <div className="flex items-center justify-between w-full px-1">
            <span className="text-xs font-black text-gsc-text-secondary uppercase tracking-wider flex items-center gap-1.5">
              <SvgEmoji name="letters-case" />
              <span>Used Letters</span>
            </span>
            <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-gsc-elevated border border-gsc-border-subtle text-gsc-accent-text">
              {usedStatus.length}
            </span>
          </div>

          {usedStatus.length === 0 ? (
            <p className="text-xs text-gsc-text-muted font-medium py-2 italic tracking-wide">
              No letters used yet
            </p>
          ) : (
            <div className="flex flex-wrap justify-center gap-2 pt-1 w-full">
              {usedStatus.map(({ letter, isCorrect }) => (
                <span
                  key={letter}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl font-black text-sm transition-all shadow-sm ${
                    isCorrect
                      ? 'bg-gsc-success-soft border border-emerald-600/40 text-gsc-success-text'
                      : 'bg-gsc-danger-soft border border-rose-600/40 text-gsc-danger-text line-through'
                  }`}
                >
                  <span>{letter}</span>
                  <span className="text-[10px] font-bold no-underline opacity-90">
                    {isCorrect ? <SvgEmoji name="check" /> : <SvgEmoji name="close" />}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* VICTORY / GAME OVER BANNER */}
        {pub.gameState !== 'playing' && (
          <div
            className={`w-full p-6 rounded-3xl border-2 mb-4 shadow-xl animate-fadeIn ${
              pub.gameState === 'won'
                ? 'bg-gsc-success-soft border-emerald-600 text-gsc-success-text'
                : 'bg-gsc-danger-soft border-rose-600 text-gsc-danger-text'
            }`}
          >
            <div className="text-4xl mb-2 flex items-center justify-center">
              {pub.gameState === 'won' ? <SvgEmoji name="crown" size={40} /> : <SvgEmoji name="skull" size={40} />}
            </div>
            <h3 className="text-2xl font-black mb-2 uppercase text-gsc-text-primary">
              {pub.gameState === 'won' ? 'ROUND VICTORY!' : 'ROUND OVER'}
            </h3>
            <p className="text-sm font-bold leading-relaxed text-gsc-text-primary">{pub.endMessage}</p>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // HOST VIEW (FULL KEYBOARD A-Z + LETTER / WORD INPUTS + SINGLE-SCREEN OK)
  // =========================================================================
  const {
    workingPool,
    currentRoundNumber,
    currentWord,
    currentHint,
    hintRevealed,
    guessedLetters,
    usedLetters,
    livesLeft,
    gameState,
    endMessage,
  } = roundState;

  const isLastRound = currentRoundNumber >= totalRounds;

  return (
    <div className="w-full flex flex-col items-center justify-center p-6 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-primary">

      {/* ROUND COUNTER & HEARTS LIVES BAR */}
      <div className="mb-6 flex flex-col items-center gap-2">
        <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-3.5 py-1 rounded-full border border-indigo-500/30">
          Round {currentRoundNumber} of {totalRounds} ({roundsPerPlayer} round/player)
        </span>

        <span className="text-[11px] font-black text-gsc-danger-text uppercase tracking-widest mt-1">
          LIVES REMAINING ({livesLeft} / {maxLives})
        </span>

        <div className="flex gap-2 bg-gsc-surface px-5 py-3 rounded-2xl border border-gsc-border-subtle shadow-inner items-center">
          {renderHearts(livesLeft, maxLives)}
        </div>
      </div>

      {/* OPTIONAL HINT REVEAL CONTROL IF WORD ENTRY HAS A HINT */}
      {currentHint && (
        <div className="mb-4 flex items-center justify-center gap-2">
          {hintRevealed ? (
            <span className="px-3.5 py-1.5 rounded-xl bg-gsc-gold-soft border border-amber-500/40 text-xs font-bold text-gsc-gold-text inline-flex items-center gap-1.5">
              <SvgEmoji name="bulb" size={14} /> Hint Revealed: {currentHint}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setRoundState((prev) => ({ ...prev, hintRevealed: true }))}
              className="gsc-btn-secondary py-1.5 px-3.5 text-xs text-gsc-gold-text"
            >
              <SvgEmoji name="bulb" size={14} /> Reveal Hint to Audience
            </button>
          )}
        </div>
      )}

      {/* WORD TILES DISPLAY */}
      <div className="flex flex-wrap justify-center gap-3 my-6">
        {currentWord.split('').map((char, idx) => {
          if (char === ' ') {
            return <div key={idx} className="w-5 h-14" aria-hidden="true" />;
          }
          const isRevealed = guessedLetters.includes(char) || gameState !== 'playing';
          return (
            <div
              key={idx}
              className={`w-12 h-14 rounded-2xl border-2 flex items-center justify-center text-2xl font-black shadow-md transition-all ${
                isRevealed
                  ? (gameState === 'lost' && !guessedLetters.includes(char)
                      ? 'bg-gsc-danger-soft border-gsc-danger text-gsc-danger-text'
                      : 'bg-gsc-accent-soft border-gsc-accent text-gsc-accent-text')
                  : 'bg-gsc-surface border-gsc-border-strong text-transparent'
              }`}
            >
              {isRevealed ? char : '_'}
            </div>
          );
        })}
      </div>

      {/* WORD LENGTH BADGE */}
      <span className="text-xs font-bold text-gsc-text-secondary mb-5 bg-gsc-elevated px-3.5 py-1 rounded-full border border-gsc-border-subtle">
        Word Length: {currentWord.length} letters • Words Remaining in Pool: {workingPool.length}
      </span>

      {/* USED LETTERS LIST DISPLAY */}
      <div className="w-full gsc-card p-4 mb-6 flex flex-col items-center gap-2.5 transition-all">
        <div className="flex items-center justify-between w-full px-1">
          <span className="text-xs font-black text-gsc-text-secondary uppercase tracking-wider flex items-center gap-1.5">
            <SvgEmoji name="letters-case" />
            <span>Used Letters</span>
          </span>
          <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-gsc-elevated border border-gsc-border-subtle text-gsc-accent-text">
            {usedLetters.length}
          </span>
        </div>

        {usedLetters.length === 0 ? (
          <p className="text-xs text-gsc-text-muted font-medium py-2 italic tracking-wide">
            No letters used yet
          </p>
        ) : (
          <div className="flex flex-wrap justify-center gap-2 pt-1 w-full">
            {[...usedLetters].sort().map((letter) => {
              const isCorrect = currentWord.includes(letter);
              return (
                <span
                  key={letter}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl font-black text-xs transition-all shadow-sm ${
                    isCorrect
                      ? 'bg-gsc-success-soft border border-emerald-600/40 text-gsc-success-text'
                      : 'bg-gsc-danger-soft border border-rose-600/40 text-gsc-danger-text line-through'
                  }`}
                >
                  <span className="text-sm font-black">{letter}</span>
                  <span className="text-[10px] font-bold no-underline opacity-90">{isCorrect ? <SvgEmoji name="check" /> : <SvgEmoji name="close" />}</span>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* HOST A-Z QUICK KEYBOARD + INPUT FORMS (VISIBLE ONLY WHILE PLAYING) */}
      {gameState === 'playing' && (
        <>
          <div className="w-full gsc-card p-3.5 mb-4">
            <div className="flex flex-wrap justify-center gap-1.5">
              {ALPHABET.map((letter) => {
                const isUsed = usedLetters.includes(letter);
                const isHit = isUsed && currentWord.includes(letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => processLetterGuess(letter)}
                    className={`w-9 h-9 rounded-lg text-xs font-black font-mono transition-all cursor-pointer border ${
                      isHit
                        ? 'bg-gsc-success-soft border-emerald-500/50 text-gsc-success-text'
                        : isUsed
                          ? 'bg-gsc-danger-soft border-rose-500/40 text-gsc-danger-text opacity-65'
                          : 'bg-gsc-interactive hover:bg-gsc-interactive-hover border-gsc-interactive-border text-gsc-text-primary hover:border-gsc-accent active:scale-95'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* 1. GUESS SINGLE LETTER */}
            <form onSubmit={handleSubmitLetter} className="gsc-card p-4 flex flex-col gap-3">
              <label className="text-xs font-black text-gsc-accent-text uppercase tracking-wider text-left">
                <SvgEmoji name="letters-abc" className="mr-1.5" /> Guess a Single Letter
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputLetter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setInputLetter(val ? val[val.length - 1].toUpperCase() : '');
                  }}
                  placeholder="A-Z"
                  className="gsc-input w-16 px-2 py-2 text-center text-lg font-black uppercase"
                />
                <button
                  type="submit"
                  className="gsc-btn-primary flex-1 text-xs uppercase tracking-wider"
                >
                  Submit Letter
                </button>
              </div>
            </form>

            {/* 2. GUESS FULL WORD */}
            <form onSubmit={handleSubmitFullWord} className="gsc-card p-4 flex flex-col gap-3">
              <label className="text-xs font-black text-gsc-gold-text uppercase tracking-wider text-left">
                <SvgEmoji name="bulb" className="mr-1.5" /> Solve Entire Word
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputFullWord}
                  onChange={(e) => setInputFullWord(e.target.value.toUpperCase())}
                  placeholder="FULL WORD..."
                  className="gsc-input flex-1 px-4 py-2 text-sm font-bold uppercase"
                />
                <button
                  type="submit"
                  className="gsc-btn-gold text-xs uppercase tracking-wider px-4 shrink-0"
                >
                  Solve Word
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      {/* GAME OVER / VICTORY BANNER & NEXT ROUND OR GAME COMPLETED BUTTON */}
      {gameState !== 'playing' && (
        <div className={`w-full p-6 rounded-3xl border-2 mb-6 shadow-xl animate-bounce-short ${
          gameState === 'won'
            ? 'bg-gsc-success-soft border-emerald-600 text-gsc-success-text'
            : 'bg-gsc-danger-soft border-rose-600 text-gsc-danger-text'
        }`}>
          <div className="text-4xl mb-2 flex items-center justify-center">{gameState === 'won' ? <SvgEmoji name="crown" size={40} /> : <SvgEmoji name="skull" size={40} />}</div>
          <h3 className="text-xl font-black mb-2 uppercase text-gsc-text-primary">{gameState === 'won' ? 'ROUND VICTORY!' : 'ROUND OVER'}</h3>
          <p className="text-sm font-bold leading-relaxed mb-6 text-gsc-text-primary">{endMessage}</p>

          {!isLastRound ? (
            <button
              type="button"
              onClick={handleNextRound}
              className="gsc-btn-primary px-8 py-3.5 text-sm uppercase tracking-wider"
            >
              NEXT ROUND
            </button>
          ) : (
            <div className="inline-block bg-gsc-surface border-2 border-amber-500 text-gsc-gold-text px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-widest shadow-md">
              <SvgEmoji name="flag" className="mr-1.5 inline" /> HANGMAN MATCH COMPLETED! ({totalRounds} of {totalRounds} Rounds Played)
            </div>
          )}
        </div>
      )}

    </div>
  );
}
