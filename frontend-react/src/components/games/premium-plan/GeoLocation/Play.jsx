import React, { useState, useEffect, useMemo, useRef } from 'react';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

// Default rich landmarks pool with 3 high-quality, verified public images per location
const DEFAULT_LOCATIONS = [
  {
    location_name: "Chichen Itza, Mexico",
    images: [
      "https://images.unsplash.com/photo-1518638150340-f706e86654de?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1568402102990-bc541580b59f?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1599837565318-67429bde7162?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Colosseum (Rome), Italy",
    images: [
      "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1515542622106-78bda8ba0e5b?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1529260830199-42c24126f198?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Machu Picchu, Peru",
    images: [
      "https://images.unsplash.com/photo-1526392060635-9d6019884377?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1587595431973-160d0d94add1?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1509299349698-dd22323b5963?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Eiffel Tower (Paris), France",
    images: [
      "https://images.unsplash.com/photo-1511739001486-6bfe10ce785f?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1549144511-f099e773c147?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Taj Mahal (Agra), India",
    images: [
      "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1585506942812-e72b29cef752?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Great Wall of China, China",
    images: [
      "https://images.unsplash.com/photo-1508804185872-d7badad00f7d?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1547981609-4b6bfe67ca0b?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Statue of Liberty (New York), USA",
    images: [
      "https://images.unsplash.com/photo-1605130284535-11dd9eedc58a?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1543783207-ec64e4d95325?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1503572327579-b5c6afe5c5c5?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Christ the Redeemer (Rio de Janeiro), Brazil",
    images: [
      "https://images.unsplash.com/photo-1598970434795-0c54fe7c0648?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1516306580123-e6e52b1b7b5f?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Pyramids of Giza, Egypt",
    images: [
      "https://images.unsplash.com/photo-1503177119275-0aa32b3a9368?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1539650116574-8efeb43e2750?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1568322445389-f64ac2515020?auto=format&fit=crop&w=1200&q=80"
    ]
  },
  {
    location_name: "Sydney Opera House, Australia",
    images: [
      "https://images.unsplash.com/photo-1624138784614-87fd1b6528f8?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1523428096881-5bd79d04330f?auto=format&fit=crop&w=1200&q=80"
    ]
  }
];

const FALLBACK_LOCATION_SVG =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="680" height="380" viewBox="0 0 24 24" fill="none" stroke="%236366f1" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';

function drawNextLocation(sourcePool) {
  const pool = Array.isArray(sourcePool) && sourcePool.length > 0
    ? [...sourcePool]
    : [...DEFAULT_LOCATIONS];
  const randomIndex = Math.floor(Math.random() * pool.length);
  const chosen = pool[randomIndex] || DEFAULT_LOCATIONS[0];
  pool.splice(randomIndex, 1);
  return { pool, chosen };
}

export default function GeoLocationPlay({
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
    const rawLocations = setupData?.locations;
    if (Array.isArray(rawLocations) && rawLocations.length > 0) {
      const valid = rawLocations
        .map(loc => ({
          location_name: loc.location_name || loc.locationName || 'Unknown Location',
          images: Array.isArray(loc.images) && loc.images.length > 0 ? loc.images : []
        }))
        .filter(loc => loc.images.length > 0);

      if (valid.length > 0) return valid;
    }
    return DEFAULT_LOCATIONS;
  }, [setupData]);

  const [roundState, setRoundState] = useState(() => {
    const { pool, chosen } = drawNextLocation(initialPool);
    return {
      workingPool: pool,
      currentLocation: chosen,
      currentImageIndex: 0,
      isRoundActive: false,
      isAnswerRevealed: false,
      roundNumber: 1,
      isMatchFinished: false,
    };
  });

  const [loadedImageUrl, setLoadedImageUrl] = useState('');

  const onSyncStateRef = useRef(onSyncState);
  useEffect(() => {
    onSyncStateRef.current = onSyncState;
  }, [onSyncState]);

  // Emit strictly separated publicState (NEVER include location_name until revealed) and hostSecret
  useEffect(() => {
    if (isAudience) return;

    const {
      currentLocation,
      currentImageIndex,
      isRoundActive,
      isAnswerRevealed,
      roundNumber,
      isMatchFinished,
    } = roundState;

    const imagesCount = currentLocation?.images?.length || 1;
    const currentImageSrc = isRoundActive ? (currentLocation?.images?.[currentImageIndex] || '') : '';

    const publicState = {
      game: 'geolocation',
      roundNumber,
      totalMatchRounds,
      numPlayers,
      roundsPerPlayer,
      isRoundActive,
      isMatchFinished,
      currentImageIndex,
      imagesCount,
      currentImageSrc,
      isAnswerRevealed,
      revealedLocationName: isAnswerRevealed ? (currentLocation?.location_name || '') : null,
    };

    const hostSecret =
      !isMatchFinished && currentLocation
        ? {
            title: `GeoLocation · Round ${Math.min(roundNumber, totalMatchRounds)} of ${totalMatchRounds}`,
            answer: currentLocation.location_name || 'Unknown Location',
            hint: `Pista visual ${currentImageIndex + 1} de ${imagesCount}`,
            details: !isRoundActive
              ? 'Pantalla del Público en espera hasta pulsar "Start Round".'
              : isAnswerRevealed
                ? 'Ubicación ya revelada en la Pantalla del Público.'
                : 'Oculta en la Pantalla del Público hasta pulsar "Reveal Answer".',
          }
        : null;

    onSyncStateRef.current?.({ publicState, hostSecret });
  }, [isAudience, roundState, totalMatchRounds, numPlayers, roundsPerPlayer]);

  const handleStartRound = () => {
    if (isAudience) return;
    setRoundState((prev) => ({
      ...prev,
      isRoundActive: true,
      isAnswerRevealed: false,
      currentImageIndex: 0,
    }));
    soundManager.playDynamicSfx('geolocation', 'start_game', 0.85);
  };

  const handleNextImage = () => {
    if (isAudience) return;
    const imgs = roundState.currentLocation?.images;
    if (!imgs || roundState.currentImageIndex >= imgs.length - 1) return;
    setRoundState((prev) => ({
      ...prev,
      currentImageIndex: prev.currentImageIndex + 1,
    }));
    soundManager.playDynamicSfx('geolocation', 'next_image', 0.75);
  };

  const handleRevealAnswer = () => {
    if (isAudience) return;
    setRoundState((prev) => ({ ...prev, isAnswerRevealed: true }));
    soundManager.playDynamicSfx('geolocation', 'reveal_answer', 0.9);
  };

  const handleNextRound = () => {
    if (isAudience) return;
    if (roundState.roundNumber >= totalMatchRounds) {
      setRoundState((prev) => ({
        ...prev,
        isMatchFinished: true,
        isRoundActive: false,
      }));
      return;
    }

    const sourcePool = roundState.workingPool.length > 0 ? roundState.workingPool : initialPool;
    const { pool, chosen } = drawNextLocation(sourcePool);

    setRoundState((prev) => ({
      workingPool: pool,
      currentLocation: chosen,
      currentImageIndex: 0,
      isAnswerRevealed: false,
      isRoundActive: false,
      roundNumber: prev.roundNumber + 1,
      isMatchFinished: false,
    }));
  };

  // =========================================================================
  // AUDIENCE VIEW (STRICTLY READ-ONLY FROM syncedPublicState — ZERO SPOILERS)
  // =========================================================================
  if (isAudience) {
    const pub = syncedPublicState?.game === 'geolocation' ? syncedPublicState : null;

    if (!pub) {
      return (
        <div className="w-full flex flex-col items-center justify-center p-8 text-center animate-fadeIn max-w-2xl mx-auto text-gsc-text-secondary">
          <SvgEmoji name="globe" size={36} className="mb-3 text-gsc-gold-text" />
          <p className="text-sm font-bold">Preparando GeoLocation…</p>
        </div>
      );
    }

    const isImgLoaded = Boolean(pub.currentImageSrc) && loadedImageUrl === pub.currentImageSrc;

    return (
      <div className="w-full flex flex-col items-center justify-center text-center animate-fadeIn select-none text-gsc-text-primary">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs sm:text-sm font-black text-gsc-gold-text uppercase tracking-widest bg-gsc-gold-soft px-4 py-1.5 rounded-full border border-amber-600/35 shadow-sm flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="globe" /> GeoLocation Premium</span>
            <span>•</span>
            <span>Round {Math.min(pub.roundNumber, pub.totalMatchRounds)} of {pub.totalMatchRounds}</span>
          </span>
        </div>

        {pub.isMatchFinished ? (
          <div className="w-full max-w-[720px] h-[380px] gsc-panel border-2 border-amber-500 p-8 flex flex-col items-center justify-center gap-4 animate-fadeIn text-center">
            <div className="w-16 h-16 rounded-2xl bg-gsc-gold-soft border border-amber-600/35 flex items-center justify-center text-4xl shadow-inner">
              <SvgEmoji name="trophy" size={40} />
            </div>
            <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
              ALL GEOLOCATION ROUNDS COMPLETED!
            </h3>
            <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
              All {pub.totalMatchRounds} scheduled rounds have concluded.
            </p>
          </div>
        ) : !pub.isRoundActive ? (
          <div className="w-full max-w-[720px] h-[380px] gsc-panel border-2 border-gsc-border-strong p-8 flex flex-col items-center justify-center gap-5 animate-fadeIn text-center">
            <div className="w-20 h-20 rounded-3xl bg-gsc-accent-soft border border-indigo-500/35 flex items-center justify-center text-4xl shadow-inner">
              <SvgEmoji name="compass" size={40} />
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-black text-gsc-accent-text uppercase tracking-widest block">
                Round {pub.roundNumber} of {pub.totalMatchRounds}
              </span>
              <h3 className="text-2xl md:text-3xl font-black text-gsc-text-primary uppercase tracking-tight">
                Get Ready for the Next Mystery Location!
              </h3>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center gap-4">
            <div className="w-full max-w-[720px] h-[400px] rounded-3xl overflow-hidden relative border-2 border-gsc-border-strong bg-gsc-stage-3d shadow-xl flex items-center justify-center">
              {!isImgLoaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gsc-stage-3d z-10">
                  <div className="w-8 h-8 border-3 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
                  <span className="text-[10px] font-bold text-slate-300 tracking-wider uppercase">Loading Location Clue…</span>
                </div>
              )}

              <img
                src={pub.currentImageSrc}
                alt={`Clue ${pub.currentImageIndex + 1}`}
                onLoad={() => setLoadedImageUrl(pub.currentImageSrc)}
                onError={(e) => {
                  setLoadedImageUrl(pub.currentImageSrc);
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_LOCATION_SVG;
                }}
                className={`w-full h-full object-cover transition-opacity duration-300 ${
                  isImgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />

              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 shadow-lg">
                <span className="text-xs font-black text-white tracking-wider">
                  <SvgEmoji name="camera" className="mr-1.5 inline" /> {pub.currentImageIndex + 1} / {pub.imagesCount}
                </span>
              </div>
            </div>

            <div className="w-full max-w-[720px] gsc-card p-4 flex flex-col items-center justify-center gap-2">
              <span className="text-[10px] font-black text-gsc-text-secondary uppercase tracking-widest">
                Location Mystery Answer
              </span>

              {pub.isAnswerRevealed && pub.revealedLocationName ? (
                <div className="w-full text-center py-3 px-4 rounded-xl bg-gsc-success-soft border border-emerald-600/40 animate-fadeIn">
                  <span className="text-xl md:text-2xl font-black text-gsc-success-text tracking-wide flex items-center justify-center gap-2">
                    <SvgEmoji name="monument" />
                    <span>{pub.revealedLocationName}</span>
                  </span>
                </div>
              ) : (
                <div className="w-full text-center py-3 px-4 rounded-xl bg-gsc-inset border border-gsc-border-subtle text-gsc-text-muted text-sm font-bold flex items-center justify-center gap-2 select-none">
                  <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lock" /> Answer Hidden</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // HOST VIEW (FULL CONTROLS + SINGLE-SCREEN COMPATIBLE)
  // =========================================================================
  const {
    workingPool,
    currentLocation,
    currentImageIndex,
    isRoundActive,
    isAnswerRevealed,
    roundNumber,
    isMatchFinished,
  } = roundState;

  const imagesCount = currentLocation?.images?.length || 1;
  const isLastImage = currentImageIndex >= imagesCount - 1;
  const currentImageSrc = currentLocation?.images?.[currentImageIndex] || '';
  const imageLoaded = Boolean(currentImageSrc) && loadedImageUrl === currentImageSrc;

  return (
    <div className="w-full flex flex-col items-center justify-center text-center animate-fadeIn select-none text-gsc-text-primary">

      {/* HEADER STATUS / BADGES */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs font-black text-gsc-gold-text uppercase tracking-widest bg-gsc-gold-soft px-3.5 py-1 rounded-full border border-amber-600/35 shadow-sm flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5"><SvgEmoji name="globe" /> GeoLocation Premium</span>
          <span>•</span>
          <span>Round {Math.min(roundNumber, totalMatchRounds)} of {totalMatchRounds}</span>
        </span>
        <span className="text-[11px] font-bold text-gsc-text-secondary bg-gsc-elevated px-3 py-1 rounded-full border border-gsc-border-subtle">
          Unseen Locations Pool: {workingPool.length}
        </span>
      </div>

      {isMatchFinished ? (
        <div className="w-full max-w-[680px] h-[380px] gsc-panel border-2 border-amber-500 p-8 flex flex-col items-center justify-center gap-4 animate-fadeIn text-center">
          <div className="w-16 h-16 rounded-2xl bg-gsc-gold-soft border border-amber-600/35 flex items-center justify-center text-4xl shadow-inner animate-bounce">
            <SvgEmoji name="trophy" size={40} />
          </div>
          <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
            ALL GEOLOCATION ROUNDS COMPLETED!
          </h3>
          <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
            All {totalMatchRounds} scheduled rounds have concluded ({numPlayers} competitor(s) × {roundsPerPlayer} round/player). Adjust final scores above or proceed to the next game!
          </p>
          <div className="flex items-center gap-2 text-[11px] font-bold text-gsc-text-secondary mt-2 bg-gsc-elevated px-4 py-2 rounded-xl border border-gsc-border-subtle">
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="flag" /> Ready for Winner Announcement or Next Minigame</span>
          </div>
        </div>
      ) : !isRoundActive ? (
        <div className="w-full max-w-[680px] h-[380px] gsc-panel border-2 border-gsc-border-strong p-8 flex flex-col items-center justify-center gap-5 animate-fadeIn text-center relative overflow-hidden group">
          <div className="w-20 h-20 rounded-3xl bg-gsc-accent-soft border border-indigo-500/35 flex items-center justify-center text-4xl shadow-inner group-hover:scale-105 transition-transform duration-300">
            <SvgEmoji name="compass" size={40} />
          </div>

          <div className="space-y-1.5 z-10">
            <span className="text-[10px] font-black text-gsc-accent-text uppercase tracking-widest block">
              Round {roundNumber} of {totalMatchRounds}
            </span>
            <h3 className="text-xl md:text-2xl font-black text-gsc-text-primary uppercase tracking-tight">
              Ready to Explore the Mystery Location?
            </h3>
            <p className="text-xs font-medium text-gsc-text-secondary max-w-sm mx-auto leading-relaxed">
              Decide which competitor will play this round. When ready, press start to reveal the first clue image.
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartRound}
            className="gsc-btn-gold z-10 px-8 py-3.5 text-xs uppercase tracking-wider font-mono"
          >
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="rocket" /> Start Round</span>
          </button>
        </div>
      ) : (
        <div className="w-full flex flex-col items-center gap-4">
          <div className="w-full max-w-[680px] h-[380px] rounded-3xl overflow-hidden relative border-2 border-gsc-border-strong bg-gsc-stage-3d shadow-xl flex items-center justify-center group">
            {!imageLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gsc-stage-3d z-10">
                <div className="w-8 h-8 border-3 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
                <span className="text-[10px] font-bold text-slate-300 tracking-wider uppercase">Loading Location Clue...</span>
              </div>
            )}

            <img
              src={currentImageSrc}
              alt={`Clue ${currentImageIndex + 1}`}
              onLoad={() => setLoadedImageUrl(currentImageSrc)}
              onError={(e) => {
                setLoadedImageUrl(currentImageSrc);
                e.currentTarget.onerror = null;
                e.currentTarget.src = FALLBACK_LOCATION_SVG;
              }}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 shadow-lg">
              <span className="text-xs font-black text-white tracking-wider">
                <SvgEmoji name="camera" className="mr-1.5 inline" /> {currentImageIndex + 1} / {imagesCount}
              </span>
            </div>
          </div>

          <div className="w-full max-w-[680px] gsc-card p-4 flex flex-col items-center justify-center gap-2 transition-all">
            <span className="text-[10px] font-black text-gsc-text-secondary uppercase tracking-widest">
              Location Mystery Answer
            </span>

            {isAnswerRevealed ? (
              <div className="w-full text-center py-2.5 px-4 rounded-xl bg-gsc-success-soft border border-emerald-600/40 animate-fadeIn">
                <span className="text-lg md:text-xl font-black text-gsc-success-text tracking-wide flex items-center justify-center gap-2">
                  <SvgEmoji name="monument" />
                  <span>{currentLocation?.location_name || 'Secret Location'}</span>
                </span>
              </div>
            ) : (
              <div className="w-full text-center py-2.5 px-4 rounded-xl bg-gsc-inset border border-gsc-border-subtle text-gsc-text-muted text-sm font-bold flex items-center justify-center gap-2 select-none">
                <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lock" /> Answer Hidden</span>
              </div>
            )}
          </div>

          <div className="w-full max-w-[680px] grid grid-cols-1 sm:grid-cols-2 gap-3 z-10">
            <button
              type="button"
              onClick={handleNextImage}
              disabled={isLastImage}
              className={`py-3.5 px-6 text-xs uppercase tracking-wider ${
                isLastImage ? 'gsc-btn-secondary opacity-60 cursor-not-allowed' : 'gsc-btn-primary'
              }`}
            >
              {isLastImage ? (
                <>
                  <span>Last Image</span>
                  <SvgEmoji name="prohibited" />
                </>
              ) : (
                <>
                  <span>Next Image</span>
                  <SvgEmoji name="arrow-right" />
                </>
              )}
            </button>

            {!isAnswerRevealed ? (
              <button
                type="button"
                onClick={handleRevealAnswer}
                className="gsc-btn-gold py-3.5 px-6 text-xs uppercase tracking-wider"
              >
                <span className="inline-flex items-center gap-1.5"><SvgEmoji name="eye" /> Reveal Answer</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextRound}
                className="gsc-btn-success py-3.5 px-6 text-xs uppercase tracking-wider animate-pulse"
              >
                <span className="inline-flex items-center gap-1.5">
                  {roundNumber >= totalMatchRounds ? (
                    <><SvgEmoji name="flag" /> Finish Match</>
                  ) : (
                    <>Next Round <SvgEmoji name="arrow-right" /></>
                  )}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
