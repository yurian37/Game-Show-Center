import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import Modal from './Modal';
import SvgEmoji from './SvgEmoji';
import GameArenaDriver from './games/GameArenaDriver';
import soundManager from '../services/soundManager';
import ChanceLauncher from './chance/ChanceLauncher';
import {
  STAGE_AUDIO_TARGETS,
  STAGE_PHASES,
  STAGE_THEMES,
  buildAudienceStageUrl,
  createHostChannel,
  createStageSessionId,
} from '../services/stageSync';

const CinematicGameTransition = lazy(() => import('./cinematic/CinematicGameTransition'));
import {
  generateInitialsAvatarDataUrl,
  resolveParticipantAvatar
} from '../utils/avatarGenerator';
import {
  normalizeAndSortScorePresets,
  parseScorePresetNumber
} from '../utils/scorePresets';

const AUDIO_TARGET_OPTIONS = [
  { id: STAGE_AUDIO_TARGETS.AUDIENCE, label: 'Audience Only' },
  { id: STAGE_AUDIO_TARGETS.HOST, label: 'Host Only' },
  { id: STAGE_AUDIO_TARGETS.BOTH, label: 'Both' },
];

export default function ArenaStage({ matchData, theme = STAGE_THEMES.DARK, onNavigate }) {
  const [sessionId] = useState(() => createStageSessionId());
  const audienceStageUrl = useMemo(() => buildAudienceStageUrl(sessionId), [sessionId]);

  const [isAudienceConnected, setIsAudienceConnected] = useState(false);
  const [hasAudienceEverConnected, setHasAudienceEverConnected] = useState(false);
  const [audioTarget, setAudioTarget] = useState(STAGE_AUDIO_TARGETS.AUDIENCE);
  const [urlCopied, setUrlCopied] = useState(false);

  const [currentGameIndex, setCurrentGameIndex] = useState(0);
  const [gameTransition, setGameTransition] = useState(null);
  const [activeChanceOverlay, setActiveChanceOverlay] = useState(null);
  const [activeGamePublicState, setActiveGamePublicState] = useState(null);
  const [hostSecret, setHostSecret] = useState(null);
  const [secretVisibilityOverride, setSecretVisibilityOverride] = useState(null);

  const [scoreFx, setScoreFx] = useState({});
  const prevLeaderIdRef = useRef(null);
  const fxTimersRef = useRef({});
  const copyTimerRef = useRef(null);
  const hostChannelRef = useRef(null);

  const resolvedTheme = theme === STAGE_THEMES.LIGHT ? STAGE_THEMES.LIGHT : STAGE_THEMES.DARK;
  const selectedGames = useMemo(
    () => (Array.isArray(matchData?.selectedGames) ? matchData.selectedGames : []),
    [matchData]
  );
  const gameMode = matchData?.gameMode || '1vs1';
  const profiles = useMemo(
    () => (Array.isArray(matchData?.profiles) ? matchData.profiles : []),
    [matchData]
  );
  const activeGame = selectedGames[currentGameIndex] || null;

  // Presets de puntaje configurados en Settings, siempre ordenados de menor a mayor (2 a 8 botones)
  const rawScorePresets =
    Array.isArray(matchData?.scorePresets) && matchData.scorePresets.length > 0
      ? matchData.scorePresets
      : matchData?.initialPlayers?.scorePresets;
  const scoreButtons = normalizeAndSortScorePresets(rawScorePresets);

  // Estado para los puntajes de los competidores { [profileId]: number }
  const [scores, setScores] = useState(() => {
    const initialScores = {};
    if (Array.isArray(profiles)) {
      profiles.forEach(p => {
        if (p && p.id) {
          initialScores[p.id] = 0;
        }
      });
    }
    return initialScores;
  });

  // Competidor seleccionado para ajustar puntos
  const [selectedProfileId, setSelectedProfileId] = useState(() => {
    return (Array.isArray(profiles) && profiles[0]?.id) ? profiles[0].id : null;
  });

  // Determine current leader(s) for the floating crown spell
  const leaderIds = useMemo(() => {
    const scoreValues = profiles.map(p => scores[p.id] || 0);
    const highestScore = scoreValues.length > 0 ? Math.max(...scoreValues) : 0;
    return highestScore > 0
      ? profiles.filter(p => (scores[p.id] || 0) === highestScore).map(p => p.id)
      : [];
  }, [profiles, scores]);

  // 1. Open Host BroadcastChannel + localStorage sync engine on mount
  useEffect(() => {
    const channel = createHostChannel(sessionId, {
      onAudienceConnect: () => {
        setHasAudienceEverConnected(true);
        setIsAudienceConnected(true);
      },
      onAudienceDisconnect: () => {
        setIsAudienceConnected(false);
      },
    });
    hostChannelRef.current = channel;

    return () => {
      channel.close();
      hostChannelRef.current = null;
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      soundManager.configureStageAudio({
        role: 'host',
        audienceConnected: false,
        sfxForwarder: null,
      });
    };
  }, [sessionId]);

  // 2. Keep soundManager synchronized with audioTarget & Audience connection status
  useEffect(() => {
    soundManager.configureStageAudio({
      role: 'host',
      audioTarget,
      audienceConnected: isAudienceConnected,
      sfxForwarder: (sfxPayload) => {
        hostChannelRef.current?.emitSfx(sfxPayload);
      },
    });
  }, [audioTarget, isAudienceConnected]);

  // 3. Publish sanitized public Arena state snapshot to Screen 2 whenever public state changes
  useEffect(() => {
    hostChannelRef.current?.publishState({
      phase: STAGE_PHASES.ARENA,
      theme: resolvedTheme,
      audioTarget,
      gameMode,
      profiles,
      scores,
      scoreFx,
      leaderIds,
      currentGameIndex,
      selectedGames,
      activeGamePublicState,
      gameTransition,
      activeChanceOverlay,
      winnerPayload: null,
    });
  }, [
    resolvedTheme,
    audioTarget,
    gameMode,
    profiles,
    scores,
    scoreFx,
    leaderIds,
    currentGameIndex,
    selectedGames,
    activeGamePublicState,
    gameTransition,
    activeChanceOverlay,
  ]);

  // Stop any playing sound / song whenever switching minigames or unmounting
  useEffect(() => {
    soundManager.stopAll();
    const timers = fxTimersRef.current;
    return () => {
      soundManager.stopAll();
      Object.values(timers).forEach(clearTimeout);
    };
  }, [currentGameIndex]);

  const handleGameSyncState = useCallback((payload) => {
    if (!payload || typeof payload !== 'object') return;
    if ('publicState' in payload) {
      setActiveGamePublicState(payload.publicState ?? null);
    }
    if ('hostSecret' in payload) {
      setHostSecret(payload.hostSecret ?? null);
    }
  }, []);

  const handleCopyAudienceUrl = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(audienceStageUrl);
      } else {
        const tempInput = document.createElement('textarea');
        tempInput.value = audienceStageUrl;
        tempInput.setAttribute('readonly', '');
        tempInput.style.position = 'absolute';
        tempInput.style.left = '-9999px';
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }
      setUrlCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setUrlCopied(false), 2200);
    } catch {
      setUrlCopied(false);
    }
  };

  const triggerGameTransition = (targetIndex) => {
    if (
      targetIndex < 0 ||
      targetIndex >= selectedGames.length ||
      targetIndex === currentGameIndex
    ) {
      return;
    }
    const targetGame = selectedGames[targetIndex];
    soundManager.stopAll();
    soundManager.playDynamicSfx('arena', 'game_switch', 0.75);
    setGameTransition({
      id: Date.now(),
      targetIndex,
      index: targetIndex,
      total: selectedGames.length,
      gameName: targetGame?.name || `Activity ${targetIndex + 1}`,
      plan: targetGame?.plan || 'basic'
    });
  };

  const handleNextGame = () => {
    if (currentGameIndex < selectedGames.length - 1) {
      triggerGameTransition(currentGameIndex + 1);
    }
  };

  const handlePrevGame = () => {
    if (currentGameIndex > 0) {
      triggerGameTransition(currentGameIndex - 1);
    }
  };

  const handleSelectGameIndex = (idx) => {
    triggerGameTransition(idx);
  };

  const handleAdjustScore = (profileId, valStr) => {
    const val = parseScorePresetNumber(valStr) ?? 0;
    const nextScores = {
      ...scores,
      [profileId]: (scores[profileId] || 0) + val
    };
    setScores(nextScores);

    // Trigger floating delta pill + spring/wiggle feedback on the competitor card
    const nonce = Date.now();
    setScoreFx(prev => ({ ...prev, [profileId]: { delta: val, nonce } }));
    if (fxTimersRef.current[profileId]) {
      clearTimeout(fxTimersRef.current[profileId]);
    }
    fxTimersRef.current[profileId] = setTimeout(() => {
      setScoreFx(prev => {
        if (prev[profileId]?.nonce !== nonce) return prev;
        const copy = { ...prev };
        delete copy[profileId];
        return copy;
      });
    }, 980);

    // Check for lead takeover spell
    const nextMax = Math.max(...profiles.map(p => nextScores[p.id] || 0), 0);
    const nextLeaders = nextMax > 0
      ? profiles.filter(p => (nextScores[p.id] || 0) === nextMax).map(p => p.id)
      : [];
    const newSoloLeader = nextLeaders.length === 1 ? nextLeaders[0] : null;
    const isTakeover = newSoloLeader && prevLeaderIdRef.current && newSoloLeader !== prevLeaderIdRef.current;

    if (newSoloLeader) {
      prevLeaderIdRef.current = newSoloLeader;
    }

    if (isTakeover && soundManager.playDynamicSfx('arena', 'lead_change', 0.9)) {
      return;
    }

    if (val > 0) {
      soundManager.playDynamicSfx('arena', 'score_up', 0.85);
    } else if (val < 0) {
      soundManager.playDynamicSfx('arena', 'score_down', 0.85);
    }
  };

  const handleResetScore = (profileId) => {
    setScores(prev => ({
      ...prev,
      [profileId]: 0
    }));
  };

  const [showEndMatchModal, setShowEndMatchModal] = useState(false);

  const handleEndMatch = () => {
    soundManager.stopAll();

    const finalWinnerPayload = {
      profiles,
      scores,
      gameMode,
      selectedGames,
    };

    // Emit phase: 'winner' to Screen 2 and persist snapshot in localStorage so Screen 2 keeps the Podium
    hostChannelRef.current?.publishState({
      phase: STAGE_PHASES.WINNER,
      theme: resolvedTheme,
      audioTarget,
      gameMode,
      profiles,
      scores,
      scoreFx: {},
      leaderIds,
      currentGameIndex,
      selectedGames,
      activeGamePublicState: null,
      gameTransition: null,
      activeChanceOverlay: null,
      winnerPayload: finalWinnerPayload,
    });

    hostChannelRef.current?.close({
      preserveSnapshot: true,
      notifyHostClosed: false,
    });

    const usedDualScreen = isAudienceConnected || hasAudienceEverConnected;
    if (usedDualScreen) {
      onNavigate('home', {
        matchCompleted: true,
        profiles,
        scores,
        gameMode,
        selectedGames,
      });
    } else {
      // Preserve single-screen mode intact when Host never opened Screen 2
      onNavigate('winner', {
        ...matchData,
        profiles,
        scores,
        gameMode,
        selectedGames,
      });
    }
  };

  const activeProfile = profiles.find(p => p.id === selectedProfileId) || profiles[0] || null;
  const isSecretVisible =
    secretVisibilityOverride !== null ? secretVisibilityOverride : isAudienceConnected;
  const hasHostSecretContent = Boolean(
    hostSecret &&
      (hostSecret.title ||
        hostSecret.answer ||
        hostSecret.hint ||
        (Array.isArray(hostSecret.details) ? hostSecret.details.length > 0 : hostSecret.details))
  );

  return (
    <div className="w-full max-w-6xl gsc-panel p-6 md:p-8 flex flex-col animate-fadeIn text-gsc-text-primary relative">

      {/* COMPACT PRESENTER DECK BAR (DUAL SCREEN) */}
      <section
        aria-label="Presenter Deck"
        className="mb-5 gsc-card border-gsc-border-strong p-3.5 sm:p-4 flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gsc-accent-text inline-flex items-center gap-1.5">
              <SvgEmoji name="desktop" size={14} /> Presenter Deck
            </span>

            {/* SCREEN 2 CONNECTION STATUS */}
            <span
              role="status"
              className={`text-xs font-bold px-2.5 py-1 rounded-full border inline-flex items-center gap-1.5 ${
                isAudienceConnected
                  ? 'bg-gsc-success-soft border-emerald-500/40 text-gsc-success-text'
                  : 'bg-gsc-gold-soft border-amber-500/40 text-gsc-gold-text'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isAudienceConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              {isAudienceConnected ? 'Audience Connected' : 'Waiting for Screen'}
            </span>
          </div>

          {/* SFX AUDIO TARGET SELECTOR */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-gsc-text-muted uppercase font-mono inline-flex items-center gap-1 mr-1">
              <SvgEmoji name="speaker" size={13} /> SFX Audio:
            </span>
            <div
              role="group"
              aria-label="SFX audio output target"
              className="inline-flex rounded-xl bg-gsc-inset p-1 border border-gsc-border-subtle gap-1"
            >
              {AUDIO_TARGET_OPTIONS.map((opt) => {
                const isActive = audioTarget === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setAudioTarget(opt.id)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-gsc-accent text-white shadow-xs'
                        : 'text-gsc-text-secondary hover:text-gsc-text-primary hover:bg-gsc-interactive'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* URL DE PANTALLA DEL PÚBLICO + BOTONES COPIAR / ABRIR */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
          <div
            className="gsc-inset px-3 py-2 flex-1 min-w-0 flex items-center gap-2 text-xs font-mono text-gsc-text-secondary overflow-hidden"
            title={audienceStageUrl}
          >
            <SvgEmoji name="link" size={13} className="shrink-0 text-gsc-accent-text" />
            <span className="truncate select-all">{audienceStageUrl}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyAudienceUrl}
              className="gsc-btn-secondary py-2 px-3.5 text-xs flex-1 sm:flex-initial"
            >
              <SvgEmoji name={urlCopied ? 'check-circle' : 'clipboard'} size={14} />
              <span>{urlCopied ? 'URL Copied!' : 'Copy URL'}</span>
            </button>

            <a
              href={audienceStageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="gsc-btn-primary py-2 px-4 text-xs flex-1 sm:flex-initial no-underline"
            >
              <SvgEmoji name="desktop" size={14} />
              <span>Open Audience Screen</span>
            </a>
          </div>
        </div>
      </section>

      {/* HEADER DE LA ARENA */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 border-b border-gsc-border-subtle pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="text-xs font-bold text-gsc-accent-text bg-indigo-500/10 px-2.5 py-0.5 rounded-md border border-indigo-500/30 inline-flex items-center gap-1.5">
              <SvgEmoji name="circle-dot" size={12} /> Live Arena
            </span>
            <span className="text-xs font-semibold font-mono uppercase text-gsc-text-secondary bg-gsc-inset px-2.5 py-0.5 rounded-md border border-gsc-border-subtle">
              Mode: {gameMode}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex flex-wrap items-center gap-3 text-gsc-text-primary">
            <span>{activeGame ? activeGame.name : 'Game Show Stage'}</span>
            <span className="text-xs font-bold font-mono gsc-tabular text-gsc-text-secondary bg-gsc-elevated px-3 py-1 rounded-lg border border-gsc-border-subtle">
              Game {currentGameIndex + 1} of {selectedGames.length}
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <ChanceLauncher
            profiles={profiles}
            onChanceOverlayChange={setActiveChanceOverlay}
          />
          <button
            type="button"
            onClick={() => setShowEndMatchModal(true)}
            className="gsc-btn-gold py-2 px-4 text-xs"
          >
            <SvgEmoji name="flag" size={15} /> End Match
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="gsc-btn-secondary py-2 px-3.5 text-xs"
          >
            <SvgEmoji name="gear" size={15} /> Match Settings
          </button>
        </div>
      </div>

      {/* BENCH DE PARTICIPANTES (PUNTAJES SIEMPRE VISIBLES) */}
      <section className="mb-6" aria-label="Competitors scoreboard">
        <div className="flex flex-wrap justify-between items-center mb-3 gap-2">
          <h2 className="text-xs font-bold text-gsc-text-secondary uppercase tracking-wider font-mono gsc-tabular">
            Competitors ({profiles.length}) · <span className="font-sans font-medium normal-case tracking-normal text-gsc-text-muted">Select a competitor to adjust scores</span>
          </h2>
          {activeProfile && (
            <span className="text-xs font-bold font-mono gsc-tabular text-gsc-gold-text bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/30">
              Active: {activeProfile.name} ({scores[activeProfile.id] || 0} pts)
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-3 pt-2">
          {profiles.map((p, idx) => {
            const isSelected = p.id === selectedProfileId;
            const currentScore = scores[p.id] || 0;
            const isLeader = leaderIds.includes(p.id);
            const fx = scoreFx[p.id];
            const motionClass = fx
              ? (fx.delta >= 0 ? 'gsc-motion-spring-pop' : 'gsc-motion-wiggle')
              : '';

            return (
              <button
                type="button"
                key={p.id || idx}
                aria-pressed={isSelected}
                onClick={() => setSelectedProfileId(p.id)}
                className={`cursor-pointer p-3 rounded-xl flex flex-col items-center gap-2 text-center transition-all duration-150 ease-gsc-out relative active:scale-[0.98] ${motionClass} ${
                  isLeader ? 'gsc-spell-shimmer' : ''
                } ${
                  isSelected
                    ? 'bg-gsc-interactive border-2 border-gsc-accent ring-2 ring-gsc-accent/35 shadow-md'
                    : isLeader
                      ? 'gsc-interactive-card border-gsc-gold hover:border-gsc-accent'
                      : 'gsc-interactive-card'
                }`}
              >
                {/* FLOATING LEADER CROWN SPELL */}
                {isLeader && (
                  <span
                    className="gsc-spell-crown-pop absolute -top-3 left-1/2 z-20 bg-gsc-gold text-[#1c170e] px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-md border border-amber-200 inline-flex items-center gap-1 whitespace-nowrap"
                    title="Current Arena Leader"
                  >
                    <SvgEmoji name="crown" size={11} /> Lead
                  </span>
                )}

                {/* FLOATING SCORE DELTA POP SPELL (+20 / -10) */}
                {fx && (
                  <span
                    key={fx.nonce}
                    className={`gsc-spell-float-delta absolute top-2 left-1/2 z-30 px-2.5 py-0.5 rounded-full font-mono font-extrabold text-xs gsc-tabular shadow-lg border ${
                      fx.delta >= 0
                        ? 'bg-gsc-success text-white border-emerald-300'
                        : 'bg-gsc-danger text-white border-rose-300'
                    }`}
                  >
                    {fx.delta >= 0 ? `+${fx.delta}` : fx.delta}
                  </span>
                )}

                {/* FOTO DE PERFIL */}
                <div className="w-14 h-14 rounded-lg bg-gsc-surface border border-gsc-border-subtle overflow-hidden relative flex items-center justify-center">
                  <img
                    src={resolveParticipantAvatar(p, p.name, idx)}
                    alt={p.name}
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = generateInitialsAvatarDataUrl(p.name, idx); }}
                  />
                  {isSelected && (
                    <span className="absolute top-0 right-0 w-3 h-3 bg-gsc-accent rounded-bl-md" />
                  )}
                </div>

                <span className="text-xs font-bold text-gsc-text-primary truncate w-full" title={p.name}>
                  {p.name}
                </span>

                {/* COMPETITOR SCORE BADGE */}
                <div className={`w-full py-1 px-2 rounded-lg text-xs font-extrabold font-mono gsc-tabular border ${
                  currentScore > 0
                    ? 'gsc-score-pos'
                    : currentScore < 0
                      ? 'gsc-score-neg'
                      : 'bg-gsc-surface text-gsc-text-secondary border-gsc-border-subtle'
                }`}>
                  <span className="inline-flex items-center justify-center gap-1"><SvgEmoji name="trophy" size={12} /> {currentScore} pts</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ACTIVE COMPETITOR SCORE CONTROLS */}
      {activeProfile && (
        <section className="mb-6 gsc-card border-gsc-border-strong p-5 animate-fadeIn">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4 border-b border-gsc-border-subtle pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gsc-inset border border-gsc-border-strong overflow-hidden shrink-0">
                {(() => {
                  const activeIdx = Math.max(0, profiles.findIndex(p => p.id === activeProfile.id));
                  return (
                    <img
                      src={resolveParticipantAvatar(activeProfile, activeProfile.name, activeIdx)}
                      alt={activeProfile.name}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = generateInitialsAvatarDataUrl(activeProfile.name, activeIdx); }}
                    />
                  );
                })()}
              </div>
              <div>
                <span className="text-xs font-semibold text-gsc-text-muted block">Selected Competitor</span>
                <h3 className="text-lg font-extrabold text-gsc-text-primary flex flex-wrap items-center gap-2.5">
                  <span>{activeProfile.name}</span>
                  <span className="text-sm font-mono font-extrabold gsc-tabular text-gsc-gold-text bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                    {scores[activeProfile.id] || 0} pts
                  </span>
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleResetScore(activeProfile.id)}
              className="gsc-btn-secondary py-2 px-3.5 text-xs hover:text-gsc-danger-text hover:border-rose-500/40"
            >
              Reset Points (0)
            </button>
          </div>

          {/* DYNAMIC SCORE ACTION BUTTONS (SORTED LOWEST TO HIGHEST) */}
          <div>
            <span className="block text-xs font-bold text-gsc-text-secondary uppercase tracking-wider mb-3">
              <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lightning" size={14} /> Quick Score Adjuster</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {scoreButtons.map((btn, idx) => {
                const valNum = parseScorePresetNumber(btn) ?? 0;
                const isPositive = valNum >= 0;
                const formattedLabel = isPositive ? `+${valNum}` : `${valNum}`;

                return (
                  <button
                    type="button"
                    key={btn.id ?? idx}
                    onClick={() => handleAdjustScore(activeProfile.id, btn.value)}
                    className={`py-3 px-4 rounded-xl font-extrabold text-base md:text-lg flex flex-col items-center justify-center gap-0.5 ${
                      isPositive ? 'gsc-btn-success' : 'gsc-btn-danger'
                    }`}
                  >
                    <span className="font-mono gsc-tabular">{formattedLabel} pts</span>
                    <span className="text-xs font-semibold opacity-95">
                      {isPositive ? 'Add Score' : 'Deduct Score'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* HOST-ONLY SECRET GUIDE BOX (NEVER SENT TO SCREEN 2) */}
      <section
        aria-label="Host Answer Guide"
        className="mb-6 gsc-card border-amber-500/40 p-4 flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gsc-gold-text inline-flex items-center gap-1.5">
              <SvgEmoji name="key" size={14} /> Host Answer Guide
            </span>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-gsc-gold-soft border border-amber-500/35 text-gsc-gold-text inline-flex items-center gap-1">
              <SvgEmoji name="lock" size={11} /> Host only — hidden from audience
            </span>
          </div>

          {hasHostSecretContent && (
            <button
              type="button"
              onClick={() => setSecretVisibilityOverride(!isSecretVisible)}
              className="gsc-btn-secondary py-1 px-2.5 !min-h-[32px] text-xs"
            >
              <SvgEmoji name={isSecretVisible ? 'eye-off' : 'eye'} size={13} />
              <span>{isSecretVisible ? 'Hide' : 'Show'}</span>
            </button>
          )}
        </div>

        {hasHostSecretContent ? (
          !isSecretVisible ? (
            <p className="text-xs text-gsc-text-muted italic">
              {isAudienceConnected
                ? 'Answer temporarily hidden in this deck. Click "Show" to view it.'
                : 'Automatically hidden in single-screen mode to prevent spoilers. Connect the Audience Screen or click "Show".'}
            </p>
          ) : (
            <div className="gsc-inset p-3.5 flex flex-col gap-2 text-left animate-fadeIn">
              {hostSecret.title && (
                <div className="text-xs font-bold uppercase tracking-wider text-gsc-text-secondary">
                  {hostSecret.title}
                </div>
              )}
              {hostSecret.answer && (
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-xs font-semibold text-gsc-text-muted">Answer:</span>
                  <strong className="text-sm sm:text-base font-extrabold font-mono text-gsc-gold-text bg-gsc-gold-soft px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                    {hostSecret.answer}
                  </strong>
                </div>
              )}
              {hostSecret.hint && (
                <div className="text-xs text-gsc-text-secondary">
                  <span className="font-bold text-gsc-text-primary">Hint: </span>
                  <span>{hostSecret.hint}</span>
                </div>
              )}
              {hostSecret.details && (
                <div className="text-xs text-gsc-text-secondary">
                  {Array.isArray(hostSecret.details) ? (
                    <ul className="list-disc list-inside space-y-0.5">
                      {hostSecret.details.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <span>{hostSecret.details}</span>
                  )}
                </div>
              )}
            </div>
          )
        ) : (
          <p className="text-xs text-gsc-text-muted">
            Whenever the active game reports a secret answer, word, or hint, it will appear here exclusively for the host.
          </p>
        )}
      </section>

      {/* VISTA STAGE DEL MINIJUEGO ACTIVO */}
      <section className="gsc-inset p-6 md:p-8 min-h-[400px] flex flex-col items-center justify-center text-center relative overflow-hidden">
        {/* BARRA NAVEGACIÓN ENTRE MINIJUEGOS (SIEMPRE VISIBLE) */}
        {selectedGames.length > 0 && (
          <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 pb-4 border-b border-gsc-border-subtle z-10">
            <button
              type="button"
              disabled={currentGameIndex === 0}
              onClick={handlePrevGame}
              className="gsc-btn-secondary py-2 px-3.5 text-xs"
            >
              ← Previous Game
            </button>

            {/* DIRECT MINIGAME SELECTOR PILLS */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {selectedGames.map((g, idx) => (
                <button
                  type="button"
                  key={idx}
                  aria-current={idx === currentGameIndex ? 'step' : undefined}
                  onClick={() => handleSelectGameIndex(idx)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-bold font-mono gsc-tabular transition-all duration-150 ease-gsc-out cursor-pointer ${
                    idx === currentGameIndex
                      ? 'bg-gsc-accent border-2 border-indigo-400 text-white shadow-sm'
                      : 'gsc-interactive-card text-gsc-text-primary'
                  }`}
                >
                  {idx + 1}. <span className="font-sans">{g.name}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={currentGameIndex === selectedGames.length - 1}
              onClick={handleNextGame}
              className="gsc-btn-primary py-2 px-3.5 text-xs"
            >
              Next Game →
            </button>
          </div>
        )}

        {/* CONTENIDO DEL MINIJUEGO ACTIVO (CONECTADO VÍA DRIVER MODULAR) */}
        <div className="w-full z-10">
          <GameArenaDriver
            activeGame={activeGame}
            profiles={profiles}
            matchData={matchData}
            viewRole="host"
            isAudienceConnected={isAudienceConnected}
            syncedPublicState={activeGamePublicState}
            onSyncState={handleGameSyncState}
            onSelectWinner={(winnerComp) => {
              if (winnerComp && winnerComp.id) {
                setSelectedProfileId(winnerComp.id);
              }
            }}
          />
        </div>

        {/* CORTINILLA CINEMÁTICA DE CAMBIO DE JUEGO (GSAP 3.12+) */}
        {gameTransition && (
          <Suspense fallback={null}>
            <CinematicGameTransition
              transition={gameTransition}
              onMidpoint={() => {
                if (gameTransition) {
                  setActiveGamePublicState(null);
                  setHostSecret(null);
                  setCurrentGameIndex(gameTransition.targetIndex);
                }
              }}
              onComplete={() => {
                setGameTransition(null);
              }}
            />
          </Suspense>
        )}
      </section>

      {/* CONFIRM END MATCH MODAL OVERLAY */}
      <Modal
        isOpen={showEndMatchModal}
        onClose={() => setShowEndMatchModal(false)}
        ariaLabelledBy="end-match-title"
        ariaDescribedBy="end-match-desc"
        panelClassName="gsc-panel border-gsc-border-strong p-6 w-full max-w-sm shadow-2xl flex flex-col items-center text-center gap-5"
      >
        <div className="w-14 h-14 rounded-xl bg-gsc-elevated border border-gsc-border-subtle flex items-center justify-center">
          <SvgEmoji name="trophy" size={30} />
        </div>
        <div>
          <h3 id="end-match-title" className="text-xl font-extrabold text-gsc-text-primary">
            End Match?
          </h3>
          <p id="end-match-desc" className="text-sm text-gsc-text-secondary mt-2 leading-relaxed">
            {isAudienceConnected || hasAudienceEverConnected
              ? 'The Championship Podium will be displayed on the Audience Screen and this Host Deck will return to the Main Menu.'
              : 'Are you sure you want to finish the match and declare the final champion?'}
          </p>
        </div>
        <div className="flex gap-3 justify-center w-full">
          <button
            type="button"
            onClick={() => setShowEndMatchModal(false)}
            className="gsc-btn-secondary flex-1 py-2.5 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              setShowEndMatchModal(false);
              handleEndMatch();
            }}
            className="gsc-btn-primary flex-1 py-2.5 text-xs"
          >
            Yes, End Match
          </button>
        </div>
      </Modal>

    </div>
  );
}
