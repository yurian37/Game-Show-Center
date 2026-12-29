import { normalizeAndSortScorePresets } from './scorePresets.js';

export const MATCH_CONFIG_SCHEMA = 'gsc-online-match-config';
export const MATCH_CONFIG_VERSION = '1.0';

function deepClone(obj) {
  if (obj === null || obj === undefined) return obj;
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch {
    return obj;
  }
}

/**
 * Builds a clean, portable JSON configuration snapshot from a completed match (`matchData`).
 * Captures:
 * - gameMode ('1vs1' | 'team' | 'ffa')
 * - scorePresets (normalized ascending)
 * - selectedGames (ordered game names)
 * - gamesSetup (full per-game configuration map as played)
 * - participants (participant names so the host can reuse or edit them)
 */
export function buildExportableMatchConfig(matchData = {}) {
  const gameMode = matchData?.gameMode || '1vs1';
  const rawScorePresets =
    Array.isArray(matchData?.scorePresets) && matchData.scorePresets.length > 0
      ? matchData.scorePresets
      : matchData?.initialPlayers?.scorePresets;
  const scorePresets = normalizeAndSortScorePresets(rawScorePresets);

  const selectedGamesArr = Array.isArray(matchData?.selectedGames) ? matchData.selectedGames : [];
  const selectedGameNames = [];
  const gamesSetup = {};

  selectedGamesArr.forEach((g) => {
    const name = typeof g === 'string' ? g : g?.name;
    if (!name) return;
    selectedGameNames.push(name);

    const setupSource =
      matchData?.gamesSetup?.[name] ||
      (typeof g === 'object' ? (g.setupData || g.setup || g.serializedSetup) : null);

    if (setupSource && typeof setupSource === 'object') {
      gamesSetup[name] = deepClone(setupSource);
    }
  });

  // Also preserve any additional entries in matchData.gamesSetup
  if (matchData?.gamesSetup && typeof matchData.gamesSetup === 'object') {
    Object.entries(matchData.gamesSetup).forEach(([name, setupObj]) => {
      if (!gamesSetup[name] && setupObj && typeof setupObj === 'object') {
        gamesSetup[name] = deepClone(setupObj);
      }
    });
  }

  const profiles = Array.isArray(matchData?.profiles) ? matchData.profiles : [];
  const participants = profiles
    .map((p) => ({ name: (p?.name || '').trim() }))
    .filter((p) => p.name.length > 0);

  return {
    schema: MATCH_CONFIG_SCHEMA,
    version: MATCH_CONFIG_VERSION,
    exportedAt: new Date().toISOString(),
    gameMode,
    scorePresets,
    selectedGames: selectedGameNames,
    gamesSetup,
    participants,
  };
}

/**
 * Triggers a browser download of the match configuration JSON file.
 */
export function downloadMatchConfigJson(matchData) {
  const payload = buildExportableMatchConfig(matchData);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const stamp = new Date().toISOString().slice(0, 10);
  const modeSlug = String(payload.gameMode || 'match').replace(/[^a-z0-9_-]/gi, '').toLowerCase();
  const fileName = `gsc-match-config-${modeSlug}-${stamp}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { fileName, payload };
}

function normalizeMode(rawMode) {
  if (!rawMode || typeof rawMode !== 'string') return '';
  const clean = rawMode.trim().toLowerCase().replace(/\s+/g, '');
  if (clean === '1vs1' || clean === '1v1') return '1vs1';
  if (clean === 'team' || clean === 'teams') return 'team';
  if (clean === 'ffa' || clean === 'freeforall' || clean === 'free-for-all') return 'ffa';
  return '';
}

function isGameAvailableForMode(game, mode) {
  if (!mode) return true;
  if (Array.isArray(game?.available)) {
    if (game.available.length === 0) return false;
    const normalizedAvailable = game.available.map((m) =>
      String(m).toLowerCase().replace(/ /g, '').replace(/teams?/, 'team')
    );
    const normalizedCurrent = mode.toLowerCase().replace(/ /g, '').replace(/teams?/, 'team');
    return normalizedAvailable.includes(normalizedCurrent);
  }
  return true;
}

/**
 * Parses and validates an imported match configuration JSON file for Settings.jsx.
 */
export function parseImportedMatchConfig(rawText, allGames = [], options = {}) {
  const { isAdmin = false, maxPremiumAllowed = 1 } = options;

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { success: false, error: 'Invalid JSON file. Please select a valid Game Show Center config file.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { success: false, error: 'Invalid configuration file format.' };
  }

  const gameMode = normalizeMode(parsed.gameMode);
  const scorePresets = normalizeAndSortScorePresets(parsed.scorePresets);

  // Build game lookup by case-insensitive name
  const gameByName = new Map();
  allGames.forEach((g) => {
    if (g?.name) gameByName.set(g.name.toLowerCase(), g);
  });

  const rawSelected = Array.isArray(parsed.selectedGames) ? parsed.selectedGames : [];
  const rawSetups = parsed.gamesSetup && typeof parsed.gamesSetup === 'object' ? parsed.gamesSetup : {};

  const resolvedGames = [];
  const resolvedSetups = {};
  const warnings = [];
  let premiumCount = 0;

  // 1. Always load ALL saved game setups from the file (even for games that won't be
  // auto-selected due to rank/Premium limits or mode), so the user can swap to any
  // activity later and still keep its imported configuration instead of defaults.
  Object.entries(rawSetups).forEach(([rawName, setupObj]) => {
    if (!setupObj || typeof setupObj !== 'object') return;
    const matched = gameByName.get(String(rawName).toLowerCase());
    const canonicalName = matched ? matched.name : rawName;
    resolvedSetups[canonicalName] = deepClone(setupObj);
  });

  // 2. Resolve selectedGames respecting mode compatibility and Premium slot limits
  rawSelected.forEach((entry) => {
    const entryName = typeof entry === 'string' ? entry : entry?.name;
    if (!entryName) return;

    const matchedGame = gameByName.get(String(entryName).toLowerCase());
    if (!matchedGame) {
      warnings.push(`Unknown game skipped: "${entryName}"`);
      return;
    }

    // Preserve any inline setup attached directly on the entry even if the game is not selected
    const inlineSetup =
      typeof entry === 'object' ? (entry.setupData || entry.setup) : null;
    if (!resolvedSetups[matchedGame.name] && inlineSetup && typeof inlineSetup === 'object') {
      resolvedSetups[matchedGame.name] = deepClone(inlineSetup);
    }

    if (gameMode && !isGameAvailableForMode(matchedGame, gameMode)) {
      warnings.push(`"${matchedGame.name}" is not compatible with mode "${gameMode}" and was not selected.`);
      return;
    }

    if (matchedGame.plan === 'premium' && !isAdmin) {
      if (premiumCount >= maxPremiumAllowed) {
        warnings.push(`"${matchedGame.name}" (Premium) was not auto-selected (rank allows ${maxPremiumAllowed} Premium game(s)), but its saved setup was loaded.`);
        return;
      }
      premiumCount += 1;
    }

    if (!resolvedGames.some((g) => g.name === matchedGame.name)) {
      resolvedGames.push(matchedGame);
    }
  });

  if (!gameMode && resolvedGames.length === 0) {
    return {
      success: false,
      error: 'No valid Game Show Center settings (gameMode or selectedGames) were found in this file.',
    };
  }

  const participants = Array.isArray(parsed.participants)
    ? parsed.participants
        .map((p) => (typeof p === 'string' ? p.trim() : (p?.name || '').trim()))
        .filter((name) => name.length > 0)
    : [];

  return {
    success: true,
    data: {
      gameMode,
      scorePresets,
      selectedGames: resolvedGames,
      gamesSetup: resolvedSetups,
      participants,
    },
    warnings,
  };
}
