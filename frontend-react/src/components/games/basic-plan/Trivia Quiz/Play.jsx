import React, { useState, useEffect, useMemo, useRef } from 'react';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const DEFAULT_QUESTIONS = [
  { question: "What is the capital of France?", answer: "Paris" },
  { question: "Which planet is known as the Red Planet?", answer: "Mars" },
  { question: "What is the largest ocean on Earth?", answer: "Pacific Ocean" },
  { question: "Who painted the Mona Lisa?", answer: "Leonardo da Vinci" },
  { question: "What element has the chemical symbol 'O'?", answer: "Oxygen" },
  { question: "Which animal is the largest mammal in the world?", answer: "Blue Whale" },
  { question: "What is the hardest natural substance on Earth?", answer: "Diamond" },
  { question: "In which country can you find the Pyramids of Giza?", answer: "Egypt" },
  { question: "What is the studio that developed Game Show Center?", answer: "YonIA Enterprise" },
  { question: "How many continents are there on Earth?", answer: "7" },
  { question: "What is the fastest land animal in the world?", answer: "Cheetah" },
  { question: "Which gas do plants absorb during photosynthesis?", answer: "Carbon Dioxide" }
];

function drawInitialTriviaRound(sourcePool) {
  const pool = Array.isArray(sourcePool) && sourcePool.length > 0
    ? [...sourcePool]
    : [...DEFAULT_QUESTIONS];
  const randomIndex = Math.floor(Math.random() * pool.length);
  const chosen = pool[randomIndex] || DEFAULT_QUESTIONS[0];
  pool.splice(randomIndex, 1);
  return { pool, chosen };
}

export default function TriviaQuizPlay({
  profiles = [],
  setupData = {},
  viewRole = 'host',
  syncedPublicState = null,
  onSyncState,
}) {
  const isAudience = viewRole === 'audience';

  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 3;
  const numPlayers = Array.isArray(profiles) && profiles.length > 0 ? profiles.length : 1;
  const maxQuestions = numPlayers * roundsPerPlayer;

  const initialPool = useMemo(() => {
    const rawPool = setupData?.question_pool || setupData?.questionPool;
    return Array.isArray(rawPool) && rawPool.length > 0 ? rawPool : DEFAULT_QUESTIONS;
  }, [setupData]);

  const [roundState, setRoundState] = useState(() => {
    const { pool, chosen } = drawInitialTriviaRound(initialPool);
    return {
      workingPool: pool,
      currentQuestion: chosen,
      showAnswer: false,
      selectedOptionIndex: null,
      questionNumber: 1,
      isRoundCompleted: false,
    };
  });

  const onSyncStateRef = useRef(onSyncState);
  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  // Emit strictly separated publicState (NO unrevealed answer) and hostSecret (Host only)
  useEffect(() => {
    if (isAudience) return;
    const {
      workingPool,
      currentQuestion,
      showAnswer,
      selectedOptionIndex,
      questionNumber,
      isRoundCompleted,
    } = roundState;

    const cleanOptions = Array.isArray(currentQuestion?.options)
      ? currentQuestion.options.map((opt) => String(opt))
      : null;

    const publicState = {
      game: 'trivia-quiz',
      questionNumber,
      maxQuestions,
      roundsPerPlayer,
      numPlayers,
      poolRemaining: workingPool.length,
      poolTotal: initialPool.length,
      isRoundCompleted,
      questionText: currentQuestion?.question || '',
      options: cleanOptions,
      selectedOptionIndex,
      showAnswer,
      revealedAnswer: showAnswer ? (currentQuestion?.answer || '') : null,
    };

    const hostSecret =
      !isRoundCompleted && currentQuestion
        ? {
            title: `Trivia Quiz · Question ${Math.min(questionNumber, maxQuestions)} of ${maxQuestions}`,
            answer: currentQuestion.answer || '',
            hint: currentQuestion.hint || null,
            details: showAnswer
              ? 'Respuesta ya revelada en la Pantalla del Público.'
              : 'Oculta en la Pantalla del Público hasta que pulses "Show Answer".',
          }
        : null;

    onSyncStateRef.current?.({ publicState, hostSecret });
  }, [isAudience, roundState, maxQuestions, roundsPerPlayer, numPlayers, initialPool.length]);

  const handleSelectOption = (optIdx) => {
    if (isAudience || roundState.showAnswer) return;
    setRoundState((prev) => ({
      ...prev,
      selectedOptionIndex: prev.selectedOptionIndex === optIdx ? null : optIdx,
    }));
  };

  const handleRevealAnswer = () => {
    if (isAudience || roundState.showAnswer) return;
    setRoundState((prev) => ({ ...prev, showAnswer: true }));
    soundManager.playDynamicSfx('triviaquiz', 'answer_reveal', 0.85);
  };

  const handleNextQuestion = () => {
    if (isAudience) return;
    if (roundState.questionNumber >= maxQuestions) {
      setRoundState((prev) => ({ ...prev, isRoundCompleted: true }));
      soundManager.playDynamicSfx('triviaquiz', 'round_complete', 0.9);
      return;
    }

    let pool = [...roundState.workingPool];
    if (pool.length === 0) {
      pool = [...initialPool];
    }
    if (pool.length === 0) {
      pool = [...DEFAULT_QUESTIONS];
    }

    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosen = pool[randomIndex];
    pool.splice(randomIndex, 1);

    setRoundState((prev) => ({
      ...prev,
      workingPool: pool,
      currentQuestion: chosen,
      showAnswer: false,
      selectedOptionIndex: null,
      questionNumber: prev.questionNumber + 1,
    }));
    soundManager.playDynamicSfx('triviaquiz', 'question_next', 0.75);
  };

  const handleRestartRoundCycle = () => {
    if (isAudience) return;
    const { pool, chosen } = drawInitialTriviaRound(initialPool);
    setRoundState({
      workingPool: pool,
      currentQuestion: chosen,
      showAnswer: false,
      selectedOptionIndex: null,
      questionNumber: 1,
      isRoundCompleted: false,
    });
  };

  // =========================================================================
  // AUDIENCE VIEW (STRICTLY READ-ONLY FROM syncedPublicState)
  // =========================================================================
  if (isAudience) {
    const pub = syncedPublicState?.game === 'trivia-quiz' ? syncedPublicState : null;

    if (!pub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="question" size={36} className="mb-3 text-gsc-accent-text" />
          <p className="text-sm font-bold">Preparando Trivia Quiz…</p>
        </div>
      );
    }

    return (
      <div className="w-full flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-fadeIn max-w-3xl mx-auto text-gsc-text-primary">
        <div className="mb-6 flex flex-col items-center gap-2">
          <span className="text-xs sm:text-sm font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-4 py-1.5 rounded-full border border-indigo-500/30">
            <SvgEmoji name="question" className="mr-1.5 inline" /> Trivia Quiz • Question {Math.min(pub.questionNumber, pub.maxQuestions)} of {pub.maxQuestions}
          </span>
        </div>

        {pub.isRoundCompleted ? (
          <div className="w-full gsc-panel border-2 border-amber-500 p-8 text-center animate-fadeIn my-4 flex flex-col items-center gap-4">
            <div className="text-4xl flex items-center justify-center"><SvgEmoji name="flag" size={44} /></div>
            <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
              TRIVIA MATCH ROUND COMPLETED!
            </h3>
            <p className="text-sm font-bold text-gsc-text-secondary leading-relaxed max-w-md">
              All {pub.maxQuestions} questions for this round have been played.
            </p>
          </div>
        ) : (
          <div className="w-full gsc-panel border-2 border-gsc-border-strong p-8 sm:p-10 mb-4 relative overflow-hidden flex flex-col items-center gap-6">
            <div className="space-y-3 z-10">
              <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest block">
                Question
              </span>
              <h3 className="text-2xl md:text-4xl font-black text-gsc-text-primary leading-snug">
                &quot;{pub.questionText}&quot;
              </h3>
            </div>

            {Array.isArray(pub.options) && pub.options.length > 0 && (
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 z-10">
                {pub.options.map((opt, idx) => {
                  const isCorrectShown = pub.showAnswer && pub.revealedAnswer && opt === pub.revealedAnswer;
                  const isSelected = pub.selectedOptionIndex === idx;
                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border-2 text-left font-bold text-base flex items-center gap-3 ${
                        isCorrectShown
                          ? 'bg-gsc-success-soft border-emerald-500 text-gsc-success-text'
                          : isSelected
                            ? 'bg-gsc-accent-soft border-gsc-accent text-gsc-text-primary'
                            : 'gsc-card border-gsc-border-subtle text-gsc-text-primary'
                      }`}
                    >
                      <span className="w-7 h-7 rounded-lg bg-gsc-inset border border-gsc-border-subtle flex items-center justify-center font-mono text-xs font-black shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="w-full max-w-lg gsc-inset p-5 z-10 transition-all">
              <span className="text-[10px] font-black text-gsc-gold-text uppercase tracking-widest block mb-2">
                Correct Answer
              </span>
              {pub.showAnswer && pub.revealedAnswer ? (
                <div className="text-xl md:text-2xl font-black text-gsc-success-text animate-fadeIn bg-gsc-success-soft border border-emerald-600/40 py-3.5 px-5 rounded-xl">
                  <SvgEmoji name="bulb" className="mr-1.5 inline" /> {pub.revealedAnswer}
                </div>
              ) : (
                <div className="py-3.5 px-5 rounded-xl bg-gsc-surface border border-gsc-border-subtle text-gsc-text-muted text-sm font-bold flex items-center justify-center gap-2 select-none">
                  <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lock" /> Answer Hidden</span>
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
    currentQuestion,
    showAnswer,
    selectedOptionIndex,
    questionNumber,
    isRoundCompleted,
  } = roundState;

  const hostOptions = Array.isArray(currentQuestion?.options) ? currentQuestion.options : null;

  return (
    <div className="w-full flex flex-col items-center justify-center p-6 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-primary">

      {/* QUESTION COUNTER & POOL BADGE */}
      <div className="mb-6 flex flex-col items-center gap-2">
        <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-3.5 py-1 rounded-full border border-indigo-500/30">
          <SvgEmoji name="question" className="mr-1.5 inline" /> Trivia Quiz • Question {Math.min(questionNumber, maxQuestions)} of {maxQuestions} ({roundsPerPlayer} round/player)
        </span>
        <span className="text-[11px] font-bold text-gsc-text-secondary">
          Unseen Questions in Pool: {workingPool.length} of {initialPool.length}
        </span>
      </div>

      {/* ROUND COMPLETED BANNER OR QUESTION CARD */}
      {isRoundCompleted ? (
        <div className="w-full gsc-panel border-2 border-amber-500 p-8 text-center animate-fadeIn my-4 flex flex-col items-center gap-4">
          <div className="text-4xl flex items-center justify-center"><SvgEmoji name="flag" size={40} /></div>
          <h3 className="text-xl font-black text-gsc-gold-text uppercase tracking-wider">
            TRIVIA MATCH ROUND COMPLETED!
          </h3>
          <p className="text-xs font-bold text-gsc-text-secondary leading-relaxed max-w-md">
            All {maxQuestions} questions for this round have been played ({numPlayers} player(s) × {roundsPerPlayer} rounds/player).
          </p>
          <button
            type="button"
            onClick={handleRestartRoundCycle}
            className="gsc-btn-primary mt-2 px-8 py-3.5 text-xs uppercase tracking-wider"
          >
            <SvgEmoji name="refresh" className="mr-1.5" /> Start Next Round
          </button>
        </div>
      ) : (
        currentQuestion && (
          <div className="w-full gsc-panel border-2 border-gsc-border-strong p-8 mb-6 relative overflow-hidden flex flex-col items-center gap-6">
            {/* QUESTION PROMPT */}
            <div className="space-y-2 z-10">
              <span className="text-[10px] font-black text-gsc-accent-text uppercase tracking-widest block">
                Question
              </span>
              <h3 className="text-xl md:text-2xl font-black text-gsc-text-primary leading-relaxed">
                &quot;{currentQuestion.question}&quot;
              </h3>
            </div>

            {/* OPTIONAL MULTIPLE-CHOICE OPTIONS IF PRESENT IN CUSTOM SETUP */}
            {hostOptions && hostOptions.length > 0 && (
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 z-10">
                {hostOptions.map((opt, idx) => {
                  const isCorrect = opt === currentQuestion.answer;
                  const isSelected = selectedOptionIndex === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={showAnswer}
                      onClick={() => handleSelectOption(idx)}
                      className={`p-3 rounded-xl border-2 text-left text-xs font-bold flex items-center gap-2.5 cursor-pointer transition-all ${
                        showAnswer && isCorrect
                          ? 'bg-gsc-success-soft border-emerald-500 text-gsc-success-text'
                          : isSelected
                            ? 'bg-gsc-accent-soft border-gsc-accent text-gsc-text-primary'
                            : 'gsc-interactive-card text-gsc-text-primary'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-md bg-gsc-inset border border-gsc-border-subtle flex items-center justify-center font-mono text-[11px] font-black shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* ANSWER CONTAINER */}
            <div className="w-full max-w-md gsc-inset p-5 z-10 transition-all">
              <span className="text-[10px] font-black text-gsc-gold-text uppercase tracking-widest block mb-2">
                Correct Answer
              </span>

              {showAnswer ? (
                <div className="text-lg md:text-xl font-black text-gsc-success-text animate-fadeIn bg-gsc-success-soft border border-emerald-600/40 py-3 px-4 rounded-xl">
                  <SvgEmoji name="bulb" className="mr-1.5 inline" /> {currentQuestion.answer}
                </div>
              ) : (
                <div className="py-3 px-4 rounded-xl bg-gsc-surface border border-gsc-border-subtle text-gsc-text-muted text-sm font-bold flex items-center justify-center gap-2 select-none">
                  <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lock" /> Answer Hidden</span>
                </div>
              )}
            </div>

            {/* ACTION BUTTONS: SHOW ANSWER & NEXT QUESTION */}
            <div className="flex flex-wrap justify-center gap-4 z-10 pt-2 w-full">
              {!showAnswer && (
                <button
                  type="button"
                  onClick={handleRevealAnswer}
                  className="gsc-btn-gold flex-1 max-w-xs text-xs uppercase tracking-wider py-3.5 px-6"
                >
                  <SvgEmoji name="eye" className="mr-1.5" /> Show Answer
                </button>
              )}

              <button
                type="button"
                onClick={handleNextQuestion}
                className="gsc-btn-primary flex-1 max-w-xs text-xs uppercase tracking-wider py-3.5 px-6"
              >
                {questionNumber >= maxQuestions ? (
                  <span className="inline-flex items-center gap-1.5">Finish Round <SvgEmoji name="flag" /></span>
                ) : (
                  <span className="inline-flex items-center gap-1.5">Next Question <SvgEmoji name="arrow-right" /></span>
                )}
              </button>
            </div>
          </div>
        )
      )}

    </div>
  );
}
