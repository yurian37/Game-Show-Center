import React, { useState } from 'react';
import SvgEmoji from '../../../SvgEmoji';

export default function HangmanSetup({ value, onChange }) {
  const [newWord, setNewWord] = useState('');

  const handleNumericChange = (field, val) => {
    onChange({
      ...value,
      [field]: Math.max(1, parseInt(val) || 1)
    });
  };

  const [wordError, setWordError] = useState('');

  const handleAddWord = (e) => {
    e.preventDefault();
    const word = newWord.trim().toUpperCase();
    if (!word) return;
    
    const wordPool = value?.word_pool || [];
    if (wordPool.some(w => (typeof w === 'string' ? w.trim().toUpperCase() : '') === word)) {
      setWordError("This word already exists in the list (duplicates not allowed).");
      return;
    }
    setWordError('');

    onChange({
      ...value,
      word_pool: [...wordPool, word]
    });
    setNewWord('');
  };

  const handleRemoveWord = (wordToRemove) => {
    const wordPool = value?.word_pool || [];
    onChange({
      ...value,
      word_pool: wordPool.filter(w => w !== wordToRemove)
    });
  };

  return (
    <div className="bg-gsc-surface p-6 rounded-2xl border border-gsc-border-subtle animate-fadeIn text-gsc-text-primary">
      <h3 className="text-lg font-black text-gsc-accent-text mb-2">Hangman Configuration</h3>
      <p className="text-xs text-gsc-text-secondary mb-6">
        Configure lives, number of rounds, and manage the hangman word list.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-2">
            Lives per Round (Attempts)
          </label>
          <input
            type="number"
            value={value?.lives_per_round || 6}
            onChange={(e) => handleNumericChange('lives_per_round', e.target.value)}
            className="gsc-input font-bold"
            min="1"
            max="12"
          />
        </div>

        <div>
          <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-2">
            Rounds per Player
          </label>
          <input
            type="number"
            value={value?.rounds_per_player || 3}
            onChange={(e) => handleNumericChange('rounds_per_player', e.target.value)}
            className="gsc-input font-bold"
            min="1"
            max="10"
          />
        </div>
      </div>

      <div className="border-t border-gsc-border-subtle pt-6">
        <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-3">
          Word List ({value?.word_pool?.length || 0})
        </label>
        
        <form onSubmit={handleAddWord} className="flex gap-2 mb-4">
          <input
            type="text"
            placeholder="NEW WORD..."
            value={newWord}
            onChange={(e) => setNewWord(e.target.value)}
            className="gsc-input flex-1 font-bold uppercase"
          />
          <button
            type="submit"
            className="gsc-btn-primary px-5 text-xs uppercase tracking-wider shrink-0"
          >
            Add
          </button>
        </form>
        {wordError && <p className="text-gsc-danger-text text-xs mb-3 font-semibold">{wordError}</p>}

        <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto gsc-inset p-4">
          {value?.word_pool?.map((word, idx) => (
            <span
              key={idx}
              className="bg-gsc-surface border border-gsc-border-strong text-gsc-text-primary text-xs px-3 py-1.5 rounded-lg flex items-center gap-2 font-mono font-semibold"
            >
              {word}
              <button
                type="button"
                onClick={() => handleRemoveWord(word)}
                aria-label={`Remove word ${word}`}
                className="w-6 h-6 rounded-md bg-gsc-danger-soft text-gsc-danger-text hover:bg-gsc-danger hover:text-white font-bold transition-colors text-[10px] inline-flex items-center justify-center cursor-pointer"
              >
                <SvgEmoji name="close" size={11} />
              </button>
            </span>
          ))}
          {(!value?.word_pool || value.word_pool.length === 0) && (
            <p className="text-xs text-gsc-text-muted py-2 w-full text-center">No words loaded. Validation requires at least one word per round.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function serialize(value) {
  return {
    game: 'Hangman',
    livesPerRound: value?.lives_per_round || 6,
    roundsPerPlayer: value?.rounds_per_player || 3,
    wordPool: value?.word_pool || []
  };
}