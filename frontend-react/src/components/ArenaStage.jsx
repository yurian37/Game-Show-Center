import React, { useState, useEffect, useRef } from 'react';
import SvgEmoji from './SvgEmoji';
import GameArenaDriver from './games/GameArenaDriver';
import soundManager from '../services/soundManager';
import ArenaRouletteModal from './ArenaRouletteModal';
import CinematicGameTransition from './cinematic/CinematicGameTransition';
import {
  generateInitialsAvatarDataUrl,
  resolveParticipantAvatar
} from '../utils/avatarGenerator';

export default function ArenaStage({ matchData, onNavigate }) {
  const [currentGameIndex, setCurrentGameIndex] = useState(0);
  const [gameTransition, setGameTransition] = useState(null);
  const [isRouletteModalOpen, setIsRouletteModalOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(() => soundManager.isMuted());
  const [scoreFx, setScoreFx] = useState({});
  const prevLeaderIdRef = useRef(null);
  const fxTimersRef = useRef({});

  // Stop any playing sound / song whenever switching minigames or unmounting
  useEffect(() => {
    soundManager.stopAll();
    const timers = fxTimersRef.current;
    return () => {
      soundManager.stopAll();
      Object.values(timers).forEach(clearTimeout);
    };
  }, [currentGameIndex]);

  const selectedGames = Array.isArray(matchData?.selectedGames) ? matchData.selectedGames : [];
  const gameMode = matchData?.gameMode || '1vs1';
  const profiles = Array.isArray(matchData?.profiles) ? matchData.profiles : [];
  const activeGame = selectedGames[currentGameIndex] || null;

  // Presets de puntaje (4 botones por defecto: +10, +20, +40, -10)
  const defaultPresets = [
    { id: 1, value: '10' },
    { id: 2, value: '20' },
    { id: 3, value: '40' },
    { id: 4, value: '-10' }
  ];
  const rawScorePresets = matchData?.scorePresets;
  const scorePresets = Array.isArray(rawScorePresets) && rawScorePresets.length > 0 ? rawScorePresets : defaultPresets;
  const fourScoreButtons = scorePresets.slice(0, 4);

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

  const handleToggleMute = () => {
    const nextMuted = soundManager.toggleMute();
    setIsMuted(nextMuted);
  };

  // Determine current leader(s) for the floating crown spell
  const scoreValues = profiles.map(p => scores[p.id] || 0);
  const highestScore = scoreValues.length > 0 ? Math.max(...scoreValues) : 0;
  const leaderIds = highestScore > 0
    ? profiles.filter(p => (scores[p.id] || 0) === highestScore).map(p => p.id)
    : [];

  const handleAdjustScore = (profileId, valStr) => {
    const val = parseInt(valStr) || 0;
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
    onNavigate('winner', {
      ...matchData,
      profiles,
      scores,
      gameMode,
      selectedGames
    });
  };

  const activeProfile = profiles.find(p => p.id === selectedProfileId) || profiles[0] || null;

  return (
    <div className="w-full max-w-6xl gsc-panel p-6 md:p-8 flex flex-col animate-fadeIn text-gsc-text-primary relative">
      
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
          <button
            type="button"
            onClick={handleToggleMute}
            title={isMuted ? 'Unmute arena sound effects' : 'Mute arena sound effects'}
            aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            className={`gsc-btn-secondary py-2 px-3 text-xs ${isMuted ? 'text-gsc-danger-text border-rose-500/40' : ''}`}
          >
            <SvgEmoji name={isMuted ? 'speaker-mute' : 'speaker'} size={15} /> {isMuted ? 'Muted' : 'SFX On'}
          </button>
          <button
            type="button"
            onClick={() => setIsRouletteModalOpen(true)}
            className="gsc-btn-secondary py-2 px-3.5 text-xs text-gsc-gold-text border-amber-500/35 hover:border-amber-400/60"
          >
            <SvgEmoji name="slot-machine" size={15} /> Roulette
          </button>
          <button 
            type="button"
            onClick={() => setShowEndMatchModal(true)}
            className="gsc-btn-gold py-2 px-4 text-xs"
          >
            <SvgEmoji name="flag" size={15} /> End Match &amp; Announce Winner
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
                onClick={() => setSelectedProfileId(p.id)}
                className={`cursor-pointer border p-3 rounded-xl flex flex-col items-center gap-2 text-center transition-all duration-150 ease-gsc-out relative active:scale-[0.98] ${motionClass} ${
                  isLeader ? 'gsc-spell-shimmer' : ''
                } ${
                  isSelected 
                    ? 'bg-gsc-elevated border-indigo-400 ring-2 ring-indigo-500/35' 
                    : isLeader
                      ? 'bg-gsc-elevated/80 border-amber-500/50 hover:border-amber-400'
                      : 'bg-gsc-inset border-gsc-border-subtle hover:border-gsc-border-strong'
                }`}
              >
                {/* FLOATING LEADER CROWN SPELL */}
                {isLeader && (
                  <span
                    className="gsc-spell-crown-pop absolute -top-3 left-1/2 z-20 bg-gsc-gold text-gsc-canvas px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-md border border-amber-200 inline-flex items-center gap-1 whitespace-nowrap"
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

          {/* 4 SCORE ACTION BUTTONS */}
          <div>
            <span className="block text-xs font-bold text-gsc-text-secondary uppercase tracking-wider mb-3">
              <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lightning" size={14} /> Quick Score Adjuster</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {fourScoreButtons.map((btn, idx) => {
                const valNum = parseInt(btn.value) || 0;
                const isPositive = valNum >= 0;
                const formattedLabel = isPositive ? `+${valNum}` : `${valNum}`;

                return (
                  <button
                    type="button"
                    key={btn.id || idx}
                    onClick={() => handleAdjustScore(activeProfile.id, btn.value)}
                    className={`py-3 px-4 rounded-xl font-extrabold text-base md:text-lg border transition-all duration-150 ease-gsc-out active:scale-[0.97] flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                      isPositive
                        ? 'bg-gsc-success hover:bg-emerald-500 border-emerald-400/40 text-white'
                        : 'bg-gsc-danger hover:bg-rose-500 border-rose-400/40 text-white'
                    }`}
                  >
                    <span className="font-mono gsc-tabular">{formattedLabel} pts</span>
                    <span className="text-xs font-semibold opacity-90">
                      {isPositive ? 'Add Score' : 'Deduct Score'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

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
                  onClick={() => handleSelectGameIndex(idx)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono gsc-tabular transition-all duration-150 ease-gsc-out border cursor-pointer ${
                    idx === currentGameIndex
                      ? 'bg-gsc-accent border-indigo-400 text-white shadow-sm'
                      : 'bg-gsc-surface hover:bg-gsc-elevated border-gsc-border-subtle text-gsc-text-secondary hover:text-gsc-text-primary'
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
            onSelectWinner={(winnerComp) => {
              if (winnerComp && winnerComp.id) {
                setSelectedProfileId(winnerComp.id);
              }
            }}
          />
        </div>

        {/* CORTINILLA CINEMÁTICA DE CAMBIO DE JUEGO (GSAP 3.12+) */}
        <CinematicGameTransition
          transition={gameTransition}
          onMidpoint={() => {
            if (gameTransition) {
              setCurrentGameIndex(gameTransition.targetIndex);
            }
          }}
          onComplete={() => {
            setGameTransition(null);
          }}
        />
      </section>

      {/* CONFIRM END MATCH MODAL OVERLAY */}
      {showEndMatchModal && (
        <div role="dialog" aria-modal="true" aria-labelledby="end-match-title" className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="gsc-panel border-gsc-border-strong p-6 w-full max-w-sm shadow-2xl flex flex-col items-center text-center gap-5">
            <div className="w-14 h-14 rounded-xl bg-gsc-elevated border border-gsc-border-subtle flex items-center justify-center">
              <SvgEmoji name="trophy" size={30} />
            </div>
            <div>
              <h3 id="end-match-title" className="text-xl font-extrabold text-gsc-text-primary">End Match?</h3>
              <p className="text-sm text-gsc-text-secondary mt-2 leading-relaxed">
                Are you sure you want to finish the match and declare the final champion?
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
          </div>
        </div>
      )}

      {/* MODAL DE RULETA EN VIVO EN LA ARENA */}
      <ArenaRouletteModal
        isOpen={isRouletteModalOpen}
        onClose={() => setIsRouletteModalOpen(false)}
        profiles={profiles}
      />

    </div>
  );
}

