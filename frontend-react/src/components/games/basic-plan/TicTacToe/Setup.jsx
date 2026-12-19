import React from 'react';
import SvgEmoji from '../../../SvgEmoji';

export default function TicTacToeSetup({ value, onChange }) {
  const currentTeam = value?.starting_team || 'random';

  const selectTeam = (team) => {
    onChange({
      ...value,
      starting_team: team
    });
  };

  const options = [
    { key: 'red', label: 'Red Team', icon: 'circle-dot', activeStyle: 'bg-rose-600 border-rose-500 text-white shadow-md', idleStyle: 'gsc-interactive-card text-rose-800 dark:text-rose-300 hover:border-rose-500' },
    { key: 'blue', label: 'Blue Team', icon: 'circle-dot', activeStyle: 'bg-sky-600 border-sky-500 text-white shadow-md', idleStyle: 'gsc-interactive-card text-sky-800 dark:text-sky-300 hover:border-sky-500' },
    { key: 'random', label: 'Random', icon: 'dice', activeStyle: 'bg-gsc-gold border-amber-600 text-[#1c170e] shadow-md', idleStyle: 'gsc-interactive-card text-gsc-gold-text hover:border-gsc-gold' }
  ];

  return (
    <div className="bg-gsc-surface p-6 rounded-2xl border border-gsc-border-subtle animate-fadeIn text-gsc-text-primary">
      <h3 className="text-lg font-black text-gsc-accent-text mb-2">TicTacToe Configuration</h3>
      <p className="text-xs text-gsc-text-secondary mb-6">
        Select which team will start the TicTacToe match.
      </p>

      <label className="block text-[11px] font-black text-gsc-accent-text uppercase tracking-wider mb-3">
        Starting Team
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl">
        {options.map((opt) => {
          const isActive = currentTeam === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => selectTeam(opt.key)}
              className={`min-h-[52px] p-4 rounded-xl border-2 font-bold text-sm text-center transition-all cursor-pointer active:scale-[0.98] ${
                isActive ? opt.activeStyle : opt.idleStyle
              }`}
            >
              {opt.icon ? <span className="flex items-center justify-center gap-1.5"><SvgEmoji name={opt.icon} /> {opt.label}</span> : opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function serialize(value) {
  return {
    game: 'TicTacToe',
    startingTeam: value?.starting_team || 'random'
  };
}