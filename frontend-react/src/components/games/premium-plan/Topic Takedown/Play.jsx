import React, { useState, useMemo, useEffect, useRef } from 'react';
import Modal from '../../../Modal';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const FALLBACK_CATEGORIES = [
  {
    category_name: "Science & Nature",
    questions: [
      { question: "What is the most abundant chemical element in the universe?", answer: "Hydrogen" },
      { question: "Which planet in our solar system has the most moons?", answer: "Saturn" },
      { question: "What is the process by which plants convert sunlight into chemical energy?", answer: "Photosynthesis" }
    ]
  },
  {
    category_name: "World History",
    questions: [
      { question: "In what year did humans first land on the Moon?", answer: "1969" },
      { question: "Who was the first President of the United States?", answer: "George Washington" },
      { question: "Which ancient civilization built the historic sanctuary of Machu Picchu?", answer: "The Incas" }
    ]
  },
  {
    category_name: "Pop Culture & Cinema",
    questions: [
      { question: "What is the name of the AI assistant built into Iron Man's armor?", answer: "J.A.R.V.I.S." },
      { question: "Which film won the Academy Award for Best Picture in 1997 detailing a historic shipwreck?", answer: "Titanic" },
      { question: "In which fictional African nation is the story of Black Panther set?", answer: "Wakanda" }
    ]
  }
];

export default function TopicTakedownPlay({
  profiles: _profiles = [],
  setupData = {},
  viewRole = 'host',
  isAudienceConnected = false,
  syncedPublicState = null,
  onSyncState,
}) {
  const isAudience = viewRole === 'audience';

  // Parse categories and rectangular dimensions
  const categories = useMemo(() => {
    const rawCats = setupData?.categories || setupData?.categoryList;
    if (Array.isArray(rawCats) && rawCats.length > 0) {
      return rawCats.map((cat, idx) => ({
        categoryName: cat.categoryName || cat.category_name || `Category #${idx + 1}`,
        questions: Array.isArray(cat.questions) ? cat.questions : []
      }));
    }
    return FALLBACK_CATEGORIES.map(c => ({
      categoryName: c.category_name,
      questions: c.questions
    }));
  }, [setupData]);

  const numCategories = categories.length;
  const questionsPerCategory = useMemo(() => {
    if (setupData?.questionsPerCategory || setupData?.questions_per_category) {
      return parseInt(setupData.questionsPerCategory || setupData.questions_per_category, 10) || 3;
    }
    if (categories.length > 0 && categories[0].questions) {
      return categories[0].questions.length;
    }
    return 3;
  }, [categories, setupData]);

  const totalQuestions = numCategories * questionsPerCategory;

  // Track revealed questions: set of "cIdx_qIdx"
  const [revealedSet, setRevealedSet] = useState(() => new Set());
  // Active modal question or null
  const [activeQuestion, setActiveQuestion] = useState(null);
  // Is answer revealed in current active question view
  const [showAnswerInView, setShowAnswerInView] = useState(false);
  // Local override so the presenter can hide/show the private answer guide inside the modal
  // Defaults to visible when Screen 2 is connected, hidden in 1-screen mode to avoid spoilers
  const [hostPreviewOverride, setHostPreviewOverride] = useState(null);
  const isHostPreviewVisible =
    hostPreviewOverride !== null ? hostPreviewOverride : isAudienceConnected;

  const onSyncStateRef = useRef(onSyncState);
  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  // Emit strictly sanitized publicState (ONLY category names + active question without unrevealed answer)
  // and hostSecret (active question's answer exclusively on Host)
  useEffect(() => {
    if (isAudience) return;

    const publicState = {
      game: 'topic-takedown',
      categories: categories.map((c) => ({ categoryName: c.categoryName })),
      numCategories,
      questionsPerCategory,
      totalQuestions,
      revealedKeys: Array.from(revealedSet),
      activeQuestion: activeQuestion
        ? {
            catIdx: activeQuestion.catIdx,
            qIdx: activeQuestion.qIdx,
            categoryName: activeQuestion.categoryName,
            question: activeQuestion.question,
            imageUrl: activeQuestion.imageUrl || null,
            audioUrl: activeQuestion.audioUrl || null,
            showAnswer: showAnswerInView,
            revealedAnswer: showAnswerInView ? activeQuestion.answer : null,
          }
        : null,
    };

    const hostSecret = activeQuestion
      ? {
          title: `${activeQuestion.categoryName} · Question #${activeQuestion.qIdx + 1}`,
          answer: activeQuestion.answer,
          hint: null,
          details: showAnswerInView
            ? 'Answer revealed on the Audience Screen.'
            : 'Hidden on the Audience Screen until you click "Reveal Answer".',
        }
      : null;

    onSyncStateRef.current?.({ publicState, hostSecret });
  }, [
    isAudience,
    categories,
    numCategories,
    questionsPerCategory,
    totalQuestions,
    revealedSet,
    activeQuestion,
    showAnswerInView,
  ]);

  const isQuestionRevealed = (catIdx, qIdx) => {
    return revealedSet.has(`${catIdx}_${qIdx}`);
  };

  const handleOpenQuestion = (catIdx, qIdx) => {
    if (isAudience) return;
    if (isQuestionRevealed(catIdx, qIdx)) {
      soundManager.playDynamicSfx('topictakedown', 'card_unavailable', 0.8);
      return;
    }

    const cat = categories[catIdx];
    const qData = cat?.questions?.[qIdx] || {
      question: `Question ${qIdx + 1}`,
      answer: "Answer not configured"
    };

    soundManager.playDynamicSfx('topictakedown', 'pick_card', 0.8);
    setActiveQuestion({
      catIdx,
      qIdx,
      categoryName: cat?.categoryName || `Category #${catIdx + 1}`,
      question: qData.question || 'No question prompt provided',
      answer: qData.answer || 'No answer provided',
      imageUrl: qData.imageUrl || qData.image_url || null,
      audioUrl: qData.audioUrl || qData.audio_url || null
    });
    setShowAnswerInView(false);
    setHostPreviewOverride(null);
  };

  const handleRevealAnswer = () => {
    if (isAudience || !activeQuestion) return;
    setShowAnswerInView(true);

    setRevealedSet(prev => {
      const next = new Set(prev);
      next.add(`${activeQuestion.catIdx}_${activeQuestion.qIdx}`);
      return next;
    });
  };

  const handleCloseQuestion = () => {
    if (isAudience) return;
    setActiveQuestion(null);
    setShowAnswerInView(false);
    if (revealedSet.size >= totalQuestions && totalQuestions > 0) {
      soundManager.playDynamicSfx('topictakedown', 'board_complete', 0.9);
    } else {
      soundManager.playDynamicSfx('topictakedown', 'return_card', 0.75);
    }
  };

  const handleRestartRound = () => {
    if (isAudience) return;
    setRevealedSet(new Set());
    setActiveQuestion(null);
    setShowAnswerInView(false);
    setHostPreviewOverride(null);
  };

  // =========================================================================
  // AUDIENCE VIEW (STRICTLY READ-ONLY FROM syncedPublicState — ZERO SPOILERS)
  // =========================================================================
  if (isAudience) {
    const pub = syncedPublicState?.game === 'topic-takedown' ? syncedPublicState : null;

    if (!pub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="target" size={36} className="mb-3 text-gsc-gold-text" />
          <p className="text-sm font-bold">Preparing Topic Takedown…</p>
        </div>
      );
    }

    const pubCategories = Array.isArray(pub.categories) ? pub.categories : [];
    const pubRevealed = new Set(Array.isArray(pub.revealedKeys) ? pub.revealedKeys : []);
    const pubBoardCleared = pubRevealed.size >= pub.totalQuestions && pub.totalQuestions > 0;
    const pubActive = pub.activeQuestion;

    return (
      <div className="w-full flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-fadeIn max-w-5xl mx-auto text-gsc-text-primary">
        {/* Top Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 w-full border-b border-gsc-border-subtle pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-xl shadow-md">
              <SvgEmoji name="target" size={32} />
            </div>
            <div className="text-left">
              <h2 className="text-lg font-black text-gsc-text-primary tracking-wide">Topic Takedown</h2>
              <p className="text-[11px] font-bold text-gsc-text-secondary">
                {pub.numCategories} Categories × {pub.questionsPerCategory} Questions
              </p>
            </div>
          </div>

          <div className="px-4 py-1.5 rounded-xl bg-gsc-elevated border border-gsc-border-subtle text-xs font-mono font-bold text-gsc-text-secondary">
            Revealed Questions: <strong className="text-gsc-gold-text">{pubRevealed.size}</strong> / {pub.totalQuestions}
          </div>
        </div>

        {pubBoardCleared && (
          <div className="w-full bg-gsc-gold-soft border-2 border-amber-500 p-6 rounded-3xl text-center shadow-xl animate-fadeIn mb-8 flex flex-col items-center gap-3">
            <div className="text-4xl flex items-center justify-center"><SvgEmoji name="trophy" size={40} /></div>
            <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
              BOARD COMPLETED!
            </h3>
            <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
              All {pub.totalQuestions} questions on the board have been revealed this round.
            </p>
          </div>
        )}

        {/* BOARD GRID */}
        <div
          className="w-full grid gap-4 sm:gap-6"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, pubCategories.length)}, minmax(0, 1fr))`
          }}
        >
          {pubCategories.map((cat, catIdx) => (
            <div key={catIdx} className="flex flex-col gap-3 gsc-inset p-3 sm:p-4">
              <div className="bg-gsc-accent-soft border-2 border-indigo-500/35 rounded-xl p-3 sm:p-4 min-h-[72px] flex items-center justify-center text-center shadow-sm">
                <h4 className="text-xs sm:text-sm font-black text-gsc-accent-text uppercase tracking-wide break-words">
                  {cat.categoryName}
                </h4>
              </div>

              <div className="flex flex-col gap-2.5">
                {Array.from({ length: pub.questionsPerCategory }).map((_, qIdx) => {
                  const isRevealed = pubRevealed.has(`${catIdx}_${qIdx}`);
                  const questionNumber = qIdx + 1;

                  return (
                    <div
                      key={qIdx}
                      className={`relative w-full h-20 sm:h-24 rounded-xl font-black text-sm sm:text-base flex flex-col items-center justify-center gap-1 select-none ${
                        isRevealed
                          ? 'bg-gsc-surface/60 border border-gsc-border-subtle text-gsc-text-muted opacity-70'
                          : 'gsc-card border-2 border-gsc-border-strong'
                      }`}
                    >
                      {isRevealed ? (
                        <>
                          <span className="text-[10px] font-extrabold uppercase text-gsc-text-muted tracking-wider">
                            <span className="inline-flex items-center gap-1"><SvgEmoji name="check" /> Revealed</span>
                          </span>
                          <span className="text-lg sm:text-xl font-black text-gsc-text-muted line-through">
                            {questionNumber}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[10px] font-extrabold uppercase text-gsc-text-secondary tracking-wider">
                            Question
                          </span>
                          <span className="text-xl sm:text-2xl font-black text-gsc-gold-text">
                            {questionNumber}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* ACTIVE QUESTION MODAL (PUBLIC PROJECTOR — NO HOST CONTROLS) */}
        <Modal
          isOpen={Boolean(pubActive)}
          canClose={false}
          closeOnBackdrop={false}
          closeOnEscape={false}
          ariaLabelledBy="topic-takedown-audience-question-title"
          panelClassName="w-full max-w-2xl gsc-panel border-2 border-amber-500 p-8 sm:p-10 flex flex-col items-center gap-6 relative overflow-hidden max-h-[90vh] overflow-y-auto"
        >
          {pubActive && (
            <>
              <div className="flex flex-col items-center gap-1.5 z-10 text-center">
                <span className="text-xs font-black uppercase text-gsc-gold-text tracking-widest bg-gsc-gold-soft border border-amber-600/35 px-4 py-1.5 rounded-full">
                  {pubActive.categoryName} • Question #{pubActive.qIdx + 1}
                </span>
              </div>

              {pubActive.imageUrl && (
                <div className="w-full max-h-64 overflow-hidden rounded-2xl border border-gsc-border-strong bg-gsc-inset flex items-center justify-center z-10">
                  <img
                    src={pubActive.imageUrl}
                    alt="Question Clue"
                    className="max-h-64 w-auto object-contain rounded-xl"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
              )}

              <div className="space-y-3 z-10 text-center px-2">
                <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest block">
                  Question
                </span>
                <h3
                  id="topic-takedown-audience-question-title"
                  className="text-2xl sm:text-4xl font-black text-gsc-text-primary leading-snug"
                >
                  &quot;{pubActive.question}&quot;
                </h3>
              </div>

              <div className="w-full max-w-lg gsc-inset p-5 z-10 transition-all">
                <span className="text-[10px] font-black text-gsc-gold-text uppercase tracking-widest block mb-2 text-center">
                  Answer
                </span>

                {pubActive.showAnswer && pubActive.revealedAnswer ? (
                  <div className="text-xl sm:text-2xl font-black text-gsc-success-text animate-fadeIn bg-gsc-success-soft border border-emerald-600/40 py-3.5 px-5 rounded-xl text-center">
                    <SvgEmoji name="bulb" className="mr-1.5 inline" /> {pubActive.revealedAnswer}
                  </div>
                ) : (
                  <div className="py-3.5 px-5 rounded-xl bg-gsc-surface border border-gsc-border-subtle text-gsc-text-muted text-sm font-bold flex items-center justify-center gap-2 select-none">
                    <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lock" /> Hidden Answer</span>
                  </div>
                )}
              </div>
            </>
          )}
        </Modal>
      </div>
    );
  }

  // =========================================================================
  // HOST VIEW (FULL INTERACTIVE BOARD & QUESTION MODAL)
  // =========================================================================
  const isAllBoardCleared = revealedSet.size >= totalQuestions && totalQuestions > 0;

  return (
    <div className="w-full flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-fadeIn max-w-5xl mx-auto text-gsc-text-primary">
      {/* Top Header & Status */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 w-full border-b border-gsc-border-subtle pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-xl shadow-md">
            <SvgEmoji name="target" size={32} />
          </div>
          <div className="text-left">
            <h2 className="text-lg font-black text-gsc-text-primary tracking-wide">Topic Takedown</h2>
            <p className="text-[11px] font-bold text-gsc-text-secondary">
              {numCategories} Categories × {questionsPerCategory} Questions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-1.5 rounded-xl bg-gsc-elevated border border-gsc-border-subtle text-xs font-mono font-bold text-gsc-text-secondary">
            Revealed Questions: <strong className="text-gsc-gold-text">{revealedSet.size}</strong> / {totalQuestions}
          </div>

          <button
            type="button"
            onClick={handleRestartRound}
            title="Reset Board for a new round"
            className="gsc-btn-secondary px-3.5 py-2 text-xs"
          >
            <SvgEmoji name="refresh" className="mr-1.5" /> Reset Round
          </button>
        </div>
      </div>

      {/* Round Finished Banner */}
      {isAllBoardCleared && (
        <div className="w-full bg-gsc-gold-soft border-2 border-amber-500 p-6 rounded-3xl text-center shadow-xl animate-fadeIn mb-8 flex flex-col items-center gap-3">
          <div className="text-4xl animate-bounce flex items-center justify-center"><SvgEmoji name="trophy" size={40} /></div>
          <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
            BOARD COMPLETED!
          </h3>
          <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
            All {totalQuestions} questions on the board have been revealed this round.
          </p>
          <button
            type="button"
            onClick={handleRestartRound}
            className="gsc-btn-gold mt-2 px-8 py-3 text-xs uppercase tracking-wider"
          >
            <SvgEmoji name="refresh" className="mr-1.5" /> Play New Round
          </button>
        </div>
      )}

      {/* BOARD: Columns (Categories) x Rows (Questions) */}
      <div
        className="w-full grid gap-4 sm:gap-6"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, numCategories)}, minmax(0, 1fr))`
        }}
      >
        {categories.map((cat, catIdx) => (
          <div
            key={catIdx}
            className="flex flex-col gap-3 gsc-inset p-3 sm:p-4"
          >
            {/* Category Header Card (Static display) */}
            <div className="bg-gsc-accent-soft border-2 border-indigo-500/35 rounded-xl p-3 sm:p-4 min-h-[72px] flex items-center justify-center text-center shadow-sm">
              <h4 className="text-xs sm:text-sm font-black text-gsc-accent-text uppercase tracking-wide break-words">
                {cat.categoryName}
              </h4>
            </div>

            {/* Questions for this category */}
            <div className="flex flex-col gap-2.5">
              {Array.from({ length: questionsPerCategory }).map((_, qIdx) => {
                const isRevealed = isQuestionRevealed(catIdx, qIdx);
                const questionNumber = qIdx + 1;

                return (
                  <button
                    key={qIdx}
                    type="button"
                    aria-disabled={isRevealed}
                    onClick={() => handleOpenQuestion(catIdx, qIdx)}
                    className={`relative w-full h-20 sm:h-24 rounded-xl font-black text-sm sm:text-base transition-all duration-200 flex flex-col items-center justify-center gap-1 select-none ${
                      isRevealed
                        ? 'bg-gsc-surface/60 border border-gsc-border-subtle text-gsc-text-muted cursor-not-allowed opacity-70'
                        : 'gsc-interactive-card border-2 hover:border-amber-500 active:scale-95'
                    }`}
                  >
                    {isRevealed ? (
                      <>
                        <span className="text-[10px] font-extrabold uppercase text-gsc-text-muted tracking-wider">
                          <span className="inline-flex items-center gap-1"><SvgEmoji name="check" /> Revealed</span>
                        </span>
                        <span className="text-lg sm:text-xl font-black text-gsc-text-muted line-through">
                          {questionNumber}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[10px] font-extrabold uppercase text-gsc-text-secondary tracking-wider">
                          Question
                        </span>
                        <span className="text-lg sm:text-xl font-black text-gsc-gold-text">
                          {questionNumber}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* QUESTION MODAL */}
      <Modal
        isOpen={Boolean(activeQuestion)}
        onClose={handleCloseQuestion}
        ariaLabelledBy="topic-takedown-question-title"
        panelClassName="w-full max-w-xl gsc-panel border-2 border-amber-500 p-6 sm:p-8 flex flex-col items-center gap-6 relative overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        {activeQuestion && (
          <>
            {/* Category & Question Number Badge */}
            <div className="flex flex-col items-center gap-1.5 z-10 text-center">
              <span className="text-[10px] font-black uppercase text-gsc-gold-text tracking-widest bg-gsc-gold-soft border border-amber-600/35 px-3 py-1 rounded-full">
                {activeQuestion.categoryName} • Question #{activeQuestion.qIdx + 1}
              </span>
            </div>

            {/* Attached Image (if present) */}
            {activeQuestion.imageUrl && (
              <div className="w-full max-h-56 overflow-hidden rounded-2xl border border-gsc-border-strong bg-gsc-inset flex items-center justify-center z-10">
                <img
                  src={activeQuestion.imageUrl}
                  alt="Question Clue"
                  className="max-h-56 w-auto object-contain rounded-xl"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              </div>
            )}

            {/* Attached Audio (if present) */}
            {activeQuestion.audioUrl && (
              <div className="w-full gsc-inset p-3 z-10">
                <audio controls className="w-full">
                  <source src={activeQuestion.audioUrl} type="audio/mpeg" />
                  Your browser does not support the audio player.
                </audio>
              </div>
            )}

            {/* Question Text */}
            <div className="space-y-2 z-10 text-center px-2">
              <span className="text-[10px] font-black text-gsc-accent-text uppercase tracking-widest block">
                Prompt
              </span>
              <h3 id="topic-takedown-question-title" className="text-lg sm:text-2xl font-black text-gsc-text-primary leading-relaxed">
                &quot;{activeQuestion.question}&quot;
              </h3>
            </div>

            {/* Hidden / Revealed Answer Section (Host Modal: shows private presenter guide before reveal) */}
            <div className="w-full max-w-md gsc-inset p-4 sm:p-5 z-10 transition-all">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <span className="text-[10px] font-black text-gsc-gold-text uppercase tracking-widest">
                  {showAnswerInView ? 'Answer (Revealed to Audience)' : 'Host Answer Guide'}
                </span>
                {!showAnswerInView && (
                  <button
                    type="button"
                    onClick={() => setHostPreviewOverride(!isHostPreviewVisible)}
                    className="text-[11px] font-bold text-gsc-text-secondary hover:text-gsc-text-primary inline-flex items-center gap-1 cursor-pointer"
                  >
                    <SvgEmoji name={isHostPreviewVisible ? 'eye-off' : 'eye'} size={12} />
                    <span>{isHostPreviewVisible ? 'Hide' : 'Show'}</span>
                  </button>
                )}
              </div>

              {showAnswerInView ? (
                <div className="text-base sm:text-lg font-black text-gsc-success-text animate-fadeIn bg-gsc-success-soft border border-emerald-600/40 py-3 px-4 rounded-xl text-center">
                  <SvgEmoji name="bulb" className="mr-1.5 inline" /> {activeQuestion.answer}
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-gsc-gold-soft border border-amber-500/35 text-gsc-gold-text inline-flex items-center justify-center gap-1 self-center">
                    <SvgEmoji name="lock" size={11} /> Host only — hidden from audience
                  </span>
                  {!isHostPreviewVisible ? (
                    <div className="py-3 px-4 rounded-xl bg-gsc-surface border border-gsc-border-subtle text-gsc-text-muted text-xs sm:text-sm font-bold flex items-center justify-center gap-2 select-none">
                      <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lock" /> Hidden Answer</span>
                    </div>
                  ) : (
                    <div className="text-base sm:text-lg font-black text-gsc-gold-text animate-fadeIn bg-gsc-gold-soft border border-amber-500/45 py-3 px-4 rounded-xl text-center">
                      <SvgEmoji name="key" className="mr-1.5 inline" /> {activeQuestion.answer}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons: Reveal Answer and Return */}
            <div className="flex flex-wrap justify-center gap-3 sm:gap-4 z-10 pt-2 w-full">
              {!showAnswerInView ? (
                <button
                  type="button"
                  onClick={handleRevealAnswer}
                  className="gsc-btn-gold flex-1 min-w-[140px] max-w-xs text-xs uppercase tracking-wider py-3.5 px-6"
                >
                  <SvgEmoji name="eye" className="mr-1.5" /> Reveal Answer
                </button>
              ) : (
                <div className="text-[11px] font-bold text-gsc-success-text py-2">
                  <span className="inline-flex items-center gap-1"><SvgEmoji name="check" /> Answer revealed (this question is now completed)</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleCloseQuestion}
                className="gsc-btn-secondary flex-1 min-h-[44px] min-w-[140px] max-w-xs text-xs uppercase tracking-wider py-3.5 px-6"
              >
                ↩ Return
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
