/**
 * Central registry for Arena "Chance" MiniCores.
 * Each MiniCore is an on-demand live show utility that runs as an overlay
 * without interrupting or resetting the active main activity.
 */
export const CHANCE_MINICORES = [
  {
    id: 'roulette',
    label: 'Roulette',
    description: 'Equal-probability contestant wheel',
    icon: 'slot-machine',
    accentClass: 'text-gsc-gold-text bg-amber-500/10 border-amber-500/30'
  },
  {
    id: 'dice',
    label: 'Dice Roll',
    description: 'Adjustable faces (D4 to D100+)',
    icon: 'dice',
    accentClass: 'text-gsc-accent-text bg-indigo-500/10 border-indigo-500/30'
  },
  {
    id: 'coin',
    label: 'Coin Flip',
    description: 'Heads or Tails instant tie-breaker',
    icon: 'circle-dot',
    accentClass: 'text-gsc-success-text bg-emerald-500/10 border-emerald-500/30'
  },
  {
    id: 'eightball',
    label: 'Magic 8-Ball',
    description: 'Live editable challenge oracle',
    icon: 'target',
    accentClass: 'text-purple-800 dark:text-purple-300 bg-purple-500/15 border-purple-500/35'
  },
  {
    id: 'mysteryboxes',
    label: 'Mystery Boxes',
    description: '3–6 sealed boxes with editable rewards',
    icon: 'inbox',
    accentClass: 'text-gsc-gold-text bg-gsc-gold-soft border-amber-500/40'
  }
];

export default CHANCE_MINICORES;
