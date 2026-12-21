import React, { useState, useRef, useEffect } from 'react';
import SvgEmoji from './SvgEmoji';
import soundManager from '../services/soundManager';
import SettingsStage3D from './three/SettingsStage3D';
// Dynamic games list from gamesRegistry
import { gamesList as allGames } from '../components/games/gamesRegistry';
import { getAllowedPremiumSlots, getTotalPremiumGames } from '../services/authService';
import {
  DEFAULT_SCORE_PRESETS,
  sortScorePresetsAscending,
  normalizeAndSortScorePresets
} from '../utils/scorePresets';
import { parseImportedMatchConfig } from '../utils/matchConfigIO';

export default function Settings({ onNavigate, authState, onOpenAuthModal, onRoundCreated }) {
  const isAdmin = authState?.role === 'admin';
  const maxPremiumAllowed = getAllowedPremiumSlots(authState);
  const totalPremiumGames = getTotalPremiumGames();
  const [gameMode, setGameMode] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const [openTooltipGame, setOpenTooltipGame] = useState(null);
  const [dismissedTooltipGame, setDismissedTooltipGame] = useState(null);
  const launchTimerRef = useRef(null);
  const gamesDeckRef = useRef(null);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current) clearTimeout(launchTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!openTooltipGame) return;
    const handlePointerDown = (event) => {
      if (gamesDeckRef.current && !gamesDeckRef.current.contains(event.target)) {
        setOpenTooltipGame(null);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenTooltipGame(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openTooltipGame]);
  const [player1, setPlayer1] = useState('');
  const [player2, setPlayer2] = useState('');
  const [teamCount, setTeamCount] = useState(2);
  const [teams, setTeams] = useState(Array(4).fill(''));
  const [ffaPlayerCount, setFfaPlayerCount] = useState(3);
  const [ffaPlayers, setFfaPlayers] = useState(Array(8).fill(''));

  const [scorePresets, setScorePresets] = useState(() =>
    sortScorePresetsAscending(DEFAULT_SCORE_PRESETS)
  );

  // Modular Playlist State for selected games
  const [selectedGames, setSelectedGames] = useState([]);
  const [importedGamesSetup, setImportedGamesSetup] = useState(null);
  const [importedFileName, setImportedFileName] = useState('');
  const configFileInputRef = useRef(null);

  const handleTeamNameChange = (index, value) => {
    const updated = [...teams];
    updated[index] = value;
    setTeams(updated);
  };

  const handleFfaPlayerNameChange = (index, value) => {
    const updatedPlayers = [...ffaPlayers];
    updatedPlayers[index] = value;
    setFfaPlayers(updatedPlayers);
  };

  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const handleScoreValueChange = (id, newValue) => {
    setScorePresets(prev => prev.map(preset =>
      preset.id === id ? { ...preset, value: newValue } : preset
    ));
  };

  const handleSortScorePresets = () => {
    setScorePresets(prev => sortScorePresetsAscending(prev));
  };

  const handleAddScorePreset = () => {
    if (scorePresets.length >= 8) {
      showToast("Maximum limit reached: You can configure up to 8 score presets.", "warning");
      return;
    }
    const nextId = scorePresets.length > 0 ? Math.max(...scorePresets.map(p => p.id)) + 1 : 1;
    setScorePresets(prev => sortScorePresetsAscending([...prev, { id: nextId, value: '0' }]));
  };

  const handleRemoveScorePreset = (id) => {
    if (scorePresets.length <= 2) {
      showToast("Minimum limit reached: You must keep at least 2 score presets.", "warning");
      return;
    }
    setScorePresets(prev => sortScorePresetsAscending(prev.filter(preset => preset.id !== id)));
  };

  const isGameAvailableInMode = (game, currentMode) => {
    if (!currentMode) return true;
    if (game?.available !== undefined && Array.isArray(game.available)) {
      if (game.available.length === 0) return false;
      const normalizedAvailable = game.available.map(m =>
        m.toLowerCase().replace(/ /g, '').replace(/teams?/, 'team')
      );
      const normalizedCurrentMode = currentMode.toLowerCase().replace(/ /g, '').replace(/teams?/, 'team');
      return normalizedAvailable.includes(normalizedCurrentMode);
    }
    return true;
  };

  const handleGameModeChange = (newMode) => {
    setGameMode(newMode);
    soundManager.playDynamicSfx('settings', 'mode_select', 0.7);
    setSelectedGames(prevSelected =>
      prevSelected.filter(game => isGameAvailableInMode(game, newMode))
    );
  };

  const handleGameSelect = (game) => {
    if (gameMode && !isGameAvailableInMode(game, gameMode)) {
      return;
    }

    const isAlreadySelected = selectedGames.some(g => g.name === game.name);

    if (isAlreadySelected) {
      setSelectedGames(selectedGames.filter(g => g.name !== game.name));
      soundManager.playDynamicSfx('settings', 'game_unlock', 0.65);
    } else {
      if (game.plan === 'premium' && !isAdmin) {
        const currentPremiumCount = selectedGames.filter(g => g.plan === 'premium').length;
        if (currentPremiumCount >= maxPremiumAllowed) {
          const hint =
            authState?.role === 'player'
              ? `Maximum ${maxPremiumAllowed} Premium game${maxPremiumAllowed > 1 ? 's' : ''} unlocked (${authState.points || 0} pts). Earn 50 pts to unlock another Premium slot.`
              : `Guests can select up to ${maxPremiumAllowed} Premium game per match. Sign in with Google or email to earn points and unlock more!`;
          showToast(hint, "warning");
          return;
        }
      }
      setSelectedGames([...selectedGames, game]);
      soundManager.playDynamicSfx('settings', 'game_lock', 0.8);
    }
  };

  const handleReset = () => {
    setGameMode('');
    setPlayer1('');
    setPlayer2('');
    setTeamCount(2);
    setTeams(Array(4).fill(''));
    setFfaPlayerCount(3);
    setFfaPlayers(Array(8).fill(''));
    setSelectedGames([]);
    setImportedGamesSetup(null);
    setImportedFileName('');
    setScorePresets(sortScorePresetsAscending(DEFAULT_SCORE_PRESETS));
  };

  const handleLoadConfigFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const rawText = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedMatchConfig(rawText, allGames, {
        isAdmin,
        maxPremiumAllowed,
      });

      if (!result.success) {
        showToast(result.error || 'Could not load configuration file.', 'warning');
        return;
      }

      const {
        gameMode: loadedMode,
        scorePresets: loadedPresets,
        selectedGames: loadedGames,
        gamesSetup: loadedSetups,
        participants,
      } = result.data;

      if (loadedMode) {
        setGameMode(loadedMode);
      }
      if (Array.isArray(loadedPresets) && loadedPresets.length >= 2) {
        setScorePresets(loadedPresets);
      }
      setSelectedGames(loadedGames);
      setImportedGamesSetup(Object.keys(loadedSetups).length > 0 ? loadedSetups : null);
      setImportedFileName(file.name);

      // Pre-populate participants (still 100% editable here and in OnGameHost)
      if (participants.length > 0) {
        if (loadedMode === '1vs1') {
          setPlayer1(participants[0] || '');
          setPlayer2(participants[1] || '');
        } else if (loadedMode === 'team') {
          const count = Math.min(4, Math.max(2, participants.length));
          setTeamCount(count);
          const nextTeams = Array(4).fill('');
          for (let i = 0; i < Math.min(4, participants.length); i++) {
            nextTeams[i] = participants[i];
          }
          setTeams(nextTeams);
        } else if (loadedMode === 'ffa') {
          const count = Math.min(8, Math.max(3, participants.length));
          setFfaPlayerCount(count);
          const nextFfa = Array(8).fill('');
          for (let i = 0; i < Math.min(8, participants.length); i++) {
            nextFfa[i] = participants[i];
          }
          setFfaPlayers(nextFfa);
        }
      }

      soundManager.playDynamicSfx('settings', 'game_lock', 0.75);
      const setupCount = Object.keys(loadedSetups).length;
      if (result.warnings.length > 0) {
        showToast(
          `Loaded "${file.name}" (${loadedGames.length} game(s), ${setupCount} saved setup(s)). Note: ${result.warnings[0]}`,
          'warning'
        );
      } else {
        showToast(
          `Loaded "${file.name}" — ${loadedGames.length} game(s) & ${setupCount} saved setup(s) ready! You can still edit everything before starting.`,
          'info'
        );
      }
    };
    reader.onerror = () => {
      showToast('Failed to read the selected file.', 'warning');
    };
    reader.readAsText(file);
  };

  const handleStartGame = () => {
    if (isLaunching) return;
    if (!gameMode) {
      showToast("Please select a game mode before starting.", "warning");
      return;
    }
    if (selectedGames.length === 0) {
      showToast("Please select at least one mini-game for your matchup.", "warning");
      return;
    }
    const premiumCount = selectedGames.filter(g => g.plan === 'premium').length;
    if (!isAdmin && premiumCount > maxPremiumAllowed) {
      showToast(`Maximum ${maxPremiumAllowed} Premium game${maxPremiumAllowed > 1 ? 's' : ''} allowed for your current rank. Please remove extra Premium games.`, "warning");
      return;
    }
    
    const sortedScorePresets = normalizeAndSortScorePresets(scorePresets);

    const matchConfig = {
      matchSessionId: `match_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      gameMode,
      selectedGames,
      scorePresets: sortedScorePresets,
      initialGamesSetup: importedGamesSetup || null,
      initialPlayers: {
        player1,
        player2,
        teamCount,
        teams,
        team1: teams[0] || '',
        team2: teams[1] || '',
        ffaPlayerCount,
        ffaPlayers,
        scorePresets: sortedScorePresets
      }
    };

    onRoundCreated?.(matchConfig.matchSessionId);
    soundManager.playDynamicSfx('settings', 'start_match', 0.85);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onNavigate('host', matchConfig);
      return;
    }

    // Trigger 3D buzzer vortex absorption animation before entering Match Preparation
    setIsLaunching(true);
    launchTimerRef.current = setTimeout(() => {
      setIsLaunching(false);
      onNavigate('host', matchConfig);
    }, 800);
  };

  return (
    <div className="w-full max-w-5xl gsc-panel p-6 md:p-8 flex flex-col animate-fadeIn text-gsc-text-primary relative">
      
      {/* IN-APP TOAST NOTIFICATION (NO BROWSER ALERTS) */}
      {toast && (
        <div
          role="status"
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl backdrop-blur-md border transition-all animate-fadeIn ${
            toast.type === 'warning'
              ? 'bg-amber-100/95 border-amber-600/60 text-amber-950 dark:bg-amber-950/95 dark:border-amber-500/60 dark:text-amber-100'
              : 'bg-indigo-100/95 border-indigo-600/60 text-indigo-950 dark:bg-indigo-950/95 dark:border-indigo-500/60 dark:text-indigo-100'
          }`}
        >
          <SvgEmoji name={toast.type === 'warning' ? 'warning' : 'megaphone'} size={18} />
          <span className="text-sm font-semibold">{toast.message}</span>
          <button 
            type="button" 
            onClick={() => setToast(null)} 
            aria-label="Dismiss notification"
            className="gsc-touch-target ml-1 rounded-lg opacity-75 hover:opacity-100 font-bold text-sm cursor-pointer inline-flex items-center justify-center shrink-0"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      )}

      <button 
        type="button"
        onClick={() => onNavigate('home')}
        className="gsc-btn-secondary py-2 px-3.5 text-xs self-start mb-4"
      >
        ← Back to Home
      </button>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 pb-5 border-b border-gsc-border-subtle">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gsc-text-primary">Match Settings Panel</h1>
          <p className="text-sm text-gsc-text-secondary mt-1">Organize participants, mini-games, and score buttons for your show.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={configFileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleLoadConfigFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => configFileInputRef.current?.click()}
            title="Import a previously downloaded Match Config (.json) to prefill mode, score presets, games, and saved game setups"
            className="gsc-btn-secondary py-2 px-3.5 text-xs text-gsc-gold-text border-amber-500/40 hover:border-amber-400"
          >
            <SvgEmoji name="folder-open" size={14} /> Load Config (.json)
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Reset all fields and selections to their default values"
            className="gsc-btn-secondary py-2 px-3.5 text-xs"
          >
            Reset Settings
          </button>
        </div>
      </div>

      {importedFileName && (
        <div className="mb-6 bg-emerald-500/10 border border-emerald-500/35 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 animate-fadeIn">
          <span className="text-xs font-bold text-gsc-success-text inline-flex items-center gap-2">
            <SvgEmoji name="check-circle" size={15} />
            Loaded config: <code className="font-mono text-gsc-text-primary">{importedFileName}</code>
            {importedGamesSetup && (
              <span className="text-gsc-text-secondary font-medium">
                ({Object.keys(importedGamesSetup).length} saved game setup{Object.keys(importedGamesSetup).length === 1 ? '' : 's'} will prefill on Start Game)
              </span>
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              setImportedGamesSetup(null);
              setImportedFileName('');
            }}
            className="min-h-[44px] px-2.5 text-xs font-bold text-gsc-text-muted hover:text-gsc-text-primary cursor-pointer rounded-lg"
          >
            Clear Loaded Setups
          </button>
        </div>
      )}

      <div className="space-y-6">
          
          {/* A) Game Mode Selection */}
          <section className="gsc-card p-6">
            <h2 className="text-sm font-bold tracking-wide text-gsc-accent-text uppercase mb-1">A) Game Mode</h2>
            <p className="text-gsc-text-secondary text-sm mb-4">Choose how participants will compete in this match.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { label: '1 vs 1', value: '1vs1', hint: 'Direct duel between 2 players' },
                { label: 'Team Battle', value: 'team', hint: '2 to 4 teams or groups' },
                { label: 'Free For All', value: 'freeforall', hint: 'Open individual battle (3–8)' }
              ].map(({ label, value, hint }) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={gameMode === value}
                  onClick={() => handleGameModeChange(value)}
                  title={hint}
                  className={`min-h-[44px] py-4 px-4 rounded-xl font-bold transition-all duration-150 ease-gsc-out text-center flex flex-col items-center justify-center cursor-pointer active:scale-[0.98] ${
                    gameMode === value
                      ? 'bg-gsc-accent border-2 border-indigo-400 text-white shadow-md'
                      : 'gsc-interactive-card text-gsc-text-primary'
                  }`}
                >
                  <span className="text-sm font-bold">{label}</span>
                  <span className={`text-xs font-medium mt-1 ${gameMode === value ? 'text-indigo-100' : 'text-gsc-text-muted'}`}>{hint}</span>
                </button>
              ))}
            </div>

            {gameMode && <div className="mt-6 pt-5 border-t border-gsc-border-subtle">
              {gameMode === '1vs1' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gsc-text-secondary mb-2">Player 1 Name</label>
                    <input type="text" value={player1} onChange={(e) => setPlayer1(e.target.value)} placeholder="e.g. Alex" className="gsc-input" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gsc-text-secondary mb-2">Player 2 Name</label>
                    <input type="text" value={player2} onChange={(e) => setPlayer2(e.target.value)} placeholder="e.g. Sam" className="gsc-input" />
                  </div>
                </div>
              )}

              {gameMode === 'team' && (
                <div className="space-y-4">
                  <div className="w-48">
                    <label className="block text-xs font-semibold text-gsc-text-secondary mb-2">Number of Teams</label>
                    <select value={teamCount} onChange={(e) => setTeamCount(Number(e.target.value))} className="gsc-input cursor-pointer">
                      {[2, 3, 4].map(num => <option key={num} value={num}>{num} Teams</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    {Array.from({ length: teamCount }).map((_, idx) => (
                      <div key={idx}>
                        <label className="block text-xs font-semibold text-gsc-text-secondary mb-2">Team {idx + 1} Name</label>
                        <input
                          type="text"
                          value={teams[idx] || ''}
                          onChange={(e) => handleTeamNameChange(idx, e.target.value)}
                          placeholder={`e.g. ${idx === 0 ? 'Red Tigers' : idx === 1 ? 'Blue Sharks' : idx === 2 ? 'Green Dragons' : 'Golden Phoenix'}`}
                          className="gsc-input"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {gameMode === 'freeforall' && (
                <div className="space-y-4">
                  <div className="w-48">
                    <label className="block text-xs font-semibold text-gsc-text-secondary mb-2">Number of Players</label>
                    <select value={ffaPlayerCount} onChange={(e) => setFfaPlayerCount(Number(e.target.value))} className="gsc-input cursor-pointer">
                      {[3, 4, 5, 6, 7, 8].map(num => <option key={num} value={num}>{num} Players</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pt-2">
                    {Array.from({ length: ffaPlayerCount }).map((_, idx) => (
                      <div key={idx}>
                        <label className="block text-xs font-semibold text-gsc-text-secondary mb-2">Player {idx + 1}</label>
                        <input type="text" value={ffaPlayers[idx] || ''} onChange={(e) => handleFfaPlayerNameChange(idx, e.target.value)} placeholder={`e.g. Participant ${idx + 1}`} className="gsc-input" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>}
          </section>

          {/* B) Interlocking Matchbox Puzzle Deck */}
          <section ref={gamesDeckRef} className="gsc-card p-6 relative overflow-visible">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
              <div>
                <h2 className="text-sm font-bold tracking-wide text-gsc-accent-text uppercase flex items-center gap-1.5">
                  <SvgEmoji name="puzzle" size={16} /> B) Mini-Games Selection
                </h2>
                <p className="text-gsc-text-secondary text-sm mt-1">
                  {isAdmin
                    ? `Select games in the order they will be played (Admin: all ${totalPremiumGames} Premium games unlocked). Focus or tap the info button for details.`
                    : `Select games in the order they will be played (max ${maxPremiumAllowed} Premium game${maxPremiumAllowed > 1 ? 's' : ''} per match). Focus or tap the info button for details.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-h-[44px] inline-flex items-center text-xs font-bold font-mono gsc-tabular text-gsc-text-primary bg-gsc-inset px-3 py-1 rounded-lg border border-gsc-border-subtle">
                  {selectedGames.length} of {allGames.length} selected
                </span>
                {(() => {
                  const selectedPremiumCount = selectedGames.filter(g => g.plan === 'premium').length;
                  return (
                    <button
                      type="button"
                      onClick={() => onOpenAuthModal?.()}
                      title={isAdmin ? 'Admin: Unlimited Premium slots' : 'Click to view account & Premium progression'}
                      className={`min-h-[44px] text-xs font-bold font-mono gsc-tabular px-3 py-2 rounded-lg border shadow-xs inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        selectedPremiumCount > 0 || isAdmin
                          ? 'text-gsc-gold-text bg-gsc-gold-soft border-gsc-gold hover:opacity-90'
                          : 'text-gsc-text-primary bg-gsc-interactive border-gsc-interactive-border hover:bg-gsc-interactive-hover hover:border-gsc-accent'
                      }`}
                    >
                      <SvgEmoji name={isAdmin ? 'crown' : 'star'} size={12} />{' '}
                      {isAdmin ? `${selectedPremiumCount}/${totalPremiumGames} Admin` : `${selectedPremiumCount}/${maxPremiumAllowed} Premium`}
                    </button>
                  );
                })()}
              </div>
            </div>
            
            {/* 3-COLUMN PUZZLE DECK CONTAINER */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_220px_1fr] gap-4 items-stretch pt-2">
              
              {/* LEFT COLUMN: EVEN GAMES */}
              <div className="space-y-3 flex flex-col justify-center">
                {allGames.filter((_, idx) => idx % 2 === 0).map((game, leftIdx) => {
                  const originalIdx = leftIdx * 2;
                  const orderIndex = selectedGames.findIndex(g => g.name === game.name);
                  const isSelected = orderIndex !== -1;
                  const isPremium = game.plan === 'premium';
                  const isAvailable = isGameAvailableInMode(game, gameMode);
                  const tooltipId = `gsc-game-tooltip-${originalIdx}`;
                  const isPinnedOpen = openTooltipGame === game.name;
                  const isDismissed = dismissedTooltipGame === game.name;

                  return (
                    <div
                      key={originalIdx}
                      className="relative group/tooltip"
                      onMouseLeave={() => {
                        if (dismissedTooltipGame === game.name) setDismissedTooltipGame(null);
                      }}
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget)) {
                          if (dismissedTooltipGame === game.name) setDismissedTooltipGame(null);
                          if (openTooltipGame === game.name) setOpenTooltipGame(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          setOpenTooltipGame(null);
                          setDismissedTooltipGame(game.name);
                        }
                      }}
                    >
                      <div className="flex items-stretch gap-1.5 relative">
                        <button
                          type="button"
                          onClick={() => handleGameSelect(game)}
                          disabled={!isAvailable}
                          aria-pressed={isSelected}
                          aria-describedby={tooltipId}
                          className={`flex-1 min-h-[56px] p-4 rounded-xl flex items-center justify-between text-left transition-all duration-150 ease-gsc-out relative cursor-pointer active:scale-[0.99] ${
                            !isAvailable
                              ? 'bg-gsc-inset/50 border border-gsc-border-subtle opacity-45 cursor-not-allowed'
                              : isSelected
                                ? isPremium
                                  ? 'gsc-selected-premium border-2 translate-x-1'
                                  : 'gsc-selected-basic border-2 translate-x-1'
                                : 'gsc-interactive-card'
                          }`}
                        >
                          <div className="flex flex-col pr-4">
                            <span className={`text-sm font-bold ${
                              !isAvailable
                                ? 'text-gsc-text-muted line-through'
                                : isSelected ? (isPremium ? 'text-gsc-gold-text' : 'text-gsc-text-primary') : 'text-gsc-text-primary'
                            }`}>
                              {game.name}
                            </span>
                            <span className={`text-xs font-medium mt-0.5 ${isPremium ? 'text-gsc-gold-text' : 'text-gsc-text-muted'}`}>
                              {isPremium ? <span className="inline-flex items-center gap-1"><SvgEmoji name="star" size={12} /> Premium Game</span> : <span className="inline-flex items-center gap-1"><SvgEmoji name="gamepad" size={12} /> Basic Game</span>}
                            </span>
                          </div>

                          {/* ORDER BADGE ON RIGHT EDGE */}
                          {isSelected && (
                            <div
                              aria-hidden="true"
                              className={`gsc-motion-pop-in absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full font-mono gsc-tabular font-extrabold text-xs flex items-center justify-center border-2 shadow-md ${
                                isPremium
                                  ? 'bg-gsc-gold text-[#1c170e] border-amber-200'
                                  : 'bg-gsc-accent text-white border-indigo-300'
                              }`}
                            >
                              #{orderIndex + 1}
                            </div>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDismissedTooltipGame(null);
                            setOpenTooltipGame((prev) => (prev === game.name ? null : game.name));
                          }}
                          aria-label={`Game description for ${game.name}`}
                          aria-expanded={isPinnedOpen}
                          aria-controls={tooltipId}
                          className={`gsc-touch-target shrink-0 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                            isPinnedOpen
                              ? 'bg-gsc-accent-soft border-2 border-gsc-accent text-gsc-accent-text'
                              : 'gsc-interactive-card text-gsc-text-secondary hover:text-gsc-text-primary'
                          }`}
                        >
                          <SvgEmoji name="info" size={16} />
                        </button>
                      </div>

                      {/* KEYBOARD, FOCUS & TOUCH ACCESSIBLE TOOLTIP */}
                      <div
                        id={tooltipId}
                        role="tooltip"
                        className={`absolute z-30 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 max-w-[calc(100vw-2rem)] p-3 bg-gsc-surface border border-gsc-border-strong rounded-xl shadow-2xl transition-opacity duration-150 text-xs text-gsc-text-secondary leading-relaxed ${
                          isDismissed
                            ? 'opacity-0 pointer-events-none'
                            : isPinnedOpen
                              ? 'opacity-100 pointer-events-auto'
                              : 'opacity-0 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:pointer-events-auto group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:pointer-events-auto'
                        }`}
                      >
                        <div className="font-bold text-gsc-text-primary mb-1">{game.name}</div>
                        <p>{game.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* CENTER COLUMN: MATCH SUMMARY CONTROL HUB */}
              <div className="gsc-inset border-gsc-border-strong p-4 flex flex-col items-center justify-between text-center min-h-[340px] my-2 md:my-0 gap-3">
                <div className="w-full pb-2.5 border-b border-gsc-border-subtle">
                  <h3 className="text-xs font-bold tracking-wider text-gsc-text-secondary uppercase">
                    Match Summary
                  </h3>
                </div>

                {/* 3D INTERACTIVE BUZZER CORE (ABSORBS SELECTED ACTIVITIES ON LAUNCH) */}
                <SettingsStage3D
                  gameMode={gameMode}
                  selectedGames={selectedGames}
                  isAbsorbing={isLaunching}
                  onBuzzerClick={() => soundManager.playDynamicSfx('settings', 'mode_select', 0.7)}
                />

                {/* STATUS TELEMETRY */}
                <div className="w-full space-y-2">
                  <div className="bg-gsc-surface border border-gsc-border-subtle p-2 rounded-lg flex items-center justify-between px-3">
                    <span className="text-xs font-semibold text-gsc-text-muted">Status</span>
                    <div className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${
                        isLaunching
                          ? 'bg-gsc-accent-text'
                          : selectedGames.length > 0 ? 'bg-gsc-success-text' : 'bg-gsc-gold-text'
                      }`} />
                      <span className={`text-xs font-bold ${
                        isLaunching
                          ? 'text-gsc-accent-text'
                          : selectedGames.length > 0 ? 'text-gsc-success-text' : 'text-gsc-gold-text'
                      }`}>
                        {isLaunching ? 'Loading…' : selectedGames.length > 0 ? 'Ready' : 'Pending'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-gsc-surface border border-gsc-border-subtle p-2 rounded-lg flex items-center justify-between px-3">
                    <span className="text-xs font-semibold text-gsc-text-muted">Selected</span>
                    <span className="text-xs font-extrabold font-mono gsc-tabular text-gsc-text-primary">
                      {selectedGames.length} / {allGames.length}
                    </span>
                  </div>
                </div>

                {/* MATCH CENTRAL DECK ACTION BUTTONS */}
                <div className="w-full pt-2.5 border-t border-gsc-border-subtle space-y-2">
                  <button
                    type="button"
                    disabled={isLaunching}
                    onClick={handleStartGame}
                    className="gsc-btn-primary w-full py-3"
                  >
                    <span>{isLaunching ? 'Launching…' : 'Start Match'}</span>
                    <SvgEmoji name="rocket" size={16} />
                  </button>

                  <button
                    type="button"
                    disabled={isLaunching}
                    onClick={() => onNavigate('home')}
                    className="gsc-btn-secondary w-full py-2 text-xs"
                  >
                    <SvgEmoji name="back" size={14} />
                    <span>Main Menu</span>
                  </button>
                </div>
              </div>

              {/* RIGHT COLUMN: ODD GAMES */}
              <div className="space-y-3 flex flex-col justify-center">
                {allGames.filter((_, idx) => idx % 2 !== 0).map((game, rightIdx) => {
                  const originalIdx = rightIdx * 2 + 1;
                  const orderIndex = selectedGames.findIndex(g => g.name === game.name);
                  const isSelected = orderIndex !== -1;
                  const isPremium = game.plan === 'premium';
                  const isAvailable = isGameAvailableInMode(game, gameMode);
                  const tooltipId = `gsc-game-tooltip-${originalIdx}`;
                  const isPinnedOpen = openTooltipGame === game.name;
                  const isDismissed = dismissedTooltipGame === game.name;

                  return (
                    <div
                      key={originalIdx}
                      className="relative group/tooltip"
                      onMouseLeave={() => {
                        if (dismissedTooltipGame === game.name) setDismissedTooltipGame(null);
                      }}
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget)) {
                          if (dismissedTooltipGame === game.name) setDismissedTooltipGame(null);
                          if (openTooltipGame === game.name) setOpenTooltipGame(null);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.stopPropagation();
                          setOpenTooltipGame(null);
                          setDismissedTooltipGame(game.name);
                        }
                      }}
                    >
                      <div className="flex items-stretch gap-1.5 relative">
                        <button
                          type="button"
                          onClick={() => {
                            setDismissedTooltipGame(null);
                            setOpenTooltipGame((prev) => (prev === game.name ? null : game.name));
                          }}
                          aria-label={`Game description for ${game.name}`}
                          aria-expanded={isPinnedOpen}
                          aria-controls={tooltipId}
                          className={`gsc-touch-target shrink-0 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                            isPinnedOpen
                              ? 'bg-gsc-accent-soft border-2 border-gsc-accent text-gsc-accent-text'
                              : 'gsc-interactive-card text-gsc-text-secondary hover:text-gsc-text-primary'
                          }`}
                        >
                          <SvgEmoji name="info" size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleGameSelect(game)}
                          disabled={!isAvailable}
                          aria-pressed={isSelected}
                          aria-describedby={tooltipId}
                          className={`flex-1 min-h-[56px] p-4 rounded-xl flex items-center justify-between text-left transition-all duration-150 ease-gsc-out relative cursor-pointer active:scale-[0.99] ${
                            !isAvailable
                              ? 'bg-gsc-inset/50 border border-gsc-border-subtle opacity-45 cursor-not-allowed'
                              : isSelected
                                ? isPremium
                                  ? 'gsc-selected-premium border-2 -translate-x-1'
                                  : 'gsc-selected-basic border-2 -translate-x-1'
                                : 'gsc-interactive-card'
                          }`}
                        >
                          {/* ORDER BADGE ON LEFT EDGE */}
                          {isSelected && (
                            <div
                              aria-hidden="true"
                              className={`gsc-motion-pop-in absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-7 h-7 rounded-full font-mono gsc-tabular font-extrabold text-xs flex items-center justify-center border-2 shadow-md ${
                                isPremium
                                  ? 'bg-gsc-gold text-[#1c170e] border-amber-200'
                                  : 'bg-gsc-accent text-white border-indigo-300'
                              }`}
                            >
                              #{orderIndex + 1}
                            </div>
                          )}

                          <div className="flex flex-col pl-4">
                            <span className={`text-sm font-bold ${
                              !isAvailable
                                ? 'text-gsc-text-muted line-through'
                                : isSelected ? (isPremium ? 'text-gsc-gold-text' : 'text-gsc-text-primary') : 'text-gsc-text-primary'
                            }`}>
                              {game.name}
                            </span>
                            <span className={`text-xs font-medium mt-0.5 ${isPremium ? 'text-gsc-gold-text' : 'text-gsc-text-muted'}`}>
                              {isPremium ? <span className="inline-flex items-center gap-1"><SvgEmoji name="star" size={12} /> Premium Game</span> : <span className="inline-flex items-center gap-1"><SvgEmoji name="gamepad" size={12} /> Basic Game</span>}
                            </span>
                          </div>
                        </button>
                      </div>

                      {/* KEYBOARD, FOCUS & TOUCH ACCESSIBLE TOOLTIP */}
                      <div
                        id={tooltipId}
                        role="tooltip"
                        className={`absolute z-30 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 max-w-[calc(100vw-2rem)] p-3 bg-gsc-surface border border-gsc-border-strong rounded-xl shadow-2xl transition-opacity duration-150 text-xs text-gsc-text-secondary leading-relaxed ${
                          isDismissed
                            ? 'opacity-0 pointer-events-none'
                            : isPinnedOpen
                              ? 'opacity-100 pointer-events-auto'
                              : 'opacity-0 pointer-events-none group-hover/tooltip:opacity-100 group-hover/tooltip:pointer-events-auto group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:pointer-events-auto'
                        }`}
                      >
                        <div className="font-bold text-gsc-text-primary mb-1">{game.name}</div>
                        <p>{game.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          </section>

          {/* C) Dynamic Score Presets Toolkit */}
          <section className="gsc-card p-6">
            <div className="flex justify-between items-center mb-2 gap-3">
              <h2 className="text-sm font-bold tracking-wide text-gsc-accent-text uppercase font-mono gsc-tabular">
                C) Score Presets ({scorePresets.length} / 8)
              </h2>
              <button
                type="button"
                onClick={handleAddScorePreset}
                disabled={scorePresets.length >= 8}
                className="gsc-btn-secondary py-1.5 px-3 text-xs"
              >
                + Add Button
              </button>
            </div>
            <p className="text-gsc-text-secondary text-sm mb-4">Quick point values you can add (+) or subtract (−) with a single click during the match (2–8 buttons).</p>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {scorePresets.map((preset, index) => (
                <div key={preset.id} className="flex flex-col gap-1.5 p-3 gsc-inset relative group">
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor={`gsc-score-preset-${preset.id}`}
                      className="text-xs text-gsc-text-muted font-semibold font-mono gsc-tabular"
                    >
                      Preset #{index + 1}
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemoveScorePreset(preset.id)}
                      disabled={scorePresets.length <= 2}
                      className="gsc-touch-target -mr-2 -mt-2 rounded-lg text-gsc-text-muted hover:text-gsc-danger-text text-xs font-bold transition-colors disabled:opacity-0 disabled:pointer-events-none cursor-pointer inline-flex items-center justify-center"
                      title="Remove button"
                      aria-label={`Remove preset ${index + 1}`}
                    >
                      <span aria-hidden="true">✕</span>
                    </button>
                  </div>
                  <input 
                    id={`gsc-score-preset-${preset.id}`}
                    type="text" 
                    value={preset.value} 
                    onChange={(e) => handleScoreValueChange(preset.id, e.target.value)} 
                    onBlur={handleSortScorePresets}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleSortScorePresets();
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder="e.g. 50" 
                    className="gsc-input text-center font-mono font-extrabold gsc-tabular text-base py-2" 
                  />
                </div>
              ))}
            </div>
          </section>

        </div>

      </div>
    );
  }