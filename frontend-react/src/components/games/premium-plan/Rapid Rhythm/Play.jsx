import React, { useState, useEffect, useMemo, useRef } from 'react';
import soundManager from '../../../../services/soundManager';
import SvgEmoji from '../../../SvgEmoji';

const DEFAULT_TRACKS = [
  {
    id: "track_1",
    name: "Synthwave Groove #1",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    answer: "SoundHelix Track 1",
    startTime: 0,
    spanTime: 30,
    endTime: 30,
    duration: 372
  },
  {
    id: "track_2",
    name: "Electropop Beat #2",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    answer: "SoundHelix Track 2",
    startTime: 0,
    spanTime: 30,
    endTime: 30,
    duration: 423
  },
  {
    id: "track_3",
    name: "Chill Lounge Anthem #3",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    answer: "SoundHelix Track 3",
    startTime: 0,
    spanTime: 30,
    endTime: 30,
    duration: 340
  },
  {
    id: "track_4",
    name: "Funky Bassline #4",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    answer: "SoundHelix Track 4",
    startTime: 0,
    spanTime: 30,
    endTime: 30,
    duration: 302
  }
];

const EQ_BARS = [40, 75, 55, 90, 60, 100, 45, 80, 65, 95, 50, 85, 70, 40, 90, 60];

function drawNextTrack(sourcePool) {
  const pool = Array.isArray(sourcePool) && sourcePool.length > 0
    ? [...sourcePool]
    : [...DEFAULT_TRACKS];
  const randomIndex = Math.floor(Math.random() * pool.length);
  const chosen = pool[randomIndex] || DEFAULT_TRACKS[0];
  pool.splice(randomIndex, 1);
  return { pool, chosen };
}

export default function RapidRhythmPlay({
  profiles = [],
  setupData = {},
  onSelectWinner: _onSelectWinner,
  viewRole = 'host',
  syncedPublicState = null,
  onSyncState,
}) {
  const isAudience = viewRole === 'audience';

  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 1;
  const numPlayers = Array.isArray(profiles) && profiles.length > 0 ? profiles.length : 1;
  const totalMatchRounds = numPlayers * roundsPerPlayer;

  const initialPool = useMemo(() => {
    const rawTracks = setupData?.tracks;
    if (Array.isArray(rawTracks) && rawTracks.length > 0) {
      return rawTracks.map((t, idx) => ({
        id: t.id || `track_${idx}`,
        name: t.name || `Track #${idx + 1}`,
        audioUrl: t.audioUrl || t.url || t.src || '',
        answer: t.answer || t.name || `Song #${idx + 1}`,
        startTime: Math.max(0, parseInt(t.startTime, 10) || 0),
        spanTime: Math.max(1, parseInt(t.spanTime, 10) || 30),
        endTime: Math.max(1, parseInt(t.endTime, 10) || ((parseInt(t.startTime, 10) || 0) + (parseInt(t.spanTime, 10) || 30))),
        duration: Math.max(1, parseInt(t.duration, 10) || 30)
      })).filter(t => t.audioUrl && t.audioUrl.trim().length > 0);
    }

    const rawPool = setupData?.media_pool || setupData?.mediaPool;
    if (Array.isArray(rawPool) && rawPool.length > 0) {
      return rawPool.map((url, idx) => ({
        id: `track_${idx}`,
        name: `Track #${idx + 1}`,
        audioUrl: url,
        answer: `Song #${idx + 1}`,
        startTime: 0,
        spanTime: 30,
        endTime: 30,
        duration: 30
      }));
    }
    return [...DEFAULT_TRACKS];
  }, [setupData]);

  // Host state
  const [roundState, setRoundState] = useState(() => {
    const { pool, chosen } = drawNextTrack(initialPool);
    return {
      workingPool: pool,
      currentTrack: chosen,
      roundNumber: 1,
      isMatchFinished: false,
      isAnswerRevealed: false,
    };
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => roundState.currentTrack?.startTime || 0);
  const [syncedPlaybackPos, setSyncedPlaybackPos] = useState(() => roundState.currentTrack?.startTime || 0);
  const [playbackNonce, setPlaybackNonce] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [audioError, setAudioError] = useState('');

  // Audience local progress display
  const [audienceTime, setAudienceTime] = useState(0);
  const lastAudienceNonceRef = useRef(-1);
  const lastAudienceTrackRef = useRef('');
  const onSyncStateRef = useRef(onSyncState);

  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      soundManager.stopAll({ fromRemote: isAudience });
    };
  }, [isAudience]);

  // Host: emit strictly separated publicState (NEVER include title/answer before reveal) and hostSecret
  useEffect(() => {
    if (isAudience) return;

    const { currentTrack, roundNumber, isMatchFinished, isAnswerRevealed } = roundState;
    const startSec = currentTrack?.startTime || 0;
    const endSec = currentTrack?.endTime || (startSec + (currentTrack?.spanTime || 30));
    const spanSec = Math.max(1, endSec - startSec);

    const publicState = {
      game: 'rapid-rhythm',
      roundNumber,
      totalMatchRounds,
      numPlayers,
      roundsPerPlayer,
      isMatchFinished,
      trackId: currentTrack?.id || '',
      audioUrl: currentTrack?.audioUrl || '',
      startSec,
      endSec,
      spanSec,
      isPlaying,
      playbackPosition: syncedPlaybackPos,
      playbackNonce,
      volume,
      isAnswerRevealed,
      revealedAnswer: isAnswerRevealed ? (currentTrack?.answer || '') : null,
    };

    const hostSecret =
      !isMatchFinished && currentTrack
        ? {
            title: `Rapid Rhythm · Song ${Math.min(roundNumber, totalMatchRounds)} of ${totalMatchRounds}`,
            answer: currentTrack.answer || currentTrack.name || 'Sin respuesta configurada',
            hint: `Fragmento: ${startSec}s → ${endSec}s (${spanSec}s)`,
            details: isAnswerRevealed
              ? 'Título ya revelado en la Pantalla del Público.'
              : 'Oculto en la Pantalla del Público hasta pulsar "Reveal Answer".',
          }
        : null;

    onSyncStateRef.current?.({ publicState, hostSecret });
  }, [
    isAudience,
    roundState,
    totalMatchRounds,
    numPlayers,
    roundsPerPlayer,
    isPlaying,
    syncedPlaybackPos,
    playbackNonce,
    volume,
  ]);

  // Audience: mirror audio playback strictly respecting soundManager's audioTarget
  const audiencePub = isAudience && syncedPublicState?.game === 'rapid-rhythm' ? syncedPublicState : null;

  useEffect(() => {
    if (!isAudience || !audiencePub) return;

    soundManager.setVolume(audiencePub.volume ?? 0.8);

    if (audiencePub.isMatchFinished || !audiencePub.audioUrl) {
      soundManager.stopAll({ fromRemote: true });
      lastAudienceTrackRef.current = '';
      return;
    }

    const trackChanged = audiencePub.trackId !== lastAudienceTrackRef.current;
    const nonceChanged = audiencePub.playbackNonce !== lastAudienceNonceRef.current;

    if (trackChanged) {
      soundManager.stopAll({ fromRemote: true });
      lastAudienceTrackRef.current = audiencePub.trackId;
    }

    if (nonceChanged || trackChanged) {
      lastAudienceNonceRef.current = audiencePub.playbackNonce;
      if (audiencePub.isPlaying) {
        const startPos = Number.isFinite(Number(audiencePub.playbackPosition))
          ? Number(audiencePub.playbackPosition)
          : audiencePub.startSec;

        soundManager
          .playTrack(audiencePub.audioUrl, {
            startTime: startPos,
            endTime: audiencePub.endSec,
            volume: audiencePub.volume ?? 0.8,
            onTimeUpdate: (t) => {
              setAudienceTime(t);
            },
            onEnded: () => {
              setAudienceTime(audiencePub.startSec || 0);
            },
          })
          .catch(() => {
            // Browser autoplay may be restricted; visual equalizer & progress still run smoothly
          });
      } else {
        soundManager.pause();
      }
    }
  }, [isAudience, audiencePub]);

  // Audience fallback smooth progress timer when playing (covers muted/autoplay-blocked cases)
  useEffect(() => {
    if (!isAudience || !audiencePub?.isPlaying) return undefined;
    const startedAtMs = Date.now();
    const basePos = Number.isFinite(Number(audiencePub.playbackPosition))
      ? Number(audiencePub.playbackPosition)
      : (audiencePub.startSec || 0);
    const endSec = audiencePub.endSec || (basePos + (audiencePub.spanSec || 30));

    const timer = window.setInterval(() => {
      const activeAudio = soundManager.getActiveAudio();
      if (activeAudio && !activeAudio.paused && !activeAudio.ended) {
        setAudienceTime(activeAudio.currentTime);
      } else {
        const estimated = Math.min(endSec, basePos + (Date.now() - startedAtMs) / 1000);
        setAudienceTime(estimated);
      }
    }, 200);

    return () => window.clearInterval(timer);
  }, [isAudience, audiencePub?.isPlaying, audiencePub?.playbackNonce, audiencePub?.playbackPosition, audiencePub?.startSec, audiencePub?.endSec, audiencePub?.spanSec]);

  // Host handlers
  const togglePlayPause = () => {
    if (isAudience) return;
    const { currentTrack } = roundState;
    if (!currentTrack || !currentTrack.audioUrl) return;
    const start = currentTrack.startTime || 0;
    const end = currentTrack.endTime || (start + (currentTrack.spanTime || 30));

    if (isPlaying) {
      soundManager.pause();
      setIsPlaying(false);
      setSyncedPlaybackPos(currentTime);
      setPlaybackNonce((n) => n + 1);
    } else {
      setAudioError('');
      const resumePos = currentTime >= end || currentTime < start ? start : currentTime;
      setSyncedPlaybackPos(resumePos);
      setPlaybackNonce((n) => n + 1);
      soundManager.playTrack(currentTrack.audioUrl, {
        startTime: resumePos,
        endTime: end,
        volume,
        onTimeUpdate: (t) => {
          setCurrentTime(t);
        },
        onEnded: () => {
          setIsPlaying(false);
          setCurrentTime(start);
          setSyncedPlaybackPos(start);
          setPlaybackNonce((n) => n + 1);
        },
        onError: (err) => {
          setAudioError(`Audio error: ${err.message || 'Playback failed'}`);
          setIsPlaying(false);
          setPlaybackNonce((n) => n + 1);
        }
      }).then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        setAudioError(`Audio playback error: ${err.message}`);
        setIsPlaying(false);
      });
    }
  };

  const handleReplay = () => {
    if (isAudience) return;
    const { currentTrack } = roundState;
    if (!currentTrack || !currentTrack.audioUrl) return;
    const start = currentTrack.startTime || 0;
    const end = currentTrack.endTime || (start + (currentTrack.spanTime || 30));

    setAudioError('');
    setCurrentTime(start);
    setSyncedPlaybackPos(start);
    setPlaybackNonce((n) => n + 1);

    soundManager.playTrack(currentTrack.audioUrl, {
      startTime: start,
      endTime: end,
      volume,
      onTimeUpdate: (t) => {
        setCurrentTime(t);
      },
      onEnded: () => {
        setIsPlaying(false);
        setCurrentTime(start);
        setSyncedPlaybackPos(start);
        setPlaybackNonce((n) => n + 1);
      },
      onError: (err) => {
        setAudioError(`Audio error: ${err.message || 'Playback failed'}`);
        setIsPlaying(false);
        setPlaybackNonce((n) => n + 1);
      }
    }).then(() => {
      setIsPlaying(true);
    }).catch((err) => {
      setAudioError(`Replay error: ${err.message}`);
      setIsPlaying(false);
    });
  };

  const handleVolumeChange = (newVol) => {
    if (isAudience) return;
    const v = parseFloat(newVol);
    setVolume(v);
    soundManager.setVolume(v);
  };

  const handleToggleRevealAnswer = () => {
    if (isAudience) return;
    const nextRevealed = !roundState.isAnswerRevealed;
    setRoundState((prev) => ({ ...prev, isAnswerRevealed: nextRevealed }));
    if (nextRevealed && soundManager.playDynamicSfx('rapidrhythm', 'reveal_answer', 0.9)) {
      setIsPlaying(false);
      setSyncedPlaybackPos(currentTime);
      setPlaybackNonce((n) => n + 1);
    }
  };

  const handleNextTrack = () => {
    if (isAudience) return;
    soundManager.stopAll();

    if (roundState.roundNumber >= totalMatchRounds) {
      setRoundState((prev) => ({ ...prev, isMatchFinished: true }));
      setIsPlaying(false);
      setPlaybackNonce((n) => n + 1);
      return;
    }

    const sourcePool = roundState.workingPool.length > 0 ? roundState.workingPool : initialPool;
    const { pool, chosen } = drawNextTrack(sourcePool);
    const nextStart = chosen?.startTime || 0;

    setRoundState((prev) => ({
      workingPool: pool,
      currentTrack: chosen,
      roundNumber: prev.roundNumber + 1,
      isMatchFinished: false,
      isAnswerRevealed: false,
    }));
    setIsPlaying(false);
    setCurrentTime(nextStart);
    setSyncedPlaybackPos(nextStart);
    setPlaybackNonce((n) => n + 1);
    setAudioError('');
  };

  // =========================================================================
  // AUDIENCE VIEW (EQUALIZER + SYNCED PLAYBACK STATE — ZERO SPOILERS)
  // =========================================================================
  if (isAudience) {
    if (!audiencePub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="music" size={36} className="mb-3 text-gsc-gold-text" />
          <p className="text-sm font-bold">Preparando Rapid Rhythm…</p>
        </div>
      );
    }

    const pubStart = audiencePub.startSec || 0;
    const pubEnd = audiencePub.endSec || (pubStart + (audiencePub.spanSec || 30));
    const pubSpan = Math.max(1, pubEnd - pubStart);
    const activePos = audiencePub.isPlaying
      ? audienceTime
      : (Number.isFinite(Number(audiencePub.playbackPosition)) ? Number(audiencePub.playbackPosition) : pubStart);
    const pubElapsed = Math.max(0, Math.min(pubSpan, activePos - pubStart));
    const pubProgress = Math.min(100, Math.max(0, (pubElapsed / pubSpan) * 100));

    return (
      <div className="w-full flex flex-col items-center justify-center text-center animate-fadeIn select-none text-gsc-text-primary">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs sm:text-sm font-black text-gsc-gold-text uppercase tracking-widest bg-gsc-gold-soft px-4 py-1.5 rounded-full border border-amber-600/35 shadow-sm flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="music" /> Rapid Rhythm</span>
            <span>•</span>
            <span>Song {Math.min(audiencePub.roundNumber, audiencePub.totalMatchRounds)} of {audiencePub.totalMatchRounds}</span>
          </span>
        </div>

        {audiencePub.isMatchFinished ? (
          <div className="w-full max-w-[720px] min-h-[380px] gsc-panel border-2 border-amber-500 p-8 flex flex-col items-center justify-center gap-4 animate-fadeIn text-center">
            <div className="w-16 h-16 rounded-2xl bg-gsc-gold-soft border border-amber-600/35 flex items-center justify-center text-4xl shadow-inner">
              <SvgEmoji name="trophy" size={40} />
            </div>
            <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
              ALL RAPID RHYTHM ROUNDS COMPLETED!
            </h3>
            <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
              All {audiencePub.totalMatchRounds} scheduled song clips have been played.
            </p>
          </div>
        ) : (
          <div className="w-full max-w-[720px] flex flex-col items-center gap-5">
            {/* MYSTERY / REVEALED ANSWER CARD */}
            <div className="w-full gsc-panel border-2 border-gsc-border-strong p-6 sm:p-8 flex flex-col items-center gap-4">
              <div className="flex items-center justify-between w-full gap-2 flex-wrap">
                <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-3 py-1 rounded-lg border border-indigo-500/30">
                  Track #{audiencePub.roundNumber} Clue
                </span>
                <span className="text-xs font-black text-gsc-gold-text bg-gsc-gold-soft px-3 py-1 rounded-lg border border-amber-600/35">
                  <span className="inline-flex items-center gap-1">
                    <SvgEmoji name="stopwatch" /> {pubSpan}s Clip
                  </span>
                </span>
              </div>

              <div
                className={`w-full min-h-[110px] rounded-2xl flex flex-col items-center justify-center p-5 transition-all duration-300 border ${
                  audiencePub.isAnswerRevealed
                    ? 'bg-gsc-success-soft border-emerald-600 shadow-md'
                    : 'bg-gsc-inset border-gsc-border-subtle shadow-inner'
                }`}
              >
                {audiencePub.isAnswerRevealed && audiencePub.revealedAnswer ? (
                  <div className="animate-fadeIn space-y-1">
                    <span className="text-xs font-black text-gsc-success-text uppercase tracking-widest block">
                      <SvgEmoji name="sparkles" className="mr-1.5 inline" /> Song Title:
                    </span>
                    <h4 className="text-2xl md:text-4xl font-black text-gsc-text-primary tracking-wide">
                      {audiencePub.revealedAnswer}
                    </h4>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="text-3xl inline-flex items-center justify-center text-gsc-text-secondary">
                      <SvgEmoji name="lock" size={28} />
                    </span>
                    <div className="text-left">
                      <span className="text-lg sm:text-xl font-black text-gsc-text-secondary tracking-widest">
                        ••••••••••••••••••••
                      </span>
                      <span className="text-xs text-gsc-text-muted block font-bold uppercase">
                        Listen closely &amp; guess the song!
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* EQUALIZER + PROGRESS BAR */}
            <div className="w-full gsc-card p-6 sm:p-8 flex flex-col gap-5">
              <div className="flex items-center justify-center">
                <span
                  className={`text-xs font-black uppercase tracking-wider px-3.5 py-1.5 rounded-full border inline-flex items-center gap-2 ${
                    audiencePub.isPlaying
                      ? 'bg-gsc-success-soft border-emerald-500/45 text-gsc-success-text'
                      : 'bg-gsc-inset border-gsc-border-subtle text-gsc-text-muted'
                  }`}
                >
                  <SvgEmoji name={audiencePub.isPlaying ? 'music' : 'pause'} size={14} />
                  <span>{audiencePub.isPlaying ? 'Now Playing…' : 'Paused / Ready'}</span>
                </span>
              </div>

              <div className="h-24 flex items-end justify-center gap-2 px-4 bg-[#101422] rounded-2xl border-2 border-gsc-border-strong overflow-hidden py-4">
                {EQ_BARS.map((h, i) => (
                  <div
                    key={i}
                    className={`w-3 rounded-full transition-all duration-150 ${
                      audiencePub.isPlaying
                        ? 'bg-gradient-to-t from-indigo-500 via-purple-500 to-amber-400 animate-pulse'
                        : 'bg-slate-700 h-2'
                    }`}
                    style={{
                      height: audiencePub.isPlaying ? `${Math.max(15, h * (i % 2 === 0 ? 0.9 : 1.1))}%` : '8px',
                      animationDelay: `${i * 70}ms`
                    }}
                  />
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono font-bold text-gsc-text-secondary px-1">
                  <span>{Math.round(pubElapsed)}s / {pubSpan}s</span>
                  <span className="text-gsc-accent-text font-black">Audio Clip</span>
                </div>

                <div className="w-full h-3.5 bg-gsc-inset rounded-full overflow-hidden border border-gsc-border-strong relative">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-600 via-purple-600 to-amber-500 transition-all duration-150 rounded-full"
                    style={{ width: `${pubProgress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // HOST VIEW (FULL PLAYBACK CONTROLS + SINGLE-SCREEN COMPATIBLE)
  // =========================================================================
  const { workingPool, currentTrack, roundNumber, isMatchFinished, isAnswerRevealed } = roundState;

  const startSec = currentTrack?.startTime || 0;
  const endSec = currentTrack?.endTime || (startSec + (currentTrack?.spanTime || 30));
  const spanSec = Math.max(1, endSec - startSec);
  const elapsedInSpan = Math.max(0, Math.min(spanSec, currentTime - startSec));
  const progressPercent = Math.min(100, Math.max(0, (elapsedInSpan / spanSec) * 100));

  return (
    <div className="w-full flex flex-col items-center justify-center text-center animate-fadeIn select-none text-gsc-text-primary">

      {/* HEADER STATUS / BADGES */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs font-black text-gsc-gold-text uppercase tracking-widest bg-gsc-gold-soft px-3.5 py-1 rounded-full border border-amber-600/35 shadow-sm flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5"><SvgEmoji name="music" /> Rapid Rhythm</span>
          <span>•</span>
          <span>Song {Math.min(roundNumber, totalMatchRounds)} of {totalMatchRounds}</span>
        </span>
        <span className="text-[11px] font-bold text-gsc-text-secondary bg-gsc-elevated px-3 py-1 rounded-full border border-gsc-border-subtle">
          Remaining in Pool: {workingPool.length}
        </span>
      </div>

      {isMatchFinished ? (
        <div className="w-full max-w-[680px] min-h-[380px] gsc-panel border-2 border-amber-500 p-8 flex flex-col items-center justify-center gap-4 animate-fadeIn text-center">
          <div className="w-16 h-16 rounded-2xl bg-gsc-gold-soft border border-amber-600/35 flex items-center justify-center text-4xl shadow-inner animate-bounce">
            <SvgEmoji name="trophy" size={40} />
          </div>
          <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
            ALL RAPID RHYTHM ROUNDS COMPLETED!
          </h3>
          <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
            All {totalMatchRounds} scheduled song clips have been played ({numPlayers} competitor(s) × {roundsPerPlayer} round/player). Award points above or proceed to the winner stage!
          </p>
          <div className="flex items-center gap-2 text-[11px] font-bold text-gsc-text-secondary mt-2 bg-gsc-elevated px-4 py-2 rounded-xl border border-gsc-border-subtle">
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="flag" /> Ready for Winner Announcement or Next Minigame</span>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-[680px] flex flex-col items-center gap-5">

          {/* AUDIO ERROR ALERT */}
          {audioError && (
            <div className="w-full bg-gsc-danger-soft border border-gsc-danger text-gsc-danger-text text-xs p-3 rounded-2xl font-bold flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5"><SvgEmoji name="warning" /> {audioError}</span>
              <button
                type="button"
                onClick={() => setAudioError('')}
                className="text-gsc-danger-text hover:opacity-80 font-bold ml-2 cursor-pointer"
              >
                <SvgEmoji name="close" />
              </button>
            </div>
          )}

          {/* HIDDEN / REVEALABLE ANSWER CARD */}
          <div className="w-full gsc-panel border-2 border-gsc-border-strong p-6 relative overflow-hidden flex flex-col items-center gap-4">
            <div className="flex items-center justify-between w-full z-10 gap-2 flex-wrap">
              <span className="text-[10px] font-black text-gsc-accent-text uppercase tracking-widest bg-gsc-accent-soft px-3 py-1 rounded-lg border border-indigo-500/30">
                Track #{roundNumber} Clue
              </span>
              <span className="text-[10px] font-black text-gsc-gold-text bg-gsc-gold-soft px-3 py-1 rounded-lg border border-amber-600/35">
                <span className="inline-flex items-center gap-1"><SvgEmoji name="stopwatch" /> {startSec}s <SvgEmoji name="arrow-right" /> {endSec}s ({spanSec}s Clip)</span>
              </span>
            </div>

            <div className={`w-full min-h-[90px] rounded-2xl flex flex-col items-center justify-center p-4 transition-all duration-300 z-10 border ${
              isAnswerRevealed
                ? 'bg-gsc-success-soft border-emerald-600 shadow-md'
                : 'bg-gsc-inset border-gsc-border-subtle shadow-inner'
            }`}>
              {isAnswerRevealed ? (
                <div className="animate-fadeIn space-y-1">
                  <span className="text-[10px] font-black text-gsc-success-text uppercase tracking-widest block">
                    <SvgEmoji name="sparkles" className="mr-1.5 inline" /> Correct Answer:
                  </span>
                  <h4 className="text-xl md:text-2xl font-black text-gsc-text-primary tracking-wide">
                    {currentTrack?.answer || "No answer configured"}
                  </h4>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <span className="text-2xl inline-flex items-center justify-center text-gsc-text-secondary"><SvgEmoji name="lock" /></span>
                  <div className="text-left">
                    <span className="text-base font-black text-gsc-text-secondary tracking-widest">
                      ••••••••••••••••••••
                    </span>
                    <span className="text-[10px] text-gsc-text-muted block font-bold uppercase">
                      Answer is currently hidden from contestants
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleRevealAnswer}
              className={`z-10 px-6 py-2.5 text-xs uppercase tracking-wider ${
                isAnswerRevealed ? 'gsc-btn-secondary' : 'gsc-btn-gold'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {isAnswerRevealed ? (
                  <><SvgEmoji name="monkey-hide" /> Hide Answer</>
                ) : (
                  <><SvgEmoji name="eye" /> Reveal Answer</>
                )}
              </span>
            </button>
          </div>

          {/* AUDIO PLAYER ENGINE & EQUALIZER VISUALIZER */}
          <div className="w-full gsc-card p-6 flex flex-col gap-5">
            <div className="h-16 flex items-end justify-center gap-1.5 px-4 bg-[#101422] rounded-2xl border-2 border-gsc-border-strong overflow-hidden py-3">
              {EQ_BARS.map((h, i) => (
                <div
                  key={i}
                  className={`w-2.5 rounded-full transition-all duration-150 ${
                    isPlaying
                      ? 'bg-gradient-to-t from-indigo-500 via-purple-500 to-amber-400 animate-pulse'
                      : 'bg-slate-700 h-2'
                  }`}
                  style={{
                    height: isPlaying ? `${Math.max(15, h * (i % 2 === 0 ? 0.9 : 1.1))}%` : '8px',
                    animationDelay: `${i * 70}ms`
                  }}
                />
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono font-bold text-gsc-text-secondary px-1">
                <span>{Math.round(elapsedInSpan)}s / {spanSec}s</span>
                <span className="text-gsc-accent-text font-black">Segment: [{startSec}s - {endSec}s]</span>
              </div>

              <div className="w-full h-3 bg-gsc-inset rounded-full overflow-hidden border border-gsc-border-strong relative">
                <div
                  className="h-full bg-gradient-to-r from-indigo-600 via-purple-600 to-amber-500 transition-all duration-100 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-gsc-border-subtle">
              <button
                type="button"
                onClick={handleReplay}
                className="gsc-btn-secondary px-4 py-2.5 text-xs uppercase tracking-wider"
                title="Restart clip from configured start time"
              >
                <span className="inline-flex items-center gap-1.5"><SvgEmoji name="previous" /> Replay ({startSec}s)</span>
              </button>

              <button
                type="button"
                onClick={togglePlayPause}
                className={`px-8 py-3.5 text-sm uppercase tracking-wider ${
                  isPlaying ? 'gsc-btn-danger' : 'gsc-btn-success'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  {isPlaying ? (
                    <><SvgEmoji name="pause" /> Pause Clip</>
                  ) : (
                    <><SvgEmoji name="play" /> Play Clip</>
                  )}
                </span>
              </button>

              <div className="flex items-center gap-2 bg-gsc-elevated px-3 py-2 rounded-xl border border-gsc-border-subtle">
                <SvgEmoji name="speaker" className="text-xs" />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => handleVolumeChange(e.target.value)}
                  className="w-20 h-2 bg-gsc-inset rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            </div>
          </div>

          <div className="w-full">
            <button
              type="button"
              onClick={handleNextTrack}
              className="gsc-btn-primary w-full py-4 px-8 text-sm uppercase tracking-wider"
            >
              <span className="inline-flex items-center gap-1.5">
                {roundNumber >= totalMatchRounds ? (
                  <><SvgEmoji name="flag" /> Finish Match</>
                ) : (
                  <>Next Song <SvgEmoji name="arrow-right" /></>
                )}
              </span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
