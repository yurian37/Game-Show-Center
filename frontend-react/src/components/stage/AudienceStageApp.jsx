import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import SvgEmoji from '../SvgEmoji';
import GameArenaDriver from '../games/GameArenaDriver';
import soundManager from '../../services/soundManager';
import {
  STAGE_PHASES,
  STAGE_THEMES,
  createAudienceChannel,
  createInitialStageState,
  parseStageQueryParams,
  readStoredStageState,
} from '../../services/stageSync';
import {
  generateInitialsAvatarDataUrl,
  resolveParticipantAvatar,
} from '../../utils/avatarGenerator';

const WinnerStage = lazy(() => import('../WinnerStage'));
const CinematicGameTransition = lazy(() => import('../cinematic/CinematicGameTransition'));
const ArenaRouletteModal = lazy(() => import('../ArenaRouletteModal'));
const ArenaDiceModal = lazy(() => import('../chance/ArenaDiceModal'));
const ArenaCoinFlipModal = lazy(() => import('../chance/ArenaCoinFlipModal'));
const ArenaMagic8BallModal = lazy(() => import('../chance/ArenaMagic8BallModal'));
const ArenaMysteryBoxesModal = lazy(() => import('../chance/ArenaMysteryBoxesModal'));

const LOGO_URL = `${import.meta.env.BASE_URL}logo.webp`;

const PHASE_TITLES = {
  [STAGE_PHASES.WAITING]: 'Audience Screen · Waiting | Game Show Center',
  [STAGE_PHASES.ARENA]: 'Live Audience Stage | Game Show Center',
  [STAGE_PHASES.WINNER]: 'Championship Podium | Game Show Center',
  [STAGE_PHASES.CLOSED]: 'Session Ended | Game Show Center',
};

function StageLoadingSpinner({ label = 'Loading Stage…' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full max-w-2xl gsc-panel p-10 flex flex-col items-center justify-center gap-3 text-gsc-text-secondary animate-fadeIn"
    >
      <div className="w-9 h-9 rounded-full border-2 border-gsc-border-strong border-t-gsc-accent animate-spin" />
      <span className="text-xs font-semibold tracking-wide uppercase font-mono">{label}</span>
    </div>
  );
}

export default function AudienceStageApp({ sessionId: sessionIdProp }) {
  const resolvedSessionId =
    typeof sessionIdProp === 'string' && sessionIdProp.trim()
      ? sessionIdProp.trim()
      : parseStageQueryParams().sessionId;

  const [stageState, setStageState] = useState(() => {
    if (resolvedSessionId) {
      const stored = readStoredStageState(resolvedSessionId);
      if (stored) return stored;
    }
    return createInitialStageState();
  });

  const [isHostConnected, setIsHostConnected] = useState(false);
  const [activeTransition, setActiveTransition] = useState(null);
  const [closeBlockedNotice, setCloseBlockedNotice] = useState(false);
  const lastTransitionIdRef = useRef(stageState.gameTransition?.id ?? null);

  // Keep data-theme and .dark synchronized on <html> whenever state or host theme updates
  useEffect(() => {
    const activeTheme =
      stageState.theme === STAGE_THEMES.LIGHT ? STAGE_THEMES.LIGHT : STAGE_THEMES.DARK;
    document.documentElement.setAttribute('data-theme', activeTheme);
    document.documentElement.classList.toggle('dark', activeTheme === STAGE_THEMES.DARK);
  }, [stageState.theme]);

  // Also follow global gsc_theme changes in localStorage while in waiting mode
  useEffect(() => {
    const handleGlobalThemeStorage = (event) => {
      if (event.key !== 'gsc_theme' || !event.newValue) return;
      const nextTheme =
        event.newValue === STAGE_THEMES.LIGHT ? STAGE_THEMES.LIGHT : STAGE_THEMES.DARK;
      setStageState((prev) => (prev.theme === nextTheme ? prev : { ...prev, theme: nextTheme }));
    };
    window.addEventListener('storage', handleGlobalThemeStorage);
    return () => window.removeEventListener('storage', handleGlobalThemeStorage);
  }, []);

  // Configure soundManager for Audience projector role and live audioTarget routing
  useEffect(() => {
    soundManager.configureStageAudio({
      role: 'audience',
      audioTarget: stageState.audioTarget,
      audienceConnected: true,
      sfxForwarder: null,
    });
  }, [stageState.audioTarget]);

  // Update browser tab title per phase
  useEffect(() => {
    document.title = PHASE_TITLES[stageState.phase] || PHASE_TITLES[STAGE_PHASES.WAITING];
  }, [stageState.phase]);

  // Connect read-only Audience BroadcastChannel + localStorage bridge
  useEffect(() => {
    if (!resolvedSessionId) return undefined;

    const audienceChannel = createAudienceChannel(resolvedSessionId, {
      onStateSync: (nextState, meta) => {
        setStageState(nextState);

        if (
          meta?.source !== 'storage-init' &&
          nextState.gameTransition &&
          nextState.gameTransition.id !== lastTransitionIdRef.current
        ) {
          lastTransitionIdRef.current = nextState.gameTransition.id;
          setActiveTransition(nextState.gameTransition);
        }
      },
      onSfx: (sfx) => {
        if (!sfx || typeof sfx !== 'object') return;
        if (sfx.action === 'playDynamicSfx' && sfx.dynamicFolder && sfx.soundName) {
          soundManager.playDynamicSfx(sfx.dynamicFolder, sfx.soundName, sfx.volume ?? 0.85, {
            fromRemote: true,
          });
        } else if (sfx.action === 'stopAll') {
          soundManager.stopAll({ fromRemote: true });
        }
      },
      onHostClosed: () => {
        setIsHostConnected(false);
        setStageState((prev) =>
          prev.phase === STAGE_PHASES.WINNER
            ? prev
            : { ...prev, phase: STAGE_PHASES.CLOSED }
        );
      },
      onConnectionChange: (connected) => {
        setIsHostConnected(connected);
      },
    });

    return () => {
      audienceChannel.close();
      soundManager.stopAll({ fromRemote: true });
    };
  }, [resolvedSessionId]);

  const handleCloseScreen = () => {
    setCloseBlockedNotice(false);
    try {
      window.close();
    } catch {
      // Ignore browser restriction exceptions
    }
    window.setTimeout(() => {
      if (!window.closed) {
        setCloseBlockedNotice(true);
      }
    }, 220);
  };

  const {
    phase,
    gameMode,
    profiles,
    scores,
    scoreFx,
    leaderIds,
    currentGameIndex,
    selectedGames,
    activeGamePublicState,
    activeChanceOverlay,
    winnerPayload,
  } = stageState;

  const activeGame = selectedGames[currentGameIndex] || null;

  // =========================================================================
  // PHASE: WINNER PODIUM (PUBLIC PROJECTOR MODE)
  // =========================================================================
  if (phase === STAGE_PHASES.WINNER) {
    const podiumMatchData = winnerPayload || {
      gameMode,
      profiles,
      scores,
      selectedGames,
    };

    return (
      <div className="min-h-screen bg-gsc-canvas text-gsc-text-primary flex flex-col items-center justify-center p-4 sm:p-6 md:p-10 font-sans">
        <div className="w-full max-w-5xl flex flex-col items-center">
          <Suspense fallback={<StageLoadingSpinner label="Preparing Podium…" />}>
            <WinnerStage
              matchData={podiumMatchData}
              viewRole="audience"
              onCloseScreen={handleCloseScreen}
              onNavigate={handleCloseScreen}
            />
          </Suspense>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHASE: LIVE ARENA (PUBLIC PROJECTOR STAGE)
  // =========================================================================
  if (phase === STAGE_PHASES.ARENA) {
    return (
      <div className="min-h-screen bg-gsc-canvas text-gsc-text-primary flex flex-col p-4 sm:p-6 md:p-8 font-sans">
        <div className="w-full max-w-7xl mx-auto flex-1 flex flex-col gap-5 animate-fadeIn">
          {/* TOP BROADCAST HEADER */}
          <header className="gsc-panel px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={LOGO_URL}
                alt="Game Show Center"
                width={677}
                height={369}
                decoding="async"
                className="h-9 w-auto object-contain"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-0.5">
                  <span className="text-xs font-bold text-gsc-accent-text bg-gsc-accent-soft px-2.5 py-0.5 rounded-md border border-gsc-border-strong inline-flex items-center gap-1.5">
                    <SvgEmoji name="circle-dot" size={12} /> Arena en Vivo
                  </span>
                  <span className="text-xs font-semibold font-mono uppercase text-gsc-text-secondary bg-gsc-inset px-2.5 py-0.5 rounded-md border border-gsc-border-subtle">
                    Modo: {gameMode}
                  </span>
                </div>
                <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-gsc-text-primary">
                  {activeGame ? activeGame.name : 'Escenario Principal'}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {selectedGames.length > 0 && (
                <span className="text-xs font-bold font-mono gsc-tabular text-gsc-text-secondary bg-gsc-elevated px-3 py-1.5 rounded-lg border border-gsc-border-subtle">
                  Actividad {Math.min(currentGameIndex + 1, selectedGames.length)} de {selectedGames.length}
                </span>
              )}
              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border inline-flex items-center gap-1.5 ${
                  isHostConnected
                    ? 'bg-gsc-success-soft text-gsc-success-text border-emerald-500/35'
                    : 'bg-gsc-gold-soft text-gsc-gold-text border-amber-500/35'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isHostConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {isHostConnected ? 'En vivo' : 'Reconectando…'}
              </span>
            </div>
          </header>

          {/* COMPETITORS BENCH (LIVE PUBLIC SCOREBOARD WITH SCOREFX & LEADER CROWN) */}
          {profiles.length > 0 && (
            <section className="gsc-panel p-5" aria-label="Banca de competidores">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-3 pt-2">
                {profiles.map((p, idx) => {
                  const currentScore = scores[p.id] || 0;
                  const isLeader = leaderIds.includes(p.id);
                  const fx = scoreFx?.[p.id];
                  const motionClass = fx
                    ? fx.delta >= 0
                      ? 'gsc-motion-spring-pop'
                      : 'gsc-motion-wiggle'
                    : '';

                  return (
                    <div
                      key={p.id || idx}
                      className={`gsc-card p-3 flex flex-col items-center gap-2 text-center relative transition-all duration-150 ${motionClass} ${
                        isLeader ? 'gsc-spell-shimmer border-gsc-gold shadow-md' : ''
                      }`}
                    >
                      {isLeader && (
                        <span
                          className="gsc-spell-crown-pop absolute -top-3 left-1/2 z-20 bg-gsc-gold text-[#1c170e] px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-md border border-amber-200 inline-flex items-center gap-1 whitespace-nowrap"
                          title="Current Arena Leader"
                        >
                          <SvgEmoji name="crown" size={11} /> Lead
                        </span>
                      )}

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

                      <div className="w-14 h-14 rounded-lg bg-gsc-surface border border-gsc-border-subtle overflow-hidden flex items-center justify-center">
                        <img
                          src={resolveParticipantAvatar(p, p.name, idx)}
                          alt={p.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = generateInitialsAvatarDataUrl(p.name, idx);
                          }}
                        />
                      </div>

                      <span className="text-xs font-bold text-gsc-text-primary truncate w-full" title={p.name}>
                        {p.name}
                      </span>

                      <div
                        className={`w-full py-1 px-2 rounded-lg text-xs font-extrabold font-mono gsc-tabular border ${
                          currentScore > 0
                            ? 'gsc-score-pos'
                            : currentScore < 0
                              ? 'gsc-score-neg'
                              : 'bg-gsc-surface text-gsc-text-secondary border-gsc-border-subtle'
                        }`}
                      >
                        <span className="inline-flex items-center justify-center gap-1">
                          <SvgEmoji name="trophy" size={12} /> {currentScore} pts
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* MAIN PUBLIC ACTIVITY STAGE + CINEMATIC TRANSITION CURTAIN */}
          <main className="gsc-panel p-6 md:p-8 flex-1 flex flex-col items-center justify-center text-center min-h-[420px] relative overflow-hidden">
            <div className="w-full z-10">
              <GameArenaDriver
                activeGame={activeGame}
                profiles={profiles}
                viewRole="audience"
                syncedPublicState={activeGamePublicState}
              />
            </div>

            {activeTransition && (
              <Suspense fallback={null}>
                <CinematicGameTransition
                  transition={activeTransition}
                  onComplete={() => {
                    setActiveTransition(null);
                  }}
                />
              </Suspense>
            )}
          </main>
        </div>

        {/* SYNCHRONIZED CHANCE OVERLAYS (READ-ONLY AUDIENCE MIRROR) */}
        {activeChanceOverlay?.toolId && (
          <Suspense fallback={null}>
            {activeChanceOverlay.toolId === 'roulette' && (
              <ArenaRouletteModal
                isOpen
                viewRole="audience"
                profiles={profiles}
                syncedState={activeChanceOverlay.state}
              />
            )}
            {activeChanceOverlay.toolId === 'dice' && (
              <ArenaDiceModal
                isOpen
                viewRole="audience"
                syncedState={activeChanceOverlay.state}
              />
            )}
            {activeChanceOverlay.toolId === 'coin' && (
              <ArenaCoinFlipModal
                isOpen
                viewRole="audience"
                syncedState={activeChanceOverlay.state}
              />
            )}
            {activeChanceOverlay.toolId === 'eightball' && (
              <ArenaMagic8BallModal
                isOpen
                viewRole="audience"
                syncedState={activeChanceOverlay.state}
              />
            )}
            {activeChanceOverlay.toolId === 'mysteryboxes' && (
              <ArenaMysteryBoxesModal
                isOpen
                viewRole="audience"
                syncedState={activeChanceOverlay.state}
              />
            )}
          </Suspense>
        )}
      </div>
    );
  }

  // =========================================================================
  // PHASE: WAITING / CLOSED (CLEAN PROJECTOR STANDBY SCREEN)
  // =========================================================================
  const isClosedPhase = phase === STAGE_PHASES.CLOSED;

  return (
    <div className="min-h-screen bg-gsc-canvas text-gsc-text-primary flex flex-col items-center justify-center p-6 md:p-10 font-sans">
      <main className="w-full max-w-xl gsc-panel p-8 md:p-10 flex flex-col items-center text-center gap-6 animate-fadeIn">
        <img
          src={LOGO_URL}
          alt="Game Show Center Logo"
          width={677}
          height={369}
          decoding="async"
          className="h-14 w-auto object-contain"
        />

        {/* CONNECTION STATUS BADGE */}
        {!resolvedSessionId ? (
          <span className="text-xs font-bold px-3.5 py-1.5 rounded-full border bg-gsc-danger-soft border-gsc-danger text-gsc-danger-text inline-flex items-center gap-2">
            <SvgEmoji name="warning" size={14} /> Falta identificador de sesión
          </span>
        ) : isClosedPhase ? (
          <span className="text-xs font-bold px-3.5 py-1.5 rounded-full border bg-gsc-elevated border-gsc-border-strong text-gsc-text-secondary inline-flex items-center gap-2">
            <SvgEmoji name="flag" size={14} /> Sesión finalizada por el anfitrión
          </span>
        ) : isHostConnected ? (
          <span className="text-xs font-bold px-3.5 py-1.5 rounded-full border bg-gsc-success-soft border-emerald-500/40 text-gsc-success-text inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Conectado con Cabina del Anfitrión
          </span>
        ) : (
          <span className="text-xs font-bold px-3.5 py-1.5 rounded-full border bg-gsc-accent-soft border-gsc-accent/40 text-gsc-accent-text inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            Esperando conexión del Anfitrión…
          </span>
        )}

        <div className="space-y-2.5">
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-gsc-text-primary">
            {isClosedPhase ? 'Transmisión Finalizada' : 'Pantalla del Público'}
          </h1>
          <p className="text-sm md:text-base text-gsc-text-secondary max-w-md mx-auto">
            {!resolvedSessionId
              ? 'Abre esta ventana desde el enlace "Abrir Pantalla Público" dentro de la Cabina de Presentador.'
              : isClosedPhase
                ? 'El anfitrión cerró la sesión activa. Puedes cerrar esta pantalla o esperar una nueva transmisión.'
                : 'Proyecta esta ventana para los participantes. La arena comenzará automáticamente en cuanto el anfitrión inicie la partida.'}
          </p>
        </div>

        {resolvedSessionId && (
          <div className="gsc-inset px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-mono gsc-tabular text-gsc-text-muted">
            <SvgEmoji name="desktop" size={14} />
            <span>Sesión:</span>
            <strong className="text-gsc-text-primary font-bold">{resolvedSessionId}</strong>
          </div>
        )}

        {isClosedPhase && (
          <div className="flex flex-col items-center gap-3 w-full pt-1">
            <button
              type="button"
              onClick={handleCloseScreen}
              className="gsc-btn-primary px-6 py-2.5 text-xs"
            >
              <SvgEmoji name="close" size={14} /> Cerrar Pantalla
            </button>
            {closeBlockedNotice && (
              <p
                role="status"
                className="text-xs font-semibold text-gsc-text-secondary bg-gsc-inset border border-gsc-border-subtle px-3.5 py-2 rounded-xl animate-fadeIn"
              >
                El navegador impidió el cierre automático. Ya puedes cerrar esta pestaña manualmente.
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
