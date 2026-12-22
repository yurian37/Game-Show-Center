import React, { useState, Suspense } from 'react';
import SvgEmoji from './SvgEmoji';
import { gamesRegistry, loadGameSerialize } from './games/gamesRegistry';
import {
  generateInitialsAvatarDataUrl,
  isCustomAvatar,
  resolveParticipantAvatar
} from '../utils/avatarGenerator';
import { normalizeAndSortScorePresets } from '../utils/scorePresets';

export default function OnGameHost({ selectedGames = [], gameMode = '1vs1', initialPlayers = {}, scorePresets, initialGamesSetup = null, onNavigate }) {
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [validationError, setValidationError] = useState('');

  // --- STATE 1: PARTICIPANT PROFILES ---
  const [profiles, setProfiles] = useState(() => {
    if (initialPlayers?.profiles && Array.isArray(initialPlayers.profiles) && initialPlayers.profiles.length > 0) {
      return initialPlayers.profiles.map((p, idx) => {
        const name = p.name || `Participant ${idx + 1}`;
        const custom = isCustomAvatar(p.customAvatar || p.avatar) ? (p.customAvatar || p.avatar) : null;
        return {
          id: p.id || `p_${idx + 1}`,
          name,
          customAvatar: custom,
          avatar: custom || generateInitialsAvatarDataUrl(name, idx)
        };
      });
    }

    if (gameMode === '1vs1') {
      const p1Name = initialPlayers?.player1 || 'Player 1';
      const p2Name = initialPlayers?.player2 || 'Player 2';
      const p1Custom = isCustomAvatar(initialPlayers?.player1Avatar) ? initialPlayers.player1Avatar : null;
      const p2Custom = isCustomAvatar(initialPlayers?.player2Avatar) ? initialPlayers.player2Avatar : null;
      return [
        { id: 'p1', name: p1Name, customAvatar: p1Custom, avatar: p1Custom || generateInitialsAvatarDataUrl(p1Name, 0) },
        { id: 'p2', name: p2Name, customAvatar: p2Custom, avatar: p2Custom || generateInitialsAvatarDataUrl(p2Name, 1) }
      ];
    } else if (gameMode === 'team') {
      const tCount = Math.min(4, Math.max(2, initialPlayers?.teamCount || (initialPlayers?.teams ? initialPlayers.teams.filter(Boolean).length : 2)));
      const defaultTeamNames = ['Team Red', 'Team Blue', 'Team Green', 'Team Gold'];
      return Array.from({ length: tCount }).map((_, idx) => {
        const tName = initialPlayers?.teams?.[idx] || (idx === 0 ? initialPlayers?.team1 : idx === 1 ? initialPlayers?.team2 : null) || defaultTeamNames[idx % defaultTeamNames.length];
        const tCustom = isCustomAvatar(initialPlayers?.teamAvatars?.[idx]) ? initialPlayers.teamAvatars[idx] : null;
        return {
          id: `t${idx + 1}`,
          name: tName,
          customAvatar: tCustom,
          avatar: tCustom || generateInitialsAvatarDataUrl(tName, idx)
        };
      });
    } else {
      const count = Math.min(8, Math.max(3, initialPlayers?.ffaPlayerCount || 3));
      return Array.from({ length: count }).map((_, idx) => {
        const fName = initialPlayers?.ffaPlayers?.[idx] || `Player ${idx + 1}`;
        const fCustom = isCustomAvatar(initialPlayers?.ffaAvatars?.[idx]) ? initialPlayers.ffaAvatars[idx] : null;
        return {
          id: `ffa_${idx}`,
          name: fName,
          customAvatar: fCustom,
          avatar: fCustom || generateInitialsAvatarDataUrl(fName, idx)
        };
      });
    }
  });

  // --- STATE 2: DYNAMIC MINIGAME SETUPS (Prefilled from imported config if present) ---
  const [gamesSetup, setGamesSetup] = useState(() => {
    const setup = {};
    selectedGames.forEach((game) => {
      const importedData = initialGamesSetup?.[game.name] || game.setupData || game.setup;
      const defaultData = gamesRegistry[game.name]?.defaultSetup;
      if (importedData && typeof importedData === 'object') {
        setup[game.name] = JSON.parse(JSON.stringify(importedData));
      } else {
        setup[game.name] = defaultData ? JSON.parse(JSON.stringify(defaultData)) : { game: game.name };
      }
    });
    return setup;
  });

  // Steps list: 0 -> Profiles, 1..N -> Selected Games, N+1 -> Final Confirm
  const steps = [
    { type: 'profiles', title: 'Players & Teams', icon: 'user' },
    ...selectedGames.map(g => ({ type: 'game', name: g.name, game: g, title: g.name, icon: 'puzzle' })),
    { type: 'confirm', title: 'Confirm & Launch', icon: 'gamepad' }
  ];

  // --- PROFILE HANDLERS ---
  const handleProfileNameChange = (id, newName) => {
    setProfiles(prev => prev.map((p, idx) => {
      if (p.id !== id) return p;
      const custom = isCustomAvatar(p.customAvatar) ? p.customAvatar : null;
      return {
        ...p,
        name: newName,
        avatar: custom || generateInitialsAvatarDataUrl(newName, idx)
      };
    }));
  };

  const handleAvatarChange = (id, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (JPEG, PNG, WebP, GIF, SVG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result;
      if (!rawDataUrl) return;

      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 512;
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const optimizedDataUrl = canvas.toDataURL('image/jpeg', 0.88);
          setProfiles(prev => prev.map(p => p.id === id ? { ...p, customAvatar: optimizedDataUrl, avatar: optimizedDataUrl } : p));
        } catch {
          // If canvas export fails, fall back to safe raw data URL
          setProfiles(prev => prev.map(p => p.id === id ? { ...p, customAvatar: rawDataUrl, avatar: rawDataUrl } : p));
        }
      };
      img.onerror = () => {
        setProfiles(prev => prev.map(p => p.id === id ? { ...p, customAvatar: rawDataUrl, avatar: rawDataUrl } : p));
      };
      img.src = rawDataUrl;
    };
    reader.onerror = () => {
      console.warn("Failed to read image file:", reader.error);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveAvatar = (id, e) => {
    e.stopPropagation();
    e.preventDefault();
    setProfiles(prev => prev.map((p, idx) => p.id === id ? {
      ...p,
      customAvatar: null,
      avatar: generateInitialsAvatarDataUrl(p.name, idx)
    } : p));
  };

  // --- CLIENT VALIDATION RULES ---
  const validateProfiles = () => {
    for (const p of profiles) {
      if (!p.name || p.name.trim() === '') {
        return { valid: false, message: 'All participants must have a valid name.' };
      }
      // Avatars are optional; fallback to default avatar if none selected (BUG-10)
    }
    return { valid: true };
  };

  const validateGameSetup = async (game, setupData, numPlayers) => {
    const name = game.name;
    const serializeFn = await loadGameSerialize(name);
    const data = serializeFn ? serializeFn(setupData) : setupData;

    if (name === 'Roulette' || name === 'Flip Coin') {
      if (!data.weights || Object.keys(data.weights).length === 0) {
        return { valid: false, message: 'Roulette: Player weights cannot be empty.' };
      }
    } else if (name === 'Hangman') {
      const required = numPlayers * (data.roundsPerPlayer || 3);
      const wordPool = data.wordPool || [];
      if (wordPool.length < required) {
        return { valid: false, message: `Hangman: At least ${required} words are required (${numPlayers} players × ${data.roundsPerPlayer || 3} rounds), but only ${wordPool.length} provided.` };
      }
    } else if (name === 'TicTacToe') {
      const team = data.startingTeam;
      if (!team || (!['red', 'blue', 'random'].includes(team))) {
        return { valid: false, message: "TicTacToe: Invalid starting team. Must be 'red', 'blue', or 'random'." };
      }
    } else if (name === 'Trivia Quiz') {
      const required = numPlayers * (data.roundsPerPlayer || 3);
      const pool = data.questionPool || [];
      if (pool.length < required) {
        return { valid: false, message: `Trivia Quiz: At least ${required} questions are required in the pool, but only ${pool.length} provided.` };
      }
    } else if (name === 'Zero Margin') {
      const pool = data.targetTimesPool || [];
      if (pool.length === 0) {
        return { valid: false, message: 'Zero Margin: Target times pool cannot be empty.' };
      }
    } else if (name === 'GeoLocation') {
      const reqLocs = numPlayers * (data.roundsPerPlayer || 2);
      const locs = data.locations || [];
      if (locs.length < reqLocs) {
        return { valid: false, message: `GeoLocation: At least ${reqLocs} locations required, but only ${locs.length} provided.` };
      }
      const minImages = data.imagesPerRound || 3;
      for (const loc of locs) {
        if (!loc.images || loc.images.length < minImages) {
          return { valid: false, message: `GeoLocation: Location "${loc.locationName}" must have at least ${minImages} images (currently has ${loc.images?.length || 0}).` };
        }
      }
    } else if (name === 'Rapid Rhythm' || name === 'Rapid_Rhythm') {
      const reqTracks = numPlayers * (data.roundsPerPlayer || 1);
      const tracks = data.tracks || [];
      const pool = data.mediaPool || [];
      const trackCount = tracks.length > 0 ? tracks.length : pool.length;
      if (trackCount < reqTracks) {
        return { valid: false, message: `Rapid Rhythm: At least ${reqTracks} song tracks required in pool (${numPlayers} players × ${data.roundsPerPlayer || 1} rounds), but only ${trackCount} provided.` };
      }
      for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i];
        if (!t.answer || t.answer.trim() === '') {
          return { valid: false, message: `Rapid Rhythm: Track #${i + 1} ("${t.name || 'Untitled'}") is missing a mandatory Answer.` };
        }
      }
    } else if (name === 'Guess Character' || name === 'Guess_Character') {
      const reqMedia = numPlayers * (data.roundsPerPlayer || 3);
      const pool = data.mediaPool || [];
      if (pool.length < reqMedia) {
        return { valid: false, message: `Guess Character: At least ${reqMedia} images with text are required in pool, but only ${pool.length} provided.` };
      }
      const seenTexts = new Set();
      for (let i = 0; i < pool.length; i++) {
        const entry = pool[i];
        const img = typeof entry === 'string' ? entry : (entry?.image || '');
        const txt = typeof entry === 'string' ? '' : (entry?.text || entry?.answer || '').trim();
        if (!img.trim()) {
          return { valid: false, message: `Guess Character: Entry #${i + 1} is missing an image.` };
        }
        if (!txt) {
          return { valid: false, message: `Guess Character: Image #${i + 1} is missing its identifying text.` };
        }
        const key = txt.toLowerCase();
        if (seenTexts.has(key)) {
          return { valid: false, message: `Guess Character: Duplicate text "${txt}" found. Two images cannot have the same identifying text.` };
        }
        seenTexts.add(key);
      }
    } else if (name === 'Snap Solve' || name === 'Snap_Solve' || name === 'Snap Solve (IA)') {
      const rpp = data.roundsPerPlayer || 2;
      const reqMedia = numPlayers * rpp;
      const pool = data.mediaPool || [];
      if (pool.length < reqMedia) {
        return { valid: false, message: `Snap Solve: At least ${reqMedia} images with text are required in pool (${numPlayers} player(s) × ${rpp} round(s)), but only ${pool.length} provided.` };
      }
      const seenTexts = new Set();
      for (let i = 0; i < pool.length; i++) {
        const entry = pool[i];
        const img = typeof entry === 'string' ? entry : (entry?.image || '');
        const txt = typeof entry === 'string' ? '' : (entry?.text || entry?.answer || '').trim();
        if (!img.trim()) {
          return { valid: false, message: `Snap Solve: Entry #${i + 1} is missing an image.` };
        }
        if (!txt) {
          return { valid: false, message: `Snap Solve: Image #${i + 1} is missing its identifying text.` };
        }
        const key = txt.toLowerCase();
        if (seenTexts.has(key)) {
          return { valid: false, message: `Snap Solve: Duplicate text "${txt}" found. Two images cannot have the same identifying text.` };
        }
        seenTexts.add(key);
      }
      const filters = data.selectedFilters;
      if (Array.isArray(filters) && filters.length === 0) {
        return { valid: false, message: 'Snap Solve: You must select at least one visual distortion filter.' };
      }
    } else if (name === 'Topic Takedown' || name === 'Topic_Takedown') {
      const numCats = data.numCategories || 3;
      const qPerCat = data.questionsPerCategory || 3;
      if (numCats < 1 || numCats > 3) {
        return { valid: false, message: 'Topic Takedown: Online mode supports a maximum of 3 categories.' };
      }
      if (qPerCat < 1 || qPerCat > 4) {
        return { valid: false, message: 'Topic Takedown: Online mode supports a maximum of 4 questions per category.' };
      }
      const cats = data.categories || [];
      if (cats.length !== numCats) {
        return { valid: false, message: `Topic Takedown: Exactly ${numCats} categories must be configured (${cats.length} configured).` };
      }
      for (const cat of cats) {
        if (!cat.questions || cat.questions.length !== qPerCat) {
          return { valid: false, message: `Topic Takedown: Category "${cat.categoryName}" must have exactly ${qPerCat} questions.` };
        }
        for (let i = 0; i < cat.questions.length; i++) {
          const q = cat.questions[i];
          if (!q.question || !q.question.trim() || !q.answer || !q.answer.trim()) {
            return { valid: false, message: `Topic Takedown: Question #${i + 1} in "${cat.categoryName}" must contain text for both question and answer.` };
          }
        }
      }
    }

    return { valid: true };
  };

  // --- SAVE STEP 0: PROFILES ---
  const handleSaveProfilesStep = () => {
    const result = validateProfiles();
    if (!result.valid) {
      setValidationError(result.message);
      return;
    }
    setValidationError('');
    setCompletedSteps(prev => new Set([...prev, 0]));
    setActiveStepIndex(1);
  };

  // --- SAVE STEPS 1..N: GAME SETUP ---
  const handleSaveGameStep = async (gameIndex) => {
    const game = selectedGames[gameIndex];
    const setupData = gamesSetup[game.name];
    const result = await validateGameSetup(game, setupData, profiles.length);

    if (!result.valid) {
      setValidationError(result.message);
      return;
    }

    setValidationError('');
    const stepIdx = gameIndex + 1;
    setCompletedSteps(prev => new Set([...prev, stepIdx]));
    setActiveStepIndex(stepIdx + 1);
  };

  // --- STEP BY STEP NAVIGATION CONTROL ---
  const canAccessStep = (stepIdx) => {
    if (stepIdx === 0) return true;
    return completedSteps.has(stepIdx - 1);
  };

  const handleStepClick = (stepIdx) => {
    if (canAccessStep(stepIdx)) {
      setValidationError('');
      setActiveStepIndex(stepIdx);
    }
  };

  // --- FINAL ACTION: CONFIRM AND TRANSITION TO ARENA ---
  const handleSaveAllJson = async () => {
    const sanitizedProfiles = profiles.map((p, idx) => ({
      ...p,
      avatar: resolveParticipantAvatar(p, p.name, idx)
    }));

    const resolvedScorePresets = normalizeAndSortScorePresets(
      Array.isArray(scorePresets) && scorePresets.length > 0
        ? scorePresets
        : initialPlayers?.scorePresets
    );

    const serializedPairs = await Promise.all(
      selectedGames.map(async (game) => {
        const setupData = gamesSetup[game.name];
        const serializeFn = await loadGameSerialize(game.name);
        return {
          game,
          setupData,
          serializedSetup: serializeFn ? serializeFn(setupData) : setupData,
          packageSetup: serializeFn ? serializeFn(setupData) : { game: game.name, ...setupData }
        };
      })
    );

    const masterPackage = {
      gameMode: gameMode,
      numPlayers: sanitizedProfiles.length,
      scorePresets: resolvedScorePresets,
      setups: serializedPairs.map((item) => item.packageSetup)
    };

    console.log("Submitting Master Match Request to Java Backend:", masterPackage);

    const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

    const launchArena = (responseData = null) => {
      const updatedSelectedGames = serializedPairs.map(({ game, setupData, serializedSetup }) => ({
        ...game,
        setupData: setupData,
        setup: setupData || game.setup,
        serializedSetup: serializedSetup
      }));

      onNavigate('arena', {
        gameMode,
        selectedGames: updatedSelectedGames,
        profiles: sanitizedProfiles,
        gamesSetup,
        scorePresets: resolvedScorePresets,
        responseData
      });
    };

    try {
      const response = await fetch(`${apiUrl}/api/match/compile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(masterPackage)
      });

      const responseText = await response.text();
      let responseData;
      try { responseData = JSON.parse(responseText); } catch { responseData = responseText; }

      if (!response.ok) {
        setValidationError(`SERVER VALIDATION ERROR:\n${responseData.detail || responseData.detalle || 'Validation failed.'}`);
        return;
      }

      launchArena(responseData);
    } catch (error) {
      console.warn("Backend server not reachable, proceeding with browser-only client match:", error);
      // In web production mode without backend, allow standalone client-side match
      launchArena({ status: 'client_fallback' });
    }
  };

  return (
    <div className="w-full max-w-5xl gsc-panel p-6 md:p-8 flex flex-col animate-fadeIn text-gsc-text-primary">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b border-gsc-border-subtle pb-5">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gsc-text-primary">Match Preparation</h1>
          <p className="text-sm text-gsc-text-secondary mt-1">Configure participant profiles and review each selected mini-game before entering the arena.</p>
        </div>
        <button 
          type="button"
          onClick={() => onNavigate('settings')}
          className="gsc-btn-secondary py-2 px-3.5 text-xs"
        >
          <SvgEmoji name="close" size={14} /> Exit to Settings
        </button>
      </div>

      {/* STEP PROGRESS WIZARD NAVIGATION */}
      <div className="flex flex-wrap gap-2 mb-6 gsc-inset p-2">
        {steps.map((step, idx) => {
          const isCurrent = activeStepIndex === idx;
          const isCompleted = completedSteps.has(idx);
          const isAccessible = canAccessStep(idx);

          return (
            <button
              type="button"
              key={idx}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => handleStepClick(idx)}
              disabled={!isAccessible}
              className={`min-h-[44px] py-2 px-3.5 text-xs font-bold rounded-lg transition-all duration-150 ease-gsc-out flex items-center gap-2 border ${
                isCurrent 
                  ? 'bg-gsc-accent border-indigo-400 text-white shadow-sm cursor-pointer' 
                  : isCompleted 
                    ? 'bg-gsc-interactive text-gsc-success-text border-gsc-success/55 hover:bg-gsc-interactive-hover shadow-xs cursor-pointer' 
                    : isAccessible
                      ? 'bg-gsc-interactive text-gsc-text-primary border-gsc-interactive-border hover:bg-gsc-interactive-hover hover:border-gsc-accent shadow-xs cursor-pointer'
                      : 'bg-transparent border-transparent text-gsc-text-muted opacity-45 cursor-not-allowed'
              }`}
            >
              <span className="font-mono gsc-tabular">{isCompleted ? <SvgEmoji name="check" size={14} /> : `${idx + 1}.`}</span>
              <SvgEmoji name={step.icon} size={14} />
              <span>{step.title}</span>
            </button>
          );
        })}
      </div>

      {/* VALIDATION ERROR ALERT */}
      {validationError && (
        <div role="alert" className="mb-6 p-4 rounded-xl bg-gsc-danger-soft border-2 border-gsc-danger text-gsc-danger-text text-sm font-semibold flex justify-between items-center animate-fadeIn">
          <span className="flex items-center gap-2">
            <SvgEmoji name="warning" size={16} />
            <span className="whitespace-pre-line">{validationError}</span>
          </span>
          <button type="button" onClick={() => setValidationError('')} aria-label="Dismiss error" className="gsc-touch-target text-gsc-danger-text hover:opacity-75 font-bold text-sm ml-2 rounded-lg cursor-pointer inline-flex items-center justify-center shrink-0">
            <SvgEmoji name="close" size={16} />
          </button>
        </div>
      )}

      {/* --- STEP CONTENT --- */}
      <div className="flex-1 min-h-[400px]">
        
        {/* STEP 0: PROFILES SETUP */}
        {activeStepIndex === 0 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="gsc-card p-6">
              <h2 className="text-base font-bold text-gsc-text-primary mb-1">Step 1: Players &amp; Teams</h2>
              <p className="text-gsc-text-secondary text-sm mb-6">Choose a name and an optional photo for each participant. If no photo is uploaded, an initials badge is generated automatically.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {profiles.map((profile, idx) => {
                  const hasCustom = isCustomAvatar(profile.customAvatar || profile.avatar);
                  const avatarSrc = resolveParticipantAvatar(profile, profile.name, idx);
                  return (
                    <div key={profile.id} className="gsc-inset p-4 flex items-center gap-4">
                      <div className="relative group/avatar">
                        <label className="w-16 h-16 shrink-0 rounded-xl bg-gsc-surface border border-dashed border-gsc-border-strong hover:border-gsc-accent-text transition-colors flex flex-col items-center justify-center cursor-pointer overflow-hidden relative" title="Click to choose an optional photo">
                          <img
                            src={avatarSrc}
                            alt={profile.name || 'Avatar'}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = generateInitialsAvatarDataUrl(profile.name, idx);
                            }}
                          />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-lg text-white font-bold">+</span>
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleAvatarChange(profile.id, e)}
                            className="hidden"
                          />
                        </label>
                        {hasCustom && (
                          <button
                            type="button"
                            onClick={(e) => handleRemoveAvatar(profile.id, e)}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gsc-danger hover:bg-rose-500 text-white text-xs font-bold flex items-center justify-center shadow cursor-pointer transition-colors"
                            title="Remove custom photo"
                            aria-label={`Remove photo for ${profile.name}`}
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <label className="block text-xs font-semibold text-gsc-text-muted mb-1.5 font-mono gsc-tabular">Participant {idx + 1}</label>
                        <input 
                          type="text" 
                          value={profile.name} 
                          onChange={(e) => handleProfileNameChange(profile.id, e.target.value)}
                          className="gsc-input"
                          placeholder="Enter name…"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-gsc-border-subtle pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveProfilesStep}
                  className="gsc-btn-primary"
                >
                  Save Participants &amp; Continue →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEPS 1..N: MINIGAME SETUPS */}
        {selectedGames.map((game, gameIdx) => {
          const stepIdx = gameIdx + 1;
          if (activeStepIndex !== stepIdx) return null;

          const GameSetupComponent = gamesRegistry[game.name]?.Component;

          return (
            <div key={game.name} className="space-y-6 animate-fadeIn">
              <div className="gsc-card p-6 space-y-6">
                <div className="flex justify-between items-center border-b border-gsc-border-subtle pb-3">
                  <h2 className="text-base font-bold text-gsc-text-primary">
                    Step {stepIdx + 1}: {game.name} Settings
                  </h2>
                  <span className="text-xs font-semibold font-mono gsc-tabular text-gsc-text-secondary bg-gsc-inset px-3 py-1 rounded-lg border border-gsc-border-subtle">
                    Game {gameIdx + 1} of {selectedGames.length}
                  </span>
                </div>

                {GameSetupComponent ? (
                  <Suspense
                    fallback={
                      <div className="p-8 flex flex-col items-center justify-center gap-2 text-gsc-text-secondary">
                        <div className="w-6 h-6 rounded-full border-2 border-gsc-border-strong border-t-gsc-accent animate-spin" />
                        <span className="text-xs font-mono">Loading {game.name} settings…</span>
                      </div>
                    }
                  >
                    <GameSetupComponent
                      value={gamesSetup[game.name]}
                      onChange={(newSetup) => {
                        setGamesSetup(prev => ({
                          ...prev,
                          [game.name]: newSetup
                        }));
                      }}
                      numPlayers={profiles.length}
                      players={profiles}
                    />
                  </Suspense>
                ) : (
                  <div className="p-4 text-gsc-text-secondary text-sm">No settings panel found for {game.name}.</div>
                )}

                <div className="border-t border-gsc-border-subtle pt-4 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => setActiveStepIndex(stepIdx - 1)}
                    className="gsc-btn-secondary py-2 px-4 text-xs"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveGameStep(gameIdx)}
                    className="gsc-btn-primary"
                  >
                    Save &amp; Confirm {game.name} →
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* FINAL STEP: SUMMARY AND ARENA LAUNCH */}
        {activeStepIndex === steps.length - 1 && (
          <div className="space-y-6 animate-fadeIn">
            <div className="gsc-card p-6 md:p-8 text-center max-w-2xl mx-auto my-4">
              <div className="mb-4 flex items-center justify-center"><SvgEmoji name="rocket" size={44} /></div>
              <h2 className="text-2xl font-extrabold text-gsc-text-primary">All Set for the Big Match</h2>
              <p className="text-gsc-text-secondary text-sm mt-2 leading-relaxed max-w-prose mx-auto">
                All participants and games have been configured successfully. Launch the live arena when you are ready.
              </p>

              <div className="my-6 border-t border-b border-gsc-border-subtle py-4 text-left space-y-2.5 text-sm">
                <div className="flex justify-between"><span className="text-gsc-text-muted font-medium">Game Mode</span> <span className="font-mono font-bold uppercase text-gsc-text-primary">{gameMode}</span></div>
                <div className="flex justify-between"><span className="text-gsc-text-muted font-medium">Participants Ready</span> <span className="font-mono font-bold gsc-tabular text-gsc-text-primary">{profiles.length}</span></div>
                <div className="flex justify-between"><span className="text-gsc-text-muted font-medium">Selected Mini-Games</span> <span className="font-mono font-bold gsc-tabular text-gsc-accent-text">{selectedGames.length}</span></div>
              </div>

              <div className="flex justify-between items-center pt-2 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveStepIndex(steps.length - 2)}
                  className="gsc-btn-secondary py-2.5 px-4 text-xs"
                >
                  ← Back to Edit
                </button>
                <button
                  type="button"
                  onClick={handleSaveAllJson}
                  className="gsc-btn-primary py-3.5 px-7 text-base"
                >
                  Enter Arena &amp; Play
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}