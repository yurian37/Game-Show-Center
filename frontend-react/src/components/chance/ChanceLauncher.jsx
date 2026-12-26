import React, { useState, useRef, useEffect, useCallback, lazy, Suspense } from 'react';
import SvgEmoji from '../SvgEmoji';
import CHANCE_MINICORES from './chanceRegistry';

const ArenaRouletteModal = lazy(() => import('../ArenaRouletteModal'));
const ArenaDiceModal = lazy(() => import('./ArenaDiceModal'));
const ArenaCoinFlipModal = lazy(() => import('./ArenaCoinFlipModal'));
const ArenaMagic8BallModal = lazy(() => import('./ArenaMagic8BallModal'));
const ArenaMysteryBoxesModal = lazy(() => import('./ArenaMysteryBoxesModal'));

/**
 * Compact Arena "Chance" launcher + overlay orchestrator.
 * Keeps the Arena header uncluttered with a single "Chance" button that opens
 * a sleek popover for all live MiniCores (Roulette, Dice, Coin Flip, Magic 8-Ball, Mystery Boxes)
 * and emits synchronized `activeChanceOverlay` payloads to Screen 2 via `onChanceOverlayChange`.
 */
export default function ChanceLauncher({ profiles = [], onChanceOverlayChange }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTool, setActiveTool] = useState(null);
  const containerRef = useRef(null);
  const onChanceOverlayChangeRef = useRef(onChanceOverlayChange);

  useEffect(() => {
    onChanceOverlayChangeRef.current = onChanceOverlayChange;
  }, [onChanceOverlayChange]);

  useEffect(() => {
    return () => {
      onChanceOverlayChangeRef.current?.(null);
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleSelectTool = (toolId) => {
    setIsMenuOpen(false);
    setActiveTool(toolId);
    onChanceOverlayChangeRef.current?.({
      toolId,
      state: null,
      nonce: Date.now(),
    });
  };

  const handleCloseTool = useCallback(() => {
    setActiveTool(null);
    onChanceOverlayChangeRef.current?.(null);
  }, []);

  const handleEmitToolState = useCallback((toolId, nextState) => {
    onChanceOverlayChangeRef.current?.({
      toolId,
      state: nextState,
      nonce: Date.now(),
    });
  }, []);

  return (
    <div ref={containerRef} className="relative">
      {/* SINGLE COMPACT "CHANCE" BUTTON IN ARENA HEADER */}
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        onClick={() => setIsMenuOpen((prev) => !prev)}
        className="gsc-btn-secondary py-2 px-3.5 text-xs text-gsc-gold-text border-amber-500/35 hover:border-amber-400/60"
      >
        <SvgEmoji name="sparkles" size={15} />
        <span>Chance</span>
        <SvgEmoji name="caret-down" size={11} />
      </button>

      {/* SLEEK POPOVER MENU */}
      {isMenuOpen && (
        <div
          role="menu"
          aria-label="Chance live tools"
          className="absolute right-0 mt-2 w-64 gsc-panel border-gsc-border-strong p-2 z-40 shadow-2xl animate-fadeIn"
        >
          <div className="px-2.5 py-1.5 border-b border-gsc-border-subtle mb-1.5 flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-gsc-text-muted">
              Live Chance Tools
            </span>
            <span className="text-[10px] font-mono font-bold text-gsc-gold-text">
              {CHANCE_MINICORES.length} ready
            </span>
          </div>

          <div className="flex flex-col gap-1">
            {CHANCE_MINICORES.map((tool) => (
              <button
                key={tool.id}
                type="button"
                role="menuitem"
                onClick={() => handleSelectTool(tool.id)}
                className="w-full min-h-[44px] text-left px-2.5 py-2 rounded-xl hover:bg-gsc-elevated transition-colors flex items-center gap-3 cursor-pointer group"
              >
                <span
                  className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${tool.accentClass}`}
                >
                  <SvgEmoji name={tool.icon} size={16} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-extrabold text-gsc-text-primary group-hover:text-gsc-gold-text transition-colors">
                    {tool.label}
                  </span>
                  <span className="block text-[11px] text-gsc-text-muted truncate">
                    {tool.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVE MINICORE OVERLAYS (LAZY-LOADED ON DEMAND) */}
      <Suspense fallback={null}>
        {activeTool === 'roulette' && (
          <ArenaRouletteModal
            isOpen
            viewRole="host"
            onClose={handleCloseTool}
            profiles={profiles}
            onEmitState={(state) => handleEmitToolState('roulette', state)}
          />
        )}
        {activeTool === 'dice' && (
          <ArenaDiceModal
            isOpen
            viewRole="host"
            onClose={handleCloseTool}
            onEmitState={(state) => handleEmitToolState('dice', state)}
          />
        )}
        {activeTool === 'coin' && (
          <ArenaCoinFlipModal
            isOpen
            viewRole="host"
            onClose={handleCloseTool}
            onEmitState={(state) => handleEmitToolState('coin', state)}
          />
        )}
        {activeTool === 'eightball' && (
          <ArenaMagic8BallModal
            isOpen
            viewRole="host"
            onClose={handleCloseTool}
            onEmitState={(state) => handleEmitToolState('eightball', state)}
          />
        )}
        {activeTool === 'mysteryboxes' && (
          <ArenaMysteryBoxesModal
            isOpen
            viewRole="host"
            onClose={handleCloseTool}
            onEmitState={(state) => handleEmitToolState('mysteryboxes', state)}
          />
        )}
      </Suspense>
    </div>
  );
}
