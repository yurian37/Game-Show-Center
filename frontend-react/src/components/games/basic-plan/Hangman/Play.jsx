import React, { useState, useEffect, useMemo } from 'react';
import heartFilledImg from '../../../../assets/hangman/heart_filled.webp';
import heartEmptyImg from '../../../../assets/hangman/heart_empty.webp';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const DEFAULT_WORD_POOL = ['CHAMPION', 'VICTORY', 'STUDIO', 'ARENA', 'SHOWCASE', 'OFFLINE'];

export default function HangmanPlay({ profiles = [], setupData = {}, _onSelectWinner }) {
  const maxLives = setupData?.lives_per_round || setupData?.livesPerRound || 6;
  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 1;
  const numPlayers = Array.isArray(profiles) && profiles.length > 0 ? profiles.length : 1;

  // Total Rounds limit = number of players * roundsPerPlayer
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

  // Active working word pool (cloned)
  const [workingPool, setWorkingPool] = useState([]);
  const [currentRoundNumber, setCurrentRoundNumber] = useState(1);
  const [currentWord, setCurrentWord] = useState('');
  const [guessedLetters, setGuessedLetters] = useState([]);
  const [usedLetters, setUsedLetters] = useState([]);
  const [livesLeft, setLivesLeft] = useState(maxLives);

  const [inputLetter, setInputLetter] = useState('');
  const [inputFullWord, setInputFullWord] = useState('');

  const [gameState, setGameState] = useState('playing'); // 'playing', 'won', 'lost'
  const [endMessage, setEndMessage] = useState('');

  // Initialize round 1 on mount or when setupData changes
  useEffect(() => {
    let pool = [...initialPool];
    if (pool.length === 0) pool = [...DEFAULT_WORD_POOL];

    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosenWord = pool[randomIndex].toUpperCase().trim();
    pool.splice(randomIndex, 1);

    setWorkingPool(pool);
    setCurrentRoundNumber(1);
    setCurrentWord(chosenWord);
    setGuessedLetters([]);
    setUsedLetters([]);
    setLivesLeft(maxLives);
    setInputLetter('');
    setInputFullWord('');
    setGameState('playing');
    setEndMessage('');
  }, [initialPool, maxLives]);

  // Advance to next round on button click
  const handleNextRound = () => {
    let pool = [...workingPool];
    if (pool.length === 0) {
      pool = [...initialPool];
    }
    if (pool.length === 0) {
      pool = [...DEFAULT_WORD_POOL];
    }

    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosenWord = pool[randomIndex].toUpperCase().trim();
    pool.splice(randomIndex, 1);

    setWorkingPool(pool);
    setCurrentRoundNumber(prev => prev + 1);
    setCurrentWord(chosenWord);
    setGuessedLetters([]);
    setUsedLetters([]);
    setLivesLeft(maxLives);
    setInputLetter('');
    setInputFullWord('');
    setGameState('playing');
    setEndMessage('');
  };

  // Handle Letter Submission
  const handleSubmitLetter = (e) => {
    e.preventDefault();
    if (gameState !== 'playing' || !inputLetter.trim()) return;

    const letter = inputLetter.trim().toUpperCase()[0];
    setInputLetter('');

    // Check if letter was already used
    if (usedLetters.includes(letter)) {
      // Deduct 1 life for repeated letter
      const newLives = livesLeft - 1;
      setLivesLeft(newLives);

      if (newLives <= 0) {
        setGameState('lost');
        setEndMessage(`Out of hearts! The word was "${currentWord}".`);
        soundManager.playDynamicSfx('hangman', 'round_lost', 0.9);
      } else {
        soundManager.playDynamicSfx('hangman', 'letter_miss', 0.8);
      }
      return;
    }

    // Register as used letter
    const updatedUsed = [...usedLetters, letter];
    setUsedLetters(updatedUsed);

    // Check if letter is not in word
    if (!currentWord.includes(letter)) {
      // Deduct 1 life for wrong letter
      const newLives = livesLeft - 1;
      setLivesLeft(newLives);

      if (newLives <= 0) {
        setGameState('lost');
        setEndMessage(`Out of hearts! The word was "${currentWord}".`);
        soundManager.playDynamicSfx('hangman', 'round_lost', 0.9);
      } else {
        soundManager.playDynamicSfx('hangman', 'letter_miss', 0.8);
      }
      return;
    }

    // Correct new letter
    const updatedGuessed = [...guessedLetters, letter];
    setGuessedLetters(updatedGuessed);

    // Check if entire word is guessed
    const isWordComplete = currentWord.split('').every(ch => updatedGuessed.includes(ch));
    if (isWordComplete) {
      setGameState('won');
      setEndMessage(`CONGRATULATIONS! You solved the word with ${livesLeft} heart(s) remaining!`);
      soundManager.playDynamicSfx('hangman', 'word_solved', 0.9);
    } else {
      soundManager.playDynamicSfx('hangman', 'letter_hit', 0.8);
    }
  };

  // Handle Full Word Submission
  const handleSubmitFullWord = (e) => {
    e.preventDefault();
    if (gameState !== 'playing' || !inputFullWord.trim()) return;

    const attemptedWord = inputFullWord.trim().toUpperCase();
    setInputFullWord('');

    if (attemptedWord === currentWord) {
      // WIN: Reveal all letters and mark them as used
      const allLetters = Array.from(new Set(currentWord.split('')));
      setGuessedLetters(allLetters);
      setUsedLetters(prev => Array.from(new Set([...prev, ...allLetters])));
      setGameState('won');
      setEndMessage(`BRILLIANT! You guessed the entire word correctly with ${livesLeft} heart(s) remaining!`);
      soundManager.playDynamicSfx('hangman', 'word_solved', 0.9);
    } else {
      // LOSS: Lose ALL hearts immediately
      setLivesLeft(0);
      setGameState('lost');
      setEndMessage(`Incorrect full word guess! You lost all hearts. The word was "${currentWord}".`);
      soundManager.playDynamicSfx('hangman', 'round_lost', 0.9);
    }
  };

  // Render Image Hearts Bar
  const renderHearts = () => {
    const hearts = [];
    for (let i = 0; i < maxLives; i++) {
      const isFilled = i < livesLeft;
      hearts.push(
        <img
          key={i}
          src={isFilled ? heartFilledImg : heartEmptyImg}
          alt={isFilled ? "Filled Heart" : "Empty Heart"}
          className={`w-9 h-9 object-contain transition-all transform hover:scale-110 ${
            isFilled ? 'drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]' : 'opacity-40'
          }`}
        />
      );
    }
    return hearts;
  };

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
          {renderHearts()}
        </div>
      </div>

      {/* WORD TILES DISPLAY */}
      <div className="flex flex-wrap justify-center gap-3 my-6">
        {currentWord.split('').map((char, idx) => {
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

      {/* INPUT FORM CONTROLS (VISIBLE ONLY WHILE PLAYING) */}
      {gameState === 'playing' && (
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