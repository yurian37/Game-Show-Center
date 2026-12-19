import React, { useState, useEffect, useMemo } from 'react';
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

export default function TriviaQuizPlay({ profiles = [], setupData = {} }) {
  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 3;
  const numPlayers = Array.isArray(profiles) && profiles.length > 0 ? profiles.length : 1;
  const maxQuestions = numPlayers * roundsPerPlayer;

  const initialPool = useMemo(() => {
    const rawPool = setupData?.question_pool || setupData?.questionPool;
    return Array.isArray(rawPool) && rawPool.length > 0 ? rawPool : DEFAULT_QUESTIONS;
  }, [setupData]);

  const [workingPool, setWorkingPool] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [isRoundCompleted, setIsRoundCompleted] = useState(false);

  // Initialize first question once on mount or when initialPool changes
  useEffect(() => {
    let pool = [...initialPool];
    if (pool.length === 0) pool = [...DEFAULT_QUESTIONS];

    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosen = pool[randomIndex];
    pool.splice(randomIndex, 1);

    setWorkingPool(pool);
    setCurrentQuestion(chosen);
    setShowAnswer(false);
    setQuestionNumber(1);
    setIsRoundCompleted(false);
  }, [initialPool]);

  const handleNextQuestion = () => {
    if (questionNumber >= maxQuestions) {
      setIsRoundCompleted(true);
      soundManager.playDynamicSfx('triviaquiz', 'round_complete', 0.9);
      return;
    }

    let pool = [...workingPool];
    if (pool.length === 0) {
      pool = [...initialPool];
    }
    if (pool.length === 0) {
      pool = [...DEFAULT_QUESTIONS];
    }

    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosen = pool[randomIndex];
    pool.splice(randomIndex, 1);

    setWorkingPool(pool);
    setCurrentQuestion(chosen);
    setShowAnswer(false);
    setQuestionNumber(prev => prev + 1);
    soundManager.playDynamicSfx('triviaquiz', 'question_next', 0.75);
  };

  const handleRestartRoundCycle = () => {
    let pool = [...initialPool];
    if (pool.length === 0) pool = [...DEFAULT_QUESTIONS];

    const randomIndex = Math.floor(Math.random() * pool.length);
    const chosen = pool[randomIndex];
    pool.splice(randomIndex, 1);

    setWorkingPool(pool);
    setCurrentQuestion(chosen);
    setShowAnswer(false);
    setQuestionNumber(1);
    setIsRoundCompleted(false);
  };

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
                "{currentQuestion.question}"
              </h3>
            </div>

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
                  onClick={() => {
                    setShowAnswer(true);
                    soundManager.playDynamicSfx('triviaquiz', 'answer_reveal', 0.85);
                  }}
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
                {questionNumber >= maxQuestions ? <span className="inline-flex items-center gap-1.5">Finish Round <SvgEmoji name="flag" /></span> : <span className="inline-flex items-center gap-1.5">Next Question <SvgEmoji name="arrow-right" /></span>}
              </button>
            </div>
          </div>
        )
      )}

    </div>
  );
}