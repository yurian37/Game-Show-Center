import React, { useState } from 'react';

export default function TriviaQuizSetup({ value, onChange }) {
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');

  const handleRoundsChange = (val) => {
    onChange({
      ...value,
      rounds_per_player: Math.max(1, parseInt(val) || 1)
    });
  };

  const handleAddQuestion = (e) => {
    e.preventDefault();
    const q = newQuestion.trim();
    const a = newAnswer.trim();
    if (!q || !a) return;

    const pool = value?.question_pool || [];
    onChange({
      ...value,
      question_pool: [...pool, { question: q, answer: a }]
    });

    setNewQuestion('');
    setNewAnswer('');
  };

  const handleRemoveQuestion = (indexToRemove) => {
    const pool = value?.question_pool || [];
    onChange({
      ...value,
      question_pool: pool.filter((_, idx) => idx !== indexToRemove)
    });
  };

  const handleEditQuestion = (idx, field, val) => {
    const pool = [...(value?.question_pool || [])];
    pool[idx] = {
      ...pool[idx],
      [field]: val
    };
    onChange({
      ...value,
      question_pool: pool
    });
  };

  return (
    <div className="bg-gsc-surface p-6 rounded-2xl border border-gsc-border-subtle animate-fadeIn text-gsc-text-primary">
      <h3 className="text-lg font-black text-gsc-accent-text mb-2">Trivia Quiz Configuration</h3>
      <p className="text-xs text-gsc-text-secondary mb-6">
        Modify the number of rounds per player and manage questions and answers.
      </p>

      <div className="w-full max-w-xs mb-6">
        <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-2">
          Rounds per Player
        </label>
        <input
          type="number"
          value={value?.rounds_per_player || 3}
          onChange={(e) => handleRoundsChange(e.target.value)}
          className="gsc-input font-bold"
          min="1"
          max="20"
        />
      </div>

      <div className="border-t border-gsc-border-subtle pt-6">
        <h4 className="text-xs font-black text-gsc-accent-text uppercase tracking-wider mb-3">
          Add Question to Game
        </h4>
        
        <form onSubmit={handleAddQuestion} className="gsc-card p-4 space-y-4 mb-6">
          <div>
            <label className="block text-[10px] font-bold text-gsc-text-muted uppercase mb-1">Question Prompt</label>
            <input
              type="text"
              placeholder="e.g. What is the capital of France?"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              className="gsc-input font-semibold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gsc-text-muted uppercase mb-1">Correct Answer</label>
            <input
              type="text"
              placeholder="Paris"
              value={newAnswer}
              onChange={(e) => setNewAnswer(e.target.value)}
              className="gsc-input font-semibold"
            />
          </div>
          <button
            type="submit"
            className="gsc-btn-primary w-full py-2.5 text-xs uppercase tracking-wider"
          >
            Add Question
          </button>
        </form>

        <h4 className="text-xs font-black text-gsc-accent-text uppercase tracking-wider mb-3">
          Question Pool ({value?.question_pool?.length || 0})
        </h4>

        <div className="space-y-4 max-h-80 overflow-y-auto gsc-inset p-3">
          {value?.question_pool?.map((q, idx) => (
            <div
              key={idx}
              className="bg-gsc-surface border border-gsc-border-subtle p-4 rounded-xl flex flex-col gap-2.5"
            >
              <div className="flex gap-2 items-center">
                <span className="text-xs font-black text-gsc-text-muted uppercase w-6 shrink-0">Q:</span>
                <input
                  type="text"
                  value={q.question}
                  onChange={(e) => handleEditQuestion(idx, 'question', e.target.value)}
                  className="gsc-input flex-1 text-xs font-semibold"
                />
              </div>
              <div className="flex gap-2 items-center">
                <span className="text-xs font-black text-gsc-accent-text uppercase w-6 shrink-0">A:</span>
                <input
                  type="text"
                  value={q.answer}
                  onChange={(e) => handleEditQuestion(idx, 'answer', e.target.value)}
                  className="gsc-input flex-1 text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveQuestion(idx)}
                  className="min-h-[44px] px-3 rounded-xl bg-gsc-danger-soft text-gsc-danger-text hover:bg-gsc-danger hover:text-white border border-gsc-danger/40 font-bold transition-colors text-xs shrink-0 uppercase tracking-wide cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {(!value?.question_pool || value.question_pool.length === 0) && (
            <p className="text-xs text-gsc-text-muted py-4 text-center">No questions added yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function serialize(value) {
  return {
    game: 'Trivia_Quiz',
    roundsPerPlayer: value?.rounds_per_player || 3,
    questionPool: value?.question_pool || []
  };
}
