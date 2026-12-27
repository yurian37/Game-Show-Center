import React, { useState, useMemo, Suspense } from 'react';
import Modal from '../Modal';
import SvgEmoji from '../SvgEmoji';
import {
  getGamePlayComponent,
  getGameDefaultSetup,
  getGameInfo
} from './gamesRegistry';

/**
 * GameArenaDriver: Auxiliary Driver/Adapter layer connecting ArenaStage and AudienceStageApp
 * with individual games.
 * Supports `viewRole = 'host' | 'audience'` for dual-screen projection without spoilers.
 */
export default function GameArenaDriver({
  activeGame,
  profiles = [],
  matchData = {},
  onSelectWinner,
  viewRole = 'host',
  isAudienceConnected = false,
  syncedPublicState = null,
  onSyncState,
}) {
  const [showInstructions, setShowInstructions] = useState(false);
  const isAudience = viewRole === 'audience';

  const gameName = activeGame?.name || '';
  const gameInfo = useMemo(() => getGameInfo(gameName), [gameName]);
  const PlayComponent = useMemo(() => getGamePlayComponent(gameName), [gameName]);

  const setupData = useMemo(() => {
    return (
      activeGame?.setupData ||
      matchData?.gamesSetup?.[gameName] ||
      matchData?.gamesSetup?.[gameName.replace(/\s+/g, '_')] ||
      activeGame?.setup ||
      getGameDefaultSetup(gameName) ||
      {}
    );
  }, [activeGame, matchData, gameName]);

  const gameTitle = gameInfo?.name || gameName;
  const gameDesc = gameInfo?.description || '';
  const instructionsList = useMemo(() => {
    if (Array.isArray(gameInfo?.instructions)) return gameInfo.instructions;
    return [];
  }, [gameInfo]);

  if (!activeGame) {
    return (
      <div className="py-12 text-center text-gsc-text-muted text-sm font-semibold">
        {isAudience ? 'Waiting for active game…' : 'No active game selected.'}
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col items-center">
      {/* Driver Auxiliary Bar: Quick Rules / Instructions Button (Host Only) */}
      {!isAudience && (
        <div className="w-full max-w-5xl flex justify-end mb-2 px-2">
          <button
            type="button"
            onClick={() => setShowInstructions(true)}
            className="gsc-btn-secondary py-2 px-4 text-xs text-gsc-accent-text"
            title="View game rules and instructions"
          >
            <SvgEmoji name="book" />
            <span>Game Rules &amp; Instructions</span>
          </button>
        </div>
      )}

      {/* Embedded Game Mount */}
      <div
        className={
          isAudience
            ? 'w-full max-w-6xl mx-auto pointer-events-none select-none'
            : 'w-full'
        }
      >
        {PlayComponent ? (
          <Suspense
            fallback={
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-gsc-text-secondary">
                <div className="w-7 h-7 rounded-full border-2 border-gsc-border-strong border-t-gsc-accent animate-spin" />
                <span className="text-xs font-mono uppercase tracking-wider">Loading {gameTitle}…</span>
              </div>
            }
          >
            <PlayComponent
              profiles={profiles}
              setupData={setupData}
              onSelectWinner={isAudience ? undefined : onSelectWinner}
              viewRole={viewRole}
              isAudienceConnected={isAudienceConnected}
              syncedPublicState={syncedPublicState}
              onSyncState={isAudience ? undefined : onSyncState}
            />
          </Suspense>
        ) : (
          <div className="space-y-6 max-w-xl mx-auto animate-fadeIn py-8 text-center">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-gsc-accent-soft border border-gsc-accent/35 flex items-center justify-center text-4xl">
              <SvgEmoji name="gamepad" size={40} />
            </div>
            <div>
              <h3 className="text-2xl font-black text-gsc-accent-text mb-2">{gameTitle}</h3>
              <p className="text-xs text-gsc-text-secondary leading-relaxed max-w-md mx-auto">{gameDesc}</p>
            </div>
            {!isAudience && (
              <div className="inline-flex items-center gap-3 gsc-card px-4 py-2 text-xs text-gsc-text-secondary font-mono">
                <span>Author: <strong className="text-gsc-accent-text">{gameInfo?.author || 'YonIA Enterprise'}</strong></span>
                <span>•</span>
                <span>Plan: <strong className="text-gsc-gold-text uppercase">{gameInfo?.plan || 'basic'}</strong></span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Instructions Modal (Host Only) */}
      {!isAudience && (
        <Modal
          isOpen={showInstructions}
          onClose={() => setShowInstructions(false)}
          ariaLabelledBy="game-instructions-title"
          panelClassName="w-full max-w-lg gsc-panel border-2 border-gsc-border-strong rounded-3xl p-6 flex flex-col gap-4 relative text-gsc-text-primary"
        >
          {/* Header with Title */}
          <div className="flex items-start justify-between border-b border-gsc-border-subtle pb-3 gap-3">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-gsc-accent-text block mb-1">
                How to Play
              </span>
              <h3 id="game-instructions-title" className="text-lg font-black text-gsc-text-primary flex items-center gap-2">
                <SvgEmoji name="gamepad" />
                <span>{gameTitle}</span>
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="gsc-btn-secondary gsc-touch-target !p-0 text-sm shrink-0"
              title="Close"
              aria-label="Close game instructions"
            >
              <SvgEmoji name="close" />
            </button>
          </div>

          {/* Description */}
          {gameDesc && (
            <p className="text-xs text-gsc-text-secondary leading-relaxed italic gsc-inset p-3">
              &quot;{gameDesc}&quot;
            </p>
          )}

          {/* Rules / Steps List */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            <h4 className="text-[11px] font-black uppercase text-gsc-text-muted tracking-wider">
              Game Rules &amp; Mechanics:
            </h4>

            {instructionsList.length > 0 ? (
              <ul className="space-y-2 text-xs text-gsc-text-primary">
                {instructionsList.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 gsc-card p-2.5">
                    <span className="w-5 h-5 rounded-full bg-gsc-accent-soft text-gsc-accent-text font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 border border-gsc-accent/30">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-xs text-gsc-text-muted py-4 text-center">
                No additional instructions available for this game.
              </div>
            )}
          </div>

          {/* Footer Close Button */}
          <div className="pt-2 border-t border-gsc-border-subtle flex justify-end">
            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="gsc-btn-primary px-6 py-2.5 text-xs uppercase tracking-wider"
            >
              Got it
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
