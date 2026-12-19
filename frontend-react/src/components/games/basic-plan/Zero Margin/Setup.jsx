import React, { useState } from 'react';
import SvgEmoji from '../../../SvgEmoji';

export default function ZeroMarginSetup({ value, onChange }) {
  const [newTime, setNewTime] = useState('');

  const handleRoundsChange = (val) => {
    onChange({
      ...value,
      rounds_per_player: Math.max(1, parseInt(val) || 1)
    });
  };

  const [error, setError] = useState('');

  const handleAddTime = (e) => {
    e.preventDefault();
    const timeVal = parseFloat(newTime);
    if (isNaN(timeVal) || timeVal <= 0) {
      setError("Target time must be a number strictly greater than 0 seconds.");
      return;
    }
    setError('');

    const pool = value?.target_times_pool || [];
    onChange({
      ...value,
      target_times_pool: [...pool, timeVal]
    });
    setNewTime('');
  };

  const handleRemoveTime = (indexToRemove) => {
    const pool = value?.target_times_pool || [];
    onChange({
      ...value,
      target_times_pool: pool.filter((_, idx) => idx !== indexToRemove)
    });
  };

  return (
    <div className="bg-gsc-surface p-6 rounded-2xl border border-gsc-border-subtle animate-fadeIn text-gsc-text-primary">
      <h3 className="text-lg font-black text-gsc-accent-text mb-2">Zero Margin Configuration</h3>
      <p className="text-xs text-gsc-text-secondary mb-6">
        Set how many rounds each player will play and configure target times in seconds (&gt; 0).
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
        <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-3">
          Target Times (Seconds, &gt; 0)
        </label>
        
        <form onSubmit={handleAddTime} className="flex gap-2 mb-4 max-w-sm">
          <input
            type="number"
            step="0.1"
            min="0.1"
            placeholder="Time in sec (e.g. 5.5)..."
            value={newTime}
            onKeyDown={(e) => {
              if (['e', 'E', '+', '-'].includes(e.key)) e.preventDefault();
            }}
            onChange={(e) => setNewTime(e.target.value)}
            className="gsc-input flex-1 font-bold"
          />
          <button
            type="submit"
            className="gsc-btn-primary px-5 text-xs uppercase tracking-wider shrink-0"
          >
            Add
          </button>
        </form>
        {error && <p className="text-gsc-danger-text text-xs mb-3 font-semibold">{error}</p>}

        <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto gsc-inset p-4">
          {value?.target_times_pool?.map((timeVal, idx) => (
            <span
              key={idx}
              className="bg-gsc-surface border border-gsc-border-strong text-gsc-text-primary text-xs px-3 py-1.5 rounded-lg flex items-center gap-2 font-mono font-semibold"
            >
              <SvgEmoji name="stopwatch" className="mr-1 inline" /> {timeVal.toFixed(2)}s
              <button
                type="button"
                onClick={() => handleRemoveTime(idx)}
                aria-label={`Remove ${timeVal.toFixed(2)} seconds`}
                className="w-6 h-6 rounded-md bg-gsc-danger-soft text-gsc-danger-text hover:bg-gsc-danger hover:text-white font-bold transition-colors text-[10px] inline-flex items-center justify-center cursor-pointer"
              >
                <SvgEmoji name="close" size={11} />
              </button>
            </span>
          ))}
          {(!value?.target_times_pool || value.target_times_pool.length === 0) && (
            <p className="text-xs text-gsc-text-muted py-2 w-full text-center">No target times added.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function serialize(value) {
  return {
    game: 'Zero_Margin',
    roundsPerPlayer: value?.rounds_per_player || 3,
    targetTimesPool: value?.target_times_pool || []
  };
}