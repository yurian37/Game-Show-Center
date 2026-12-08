export const DEFAULT_SCORE_PRESETS = [
  { id: 1, value: '-10' },
  { id: 2, value: '10' },
  { id: 3, value: '20' },
  { id: 4, value: '40' }
];

/**
 * Parses a score preset entry (object { id, value }, string "+50"/"-10", or number) into an integer.
 * Returns null if the value cannot be parsed as a finite integer yet (e.g. while user is typing "-").
 */
export function parseScorePresetNumber(entry) {
  const raw = entry && typeof entry === 'object' ? entry.value : entry;
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).trim().replace(/^\+/, '');
  if (!cleaned || cleaned === '-') return null;
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Sorts score presets strictly from lowest to highest numeric value (ascending),
 * e.g. -50, -10, +10, +20, +40. Unparsed/in-progress inputs stay at the end.
 */
export function sortScorePresetsAscending(presets) {
  if (!Array.isArray(presets)) return [...DEFAULT_SCORE_PRESETS];
  return [...presets].sort((a, b) => {
    const numA = parseScorePresetNumber(a);
    const numB = parseScorePresetNumber(b);
    if (numA === null && numB === null) return 0;
    if (numA === null) return 1;
    if (numB === null) return -1;
    return numA - numB;
  });
}

/**
 * Normalizes any array of score preset objects/strings/numbers into clean { id, value } objects
 * sorted ascending (lowest to highest). Falls back to DEFAULT_SCORE_PRESETS if none are valid.
 */
export function normalizeAndSortScorePresets(presets) {
  if (!Array.isArray(presets) || presets.length === 0) {
    return sortScorePresetsAscending(DEFAULT_SCORE_PRESETS);
  }
  const normalized = [];
  presets.forEach((item, idx) => {
    const num = parseScorePresetNumber(item);
    if (num !== null) {
      const id = item && typeof item === 'object' && item.id != null ? item.id : idx + 1;
      normalized.push({ id, value: String(num) });
    }
  });
  if (normalized.length === 0) {
    return sortScorePresetsAscending(DEFAULT_SCORE_PRESETS);
  }
  return sortScorePresetsAscending(normalized);
}
