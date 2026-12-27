import React, { useState, useEffect, useRef } from 'react';
import blueTeamImg from '../../../../assets/tictactoe/blueteam.webp';
import redTeamImg from '../../../../assets/tictactoe/redteam.webp';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const WINNING_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

function resolveStartingTeam(setupData) {
  const preference = setupData?.starting_team || setupData?.startingTeam || 'random';
  if (preference === 'blue') return 'blue';
  if (preference === 'red') return 'red';
  return Math.random() < 0.5 ? 'blue' : 'red';
}

export default function TicTacToePlay({
  profiles = [],
  setupData = {},
  onSelectWinner,
  viewRole = 'host',
  syncedPublicState = null,
  onSyncState,
}) {
  const isAudience = viewRole === 'audience';

  const bluePlayer = Array.isArray(profiles) && profiles[0] ? profiles[0] : { id: 'p1', name: 'Blue Team (P1)' };
  const redPlayer = Array.isArray(profiles) && profiles[1] ? profiles[1] : { id: 'p2', name: 'Red Team (P2)' };

  const [gameState, setGameState] = useState(() => {
    const startTeam = resolveStartingTeam(setupData);
    return {
      board: Array(9).fill(null),
      currentTurn: startTeam,
      startingTeam: startTeam,
      winner: null, // null | 'blue' | 'red' | 'draw'
      winningLine: null,
      roundNumber: 1,
    };
  });

  const onSyncStateRef = useRef(onSyncState);
  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  // Emit public board state from Host to Screen 2 (no hidden secrets in TicTacToe)
  useEffect(() => {
    if (isAudience) return;

    const publicState = {
      game: 'tictactoe',
      board: gameState.board,
      currentTurn: gameState.currentTurn,
      startingTeam: gameState.startingTeam,
      winner: gameState.winner,
      winningLine: gameState.winningLine,
      roundNumber: gameState.roundNumber,
      bluePlayerName: bluePlayer.name,
      redPlayerName: redPlayer.name,
    };

    onSyncStateRef.current?.({ publicState, hostSecret: null });
  }, [isAudience, gameState, bluePlayer.name, redPlayer.name]);

  const handleStartNewRound = () => {
    if (isAudience) return;
    const nextStart = resolveStartingTeam(setupData);
    setGameState((prev) => ({
      board: Array(9).fill(null),
      currentTurn: nextStart,
      startingTeam: nextStart,
      winner: null,
      winningLine: null,
      roundNumber: prev.roundNumber + 1,
    }));
  };

  const handleCellClick = (index) => {
    if (isAudience || gameState.board[index] !== null || gameState.winner !== null) return;

    const newBoard = [...gameState.board];
    newBoard[index] = gameState.currentTurn;

    let foundWinner = null;
    let foundLine = null;

    for (const combo of WINNING_COMBOS) {
      const [a, b, c] = combo;
      if (newBoard[a] && newBoard[a] === newBoard[b] && newBoard[a] === newBoard[c]) {
        foundWinner = newBoard[a];
        foundLine = combo;
        break;
      }
    }

    if (foundWinner) {
      setGameState((prev) => ({
        ...prev,
        board: newBoard,
        winner: foundWinner,
        winningLine: foundLine,
      }));
      soundManager.playDynamicSfx('tictactoe', 'line_win', 0.9);

      const winnerComp = foundWinner === 'blue' ? bluePlayer : redPlayer;
      if (onSelectWinner) {
        onSelectWinner(winnerComp);
      }
      return;
    }

    if (newBoard.every(cell => cell !== null)) {
      setGameState((prev) => ({
        ...prev,
        board: newBoard,
        winner: 'draw',
        winningLine: null,
      }));
      soundManager.playDynamicSfx('tictactoe', 'draw', 0.8);
      return;
    }

    soundManager.playDynamicSfx('tictactoe', 'mark_place', 0.75);
    setGameState((prev) => ({
      ...prev,
      board: newBoard,
      currentTurn: prev.currentTurn === 'blue' ? 'red' : 'blue',
    }));
  };

  // =========================================================================
  // AUDIENCE VIEW (LARGE PROJECTOR 3x3 BOARD + WINNING LINE — READ ONLY)
  // =========================================================================
  if (isAudience) {
    const pub = syncedPublicState?.game === 'tictactoe' ? syncedPublicState : null;

    if (!pub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="gamepad" size={36} className="mb-3 text-gsc-accent-text" />
          <p className="text-sm font-bold">Preparando TicTacToe…</p>
        </div>
      );
    }

    const pubBoard = Array.isArray(pub.board) && pub.board.length === 9 ? pub.board : Array(9).fill(null);
    const pubIsBlueTurn = pub.currentTurn === 'blue';
    const pubBlueName = pub.bluePlayerName || bluePlayer.name;
    const pubRedName = pub.redPlayerName || redPlayer.name;
    const pubActivePlayerName = pubIsBlueTurn ? pubBlueName : pubRedName;

    return (
      <div className="w-full flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-fadeIn max-w-3xl mx-auto text-gsc-text-primary">
        <div className="mb-6 flex flex-col items-center gap-2">
          <span className="text-xs sm:text-sm font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-4 py-1.5 rounded-full border border-indigo-500/30">
            Round {pub.roundNumber} • Starting Team: {String(pub.startingTeam || 'blue').toUpperCase()}
          </span>

          {pub.winner === null ? (
            <div className="flex items-center gap-3 gsc-card px-6 py-3 mt-1">
              <div
                className={`w-4 h-4 rounded-full animate-pulse ${
                  pubIsBlueTurn
                    ? 'bg-sky-500 shadow-[0_0_10px_#38bdf8]'
                    : 'bg-rose-500 shadow-[0_0_10px_#f43f5e]'
                }`}
              />
              <span className="text-sm font-black uppercase tracking-wider text-gsc-text-primary">
                Current Turn:{' '}
                <strong className={pubIsBlueTurn ? 'text-sky-700 dark:text-sky-300' : 'text-gsc-danger-text'}>
                  {pubActivePlayerName}
                </strong>{' '}
                ({pubIsBlueTurn ? 'Blue X' : 'Red O'})
              </span>
            </div>
          ) : (
            <div className="text-xs font-black uppercase tracking-widest text-gsc-text-secondary mt-1">
              Match Status: {pub.winner === 'draw' ? 'DRAW GAME' : 'VICTORY'}
            </div>
          )}
        </div>

        {/* LARGE PROJECTOR 3x3 GRID */}
        <div className="grid grid-cols-3 gap-3.5 sm:gap-4 bg-gsc-elevated p-5 rounded-3xl border-2 border-gsc-border-strong shadow-xl my-2">
          {pubBoard.map((cellValue, idx) => {
            const isWinningCell = Array.isArray(pub.winningLine) && pub.winningLine.includes(idx);

            return (
              <div
                key={idx}
                className={`w-28 h-28 sm:w-32 sm:h-32 rounded-2xl border-2 flex items-center justify-center p-3.5 transition-all duration-200 ${
                  isWinningCell
                    ? 'bg-gsc-success-soft border-emerald-500 shadow-[0_0_24px_rgba(16,185,129,0.5)] scale-105 z-10'
                    : cellValue === 'blue'
                      ? 'bg-sky-500/15 border-sky-500/50'
                      : cellValue === 'red'
                        ? 'bg-rose-500/15 border-rose-500/50'
                        : 'bg-gsc-surface border-gsc-border-subtle'
                }`}
              >
                {cellValue === 'blue' && (
                  <img
                    src={blueTeamImg}
                    alt="Blue Team X"
                    className="w-full h-full object-contain drop-shadow-[0_0_8px_rgba(56,189,248,0.5)] animate-fadeIn"
                  />
                )}
                {cellValue === 'red' && (
                  <img
                    src={redTeamImg}
                    alt="Red Team O"
                    className="w-full h-full object-contain drop-shadow-[0_0_8px_rgba(244,63,94,0.5)] animate-fadeIn"
                  />
                )}
              </div>
            );
          })}
        </div>

        {pub.winner && (
          <div
            className={`w-full max-w-lg p-6 rounded-3xl border-2 my-5 shadow-xl animate-fadeIn ${
              pub.winner === 'draw'
                ? 'bg-gsc-surface border-gsc-border-strong text-gsc-text-primary'
                : pub.winner === 'blue'
                  ? 'bg-sky-500/15 border-sky-500 text-sky-900 dark:text-sky-200'
                  : 'bg-gsc-danger-soft border-rose-500 text-gsc-danger-text'
            }`}
          >
            <div className="text-4xl mb-1 flex items-center justify-center">
              {pub.winner === 'draw' ? <SvgEmoji name="handshake" size={36} /> : <SvgEmoji name="crown" size={36} />}
            </div>
            <h3 className="text-2xl font-black uppercase mb-1 text-gsc-text-primary">
              {pub.winner === 'draw' ? "IT'S A TIE / DRAW!" : `VICTORY FOR ${pub.winner.toUpperCase()} TEAM!`}
            </h3>
            <p className="text-sm font-bold leading-relaxed text-gsc-text-secondary">
              {pub.winner === 'draw'
                ? 'All 9 holders were filled with no 3-in-a-row combination!'
                : `${pub.winner === 'blue' ? pubBlueName : pubRedName} connected 3 symbols in a row!`}
            </p>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // HOST VIEW (FULL CONTROLS + SINGLE-SCREEN COMPATIBLE)
  // =========================================================================
  const { board, currentTurn, startingTeam, winner, winningLine, roundNumber } = gameState;
  const isCurrentTurnBlue = currentTurn === 'blue';
  const activeTurnPlayer = isCurrentTurnBlue ? bluePlayer : redPlayer;

  return (
    <div className="w-full flex flex-col items-center justify-center p-6 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-primary">

      {/* ROUND & CURRENT TURN STATUS BANNER */}
      <div className="mb-6 flex flex-col items-center gap-2">
        <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-3.5 py-1 rounded-full border border-indigo-500/30">
          Round {roundNumber} • Starting Team: {startingTeam.toUpperCase()}
        </span>

        {winner === null ? (
          <div className="flex items-center gap-3 gsc-card px-5 py-2.5 mt-1">
            <div className={`w-4 h-4 rounded-full animate-pulse ${isCurrentTurnBlue ? 'bg-sky-500 shadow-[0_0_10px_#38bdf8]' : 'bg-rose-500 shadow-[0_0_10px_#f43f5e]'}`} />
            <span className="text-xs font-black uppercase tracking-wider text-gsc-text-primary">
              Current Turn: <strong className={isCurrentTurnBlue ? 'text-sky-700 dark:text-sky-300' : 'text-gsc-danger-text'}>{activeTurnPlayer.name}</strong> ({isCurrentTurnBlue ? 'Blue X' : 'Red O'})
            </span>
          </div>
        ) : (
          <div className="text-xs font-black uppercase tracking-widest text-gsc-text-secondary mt-1">
            Match Status: {winner === 'draw' ? 'DRAW GAME' : 'VICTORY'}
          </div>
        )}
      </div>

      {/* 3x3 TIC TAC TOE GRID (HOLDERS) */}
      <div className="grid grid-cols-3 gap-3 bg-gsc-elevated p-4 rounded-3xl border-2 border-gsc-border-strong shadow-xl my-2">
        {board.map((cellValue, idx) => {
          const isWinningCell = winningLine && winningLine.includes(idx);
          const isDisabled = cellValue !== null || winner !== null;

          return (
            <button
              key={idx}
              type="button"
              disabled={isDisabled}
              onClick={() => handleCellClick(idx)}
              className={`w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-2 flex items-center justify-center p-3 transition-all duration-200 transform ${
                isWinningCell
                  ? 'bg-gsc-success-soft border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.45)] scale-105 z-10'
                  : cellValue === 'blue'
                    ? 'bg-sky-500/15 border-sky-500/50'
                    : cellValue === 'red'
                      ? 'bg-rose-500/15 border-rose-500/50'
                      : 'gsc-interactive-card'
              }`}
            >
              {cellValue === 'blue' && (
                <img
                  src={blueTeamImg}
                  alt="Blue Team X"
                  className="w-full h-full object-contain drop-shadow-[0_0_8px_rgba(56,189,248,0.5)] animate-fadeIn"
                />
              )}
              {cellValue === 'red' && (
                <img
                  src={redTeamImg}
                  alt="Red Team O"
                  className="w-full h-full object-contain drop-shadow-[0_0_8px_rgba(244,63,94,0.5)] animate-fadeIn"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* WINNER / DRAW BANNER (DISPLAYED BELOW GRID) */}
      {winner && (
        <div className={`w-full max-w-md p-5 rounded-3xl border-2 my-4 shadow-xl animate-bounce-short ${
          winner === 'draw'
            ? 'bg-gsc-surface border-gsc-border-strong text-gsc-text-primary'
            : winner === 'blue'
              ? 'bg-sky-500/15 border-sky-500 text-sky-900 dark:text-sky-200'
              : 'bg-gsc-danger-soft border-rose-500 text-gsc-danger-text'
        }`}>
          <div className="text-3xl mb-1 flex items-center justify-center">{winner === 'draw' ? <SvgEmoji name="handshake" size={32} /> : <SvgEmoji name="crown" size={32} />}</div>
          <h3 className="text-xl font-black uppercase mb-1 text-gsc-text-primary">
            {winner === 'draw' ? "IT'S A TIE / DRAW!" : `VICTORY FOR ${winner.toUpperCase()} TEAM!`}
          </h3>
          <p className="text-xs font-bold leading-relaxed text-gsc-text-secondary">
            {winner === 'draw'
              ? 'All 9 holders were filled with no 3-in-a-row combination!'
              : `${winner === 'blue' ? bluePlayer.name : redPlayer.name} connected 3 symbols in a row!`}
          </p>
        </div>
      )}

      {/* ALWAYS AVAILABLE RESET / NEW ROUND BUTTON */}
      <div className="mt-4">
        <button
          type="button"
          onClick={handleStartNewRound}
          className="gsc-btn-primary px-8 py-3.5 text-xs uppercase tracking-wider"
        >
          <span className="flex items-center gap-1.5"><SvgEmoji name="refresh" /> Start New Round</span>
        </button>
      </div>

    </div>
  );
}
