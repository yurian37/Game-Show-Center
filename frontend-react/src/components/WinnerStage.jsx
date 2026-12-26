import React, { useEffect, useState } from 'react';
import SvgEmoji from './SvgEmoji';
import soundManager from '../services/soundManager';
import TrophyPodium3D from './three/TrophyPodium3D';
import {
  generateInitialsAvatarDataUrl,
  resolveParticipantAvatar
} from '../utils/avatarGenerator';
import { downloadMatchConfigJson } from '../utils/matchConfigIO';

export default function WinnerStage({
  matchData,
  onNavigate,
  viewRole = 'host',
  onCloseScreen,
}) {
  const [downloadStatus, setDownloadStatus] = useState('');
  const [closeBlockedNotice, setCloseBlockedNotice] = useState(false);
  const isAudience = viewRole === 'audience';

  useEffect(() => {
    soundManager.playDynamicSfx('winner', 'champion_fanfare', 0.9);
    return () => {
      soundManager.stopAll();
    };
  }, []);

  const handleDownloadConfig = () => {
    try {
      const { fileName } = downloadMatchConfigJson(matchData);
      setDownloadStatus(`Saved: ${fileName}`);
      setTimeout(() => setDownloadStatus(''), 4000);
    } catch {
      setDownloadStatus('Could not export configuration.');
    }
  };

  const handleCloseAudienceWindow = () => {
    setCloseBlockedNotice(false);
    if (typeof onCloseScreen === 'function') {
      onCloseScreen();
    } else {
      try {
        window.close();
      } catch {
        // Ignore browser restriction errors
      }
    }
    window.setTimeout(() => {
      if (!window.closed) {
        setCloseBlockedNotice(true);
      }
    }, 220);
  };

  const profiles = Array.isArray(matchData?.profiles) ? matchData.profiles : [];
  const scores = (matchData?.scores && typeof matchData.scores === 'object') ? matchData.scores : {};
  const gameMode = matchData?.gameMode || '1vs1';

  // Sort competitors by score descending while keeping original participant index for matte color consistency
  const sortedCompetitors = profiles.map((p, origIdx) => ({
    ...p,
    colorIndex: origIdx,
    score: scores[p?.id] || 0
  })).sort((a, b) => b.score - a.score);

  // Determine the highest score
  const topScore = sortedCompetitors.length > 0 ? sortedCompetitors[0].score : 0;

  // Find winners (can be multiple in case of a tie at top score)
  const winners = sortedCompetitors.filter(c => c.score === topScore);
  const primaryWinner = winners[0] || sortedCompetitors[0];

  return (
    <div className="w-full max-w-5xl gsc-panel border-amber-500/35 p-6 md:p-10 flex flex-col items-center animate-fadeIn text-gsc-text-primary relative overflow-hidden">

      {/* CELEBRATION HEADER */}
      <div className="text-center mb-8">
        <span className="text-xs font-bold tracking-wider text-gsc-gold-text uppercase bg-amber-500/10 px-3.5 py-1.5 rounded-lg border border-amber-500/30 inline-flex items-center gap-1.5">
          <SvgEmoji name="crown" size={14} /> Grand Finale · Match Champion
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-gsc-gold-text mt-3 tracking-tight">
          {winners.length > 1 ? 'Co-Champions of the Arena' : 'Champion of the Arena'}
        </h1>
        <p className="text-xs text-gsc-text-muted mt-1.5 uppercase tracking-wider font-mono font-semibold">
          Game Mode: {gameMode}
        </p>
      </div>

      {/* 3D CHAMPIONSHIP TROPHY & BROADCAST PODIUM (Three.js + Spline-ready) */}
      <TrophyPodium3D />

      {/* WINNER SPOTLIGHT */}
      <div className="mb-10 flex flex-col items-center gsc-motion-reveal-blur">
        <div className="relative">
          {/* CROWN BADGE */}
          <div className="gsc-spell-crown-pop absolute -top-4 left-1/2 z-20 bg-gsc-gold text-[#1c170e] font-extrabold text-xs px-3.5 py-1 rounded-full shadow-md border border-amber-200 uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap">
            <SvgEmoji name="crown" size={14} /> <span>{winners.length > 1 ? 'Co-Winner' : 'Winner'}</span>
          </div>

          {/* MAIN SPOTLIGHT CIRCLE */}
          <div className="gsc-spell-shimmer w-40 h-40 md:w-44 md:h-44 rounded-full p-1 bg-gsc-gold shadow-xl shadow-amber-950/50 flex items-center justify-center">
            <div className="w-full h-full rounded-full bg-gsc-canvas border-4 border-gsc-surface overflow-hidden flex items-center justify-center">
              {primaryWinner && (
                <img
                  src={resolveParticipantAvatar(primaryWinner, primaryWinner.name, primaryWinner.colorIndex ?? 0)}
                  alt={primaryWinner.name}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = generateInitialsAvatarDataUrl(primaryWinner.name, primaryWinner.colorIndex ?? 0); }}
                />
              )}
            </div>
          </div>
        </div>

        {/* WINNER NAME & SCORE */}
        <div className="text-center mt-5">
          <h2 className="text-2xl md:text-4xl font-extrabold text-gsc-text-primary tracking-tight">
            {winners.length > 1
              ? winners.map(w => w.name).join(' & ')
              : (primaryWinner?.name || 'Winner')}
          </h2>
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/35 px-5 py-2 rounded-xl mt-3">
            <SvgEmoji name="trophy" size={18} />
            <span className="text-lg font-extrabold text-gsc-gold-text font-mono gsc-tabular">
              {topScore} POINTS
            </span>
          </div>
        </div>
      </div>

      {/* FINAL STANDINGS LEADERBOARD */}
      <section className="w-full mb-10" aria-label="Final standings">
        <h3 className="text-xs font-bold text-gsc-text-secondary uppercase tracking-wider mb-4 text-center flex items-center justify-center gap-1.5">
          <SvgEmoji name="chart" size={14} /> Final Match Standings &amp; Leaderboard
        </h3>

        <div className="space-y-2.5 max-w-2xl mx-auto">
          {sortedCompetitors.map((comp, idx) => {
            const rank = idx + 1;
            const isWinner = comp.score === topScore;

            let rankBadge = `${rank}th`;
            let rankBg = 'bg-gsc-surface border-gsc-border-subtle text-gsc-text-secondary';

            if (rank === 1) {
              rankBadge = <span className="inline-flex items-center gap-1"><SvgEmoji name="medal-gold" size={14} /> 1st Place</span>;
              rankBg = 'bg-amber-500/15 border-amber-500/40 text-gsc-gold-text font-bold';
            } else if (rank === 2) {
              rankBadge = <span className="inline-flex items-center gap-1"><SvgEmoji name="medal-silver" size={14} /> 2nd Place</span>;
              rankBg = 'bg-slate-400/15 border-slate-400/35 text-gsc-text-primary font-bold';
            } else if (rank === 3) {
              rankBadge = <span className="inline-flex items-center gap-1"><SvgEmoji name="medal-bronze" size={14} /> 3rd Place</span>;
              rankBg = 'bg-amber-700/15 border-amber-700/45 text-amber-900 dark:text-amber-300 font-bold';
            }

            return (
              <div
                key={comp.id || idx}
                style={{ animationDelay: `${idx * 75}ms` }}
                className={`gsc-motion-stagger p-4 rounded-xl border flex items-center justify-between gap-4 ${
                  isWinner
                    ? 'bg-gsc-elevated border-amber-500/45'
                    : 'bg-gsc-inset border-gsc-border-subtle'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className={`text-xs px-3 py-1 rounded-lg font-mono gsc-tabular border whitespace-nowrap ${rankBg}`}>
                    {rankBadge}
                  </span>

                  <div className="w-11 h-11 rounded-lg bg-gsc-surface border border-gsc-border-subtle overflow-hidden flex items-center justify-center shrink-0">
                    <img
                      src={resolveParticipantAvatar(comp, comp.name, comp.colorIndex ?? idx)}
                      alt={comp.name}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = generateInitialsAvatarDataUrl(comp.name, comp.colorIndex ?? idx); }}
                    />
                  </div>

                  <span className="text-sm font-bold text-gsc-text-primary truncate">
                    {comp.name}
                  </span>
                </div>

                <span className="text-sm font-extrabold font-mono gsc-tabular text-gsc-gold-text bg-amber-500/10 px-3.5 py-1.5 rounded-lg border border-amber-500/30 whitespace-nowrap">
                  {comp.score} pts
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* ACTION BUTTONS */}
      {isAudience ? (
        <div className="flex flex-col items-center gap-3 w-full max-w-lg text-center">
          <button
            type="button"
            onClick={handleCloseAudienceWindow}
            className="gsc-btn-primary px-8 py-3.5 text-sm"
          >
            <SvgEmoji name="close" size={16} /> Cerrar Pantalla
          </button>

          {closeBlockedNotice && (
            <p
              role="status"
              className="text-xs font-semibold text-gsc-text-secondary bg-gsc-inset border border-gsc-border-subtle px-4 py-2.5 rounded-xl animate-fadeIn"
            >
              Ya puedes cerrar esta pestaña o ventana del proyector manualmente.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleDownloadConfig}
              title="Download game mode, score presets, selected games, and each game's full setup as JSON to reuse in future sessions"
              className="gsc-btn-gold px-6 py-3"
            >
              <SvgEmoji name="save" size={16} /> Download Match Config (.json)
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="gsc-btn-primary px-6 py-3"
            >
              <SvgEmoji name="refresh" size={16} /> Play Again / Configure Match
            </button>

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="gsc-btn-secondary px-6 py-3"
            >
              <SvgEmoji name="home" size={16} /> Main Menu
            </button>
          </div>

          {downloadStatus && (
            <p
              role="status"
              className="text-xs font-bold text-gsc-success-text bg-emerald-500/10 border border-emerald-500/35 px-3.5 py-1.5 rounded-xl animate-fadeIn inline-flex items-center gap-1.5"
            >
              <SvgEmoji name="check-circle" size={14} /> {downloadStatus}
            </p>
          )}
        </div>
      )}

    </div>
  );
}
