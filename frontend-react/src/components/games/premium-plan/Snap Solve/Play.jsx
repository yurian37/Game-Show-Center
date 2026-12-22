import React, { useState, useEffect, useRef, useMemo } from 'react';
import SvgEmoji from '../../../SvgEmoji';
import soundManager from '../../../../services/soundManager';

const DEFAULT_POOL = [
  { image: "https://images.unsplash.com/photo-1546182990-dffeafbe841d?auto=format&fit=crop&w=1000&q=80", text: "Lion" },
  { image: "https://images.unsplash.com/photo-1564349683136-77e08dba1ef6?auto=format&fit=crop&w=1000&q=80", text: "Giant Panda" },
  { image: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=1000&q=80", text: "Starry Night" },
  { image: "https://images.unsplash.com/photo-1508974239320-0a029497e820?auto=format&fit=crop&w=1000&q=80", text: "Classic Car" },
  { image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=1000&q=80", text: "Floral Painting" },
  { image: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80", text: "Dark Castle" },
  { image: "https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1000&q=80", text: "Anime Art" },
  { image: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&w=1000&q=80", text: "Festival Mask" },
  { image: "https://images.unsplash.com/photo-1589254065878-42c9da997008?auto=format&fit=crop&w=1000&q=80", text: "Retro Robot" },
  { image: "https://images.unsplash.com/photo-1618336753974-aae8e04506aa?auto=format&fit=crop&w=1000&q=80", text: "Pixel Fighter" },
  { image: "https://images.unsplash.com/photo-1535223289827-42f1e9919769?auto=format&fit=crop&w=1000&q=80", text: "VR Headset" },
  { image: "https://images.unsplash.com/photo-1574063413132-355dbfd83e23?auto=format&fit=crop&w=1000&q=80", text: "Wild Owl" }
];

const FILTER_INFO = {
  displacement: { name: 'Displacement', icon: 'wave' },
  swirl: { name: 'Swirl', icon: 'vortex' },
  pixelate: { name: 'Pixelate', icon: 'bricks' },
  blur: { name: 'Blur', icon: 'fog' }
};

const DIFFICULTY_LABELS = [
  { text: 'Maximum Difficulty', badge: 'bg-gsc-danger-soft text-gsc-danger-text border-rose-600/40' },
  { text: 'Medium Difficulty', badge: 'bg-gsc-gold-soft text-gsc-gold-text border-amber-600/40' },
  { text: 'Easy Difficulty', badge: 'bg-gsc-success-soft text-gsc-success-text border-emerald-600/40' },
  { text: 'Original Image', badge: 'bg-gsc-accent-soft text-gsc-accent-text border-indigo-500/40' }
];

export default function SnapSolvePlay({ profiles = [], setupData = {} }) {
  const roundsPerPlayer = setupData?.rounds_per_player || setupData?.roundsPerPlayer || 2;
  const numPlayers = Array.isArray(profiles) && profiles.length > 0 ? profiles.length : 1;
  const totalMatchRounds = numPlayers * roundsPerPlayer;

  const allowedFilters = useMemo(() => {
    const raw = setupData?.selected_filters || setupData?.selectedFilters;
    if (Array.isArray(raw) && raw.length > 0) return raw;
    return ['displacement', 'swirl', 'pixelate', 'blur'];
  }, [setupData]);

  const initialPool = useMemo(() => {
    const rawPool = setupData?.media_pool || setupData?.mediaPool;
    if (Array.isArray(rawPool) && rawPool.length > 0) {
      const valid = rawPool
        .map((entry, idx) => {
          if (typeof entry === 'string') {
            return { image: entry.trim(), text: `Image #${idx + 1}` };
          }
          return {
            image: (entry?.image || entry?.url || '').trim(),
            text: (entry?.text || entry?.answer || entry?.name || '').trim()
          };
        })
        .filter((item) => item.image.length > 0);
      if (valid.length > 0) return valid;
    }
    return DEFAULT_POOL;
  }, [setupData]);

  // Session State
  const [workingPool, setWorkingPool] = useState([]);
  const [currentItem, setCurrentItem] = useState({ image: '', text: '' });
  const [currentFilter, setCurrentFilter] = useState('swirl');
  const [difficulty, setDifficulty] = useState(0); // 0: Max, 1: Med, 2: Easy, 3: Original
  const [isWaiting, setIsWaiting] = useState(true); // Phase 0: Waiting/Selection Pause
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false); // Revealed ONLY by Reveal Answer button
  const [roundNumber, setRoundNumber] = useState(1);
  const [isMatchFinished, setIsMatchFinished] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  const canvasRef = useRef(null);
  const rawImageRef = useRef(null);

  // Initialize pool
  useEffect(() => {
    setWorkingPool([...initialPool]);
    setRoundNumber(1);
    setIsWaiting(true);
    setIsAnswerRevealed(false);
    setIsMatchFinished(false);
  }, [initialPool]);

  // Phase 0 -> Phase 1: Start Turn
  const handleStartTurn = () => {
    let pool = [...workingPool];
    if (pool.length === 0) pool = [...initialPool];
    if (pool.length === 0) pool = [...DEFAULT_POOL];

    const randomImgIdx = Math.floor(Math.random() * pool.length);
    const chosenItem = pool[randomImgIdx];
    pool.splice(randomImgIdx, 1);

    // Pick 1 random filter from allowed filters
    const randomFilter = allowedFilters[Math.floor(Math.random() * allowedFilters.length)] || 'swirl';

    setWorkingPool(pool);
    setCurrentItem(chosenItem);
    setCurrentFilter(randomFilter);
    setDifficulty(0); // Start at Maximum difficulty
    setIsAnswerRevealed(false);
    setImageLoaded(false);
    setIsWaiting(false);
    soundManager.playDynamicSfx('snapsolve', 'start_game', 0.85);
  };

  // Phase 3 & 4: Continue Guessing -> Reduce difficulty (0 -> 1 -> 2 -> 3)
  const handleContinueGuessing = () => {
    if (difficulty < 3) {
      setDifficulty((prev) => prev + 1);
      soundManager.playDynamicSfx('snapsolve', 'next_filter', 0.8);
    }
  };

  // Reveal Answer (ONLY way to reveal the identifying text)
  const handleRevealAnswer = () => {
    if (isAnswerRevealed) return;
    setIsAnswerRevealed(true);
    soundManager.playDynamicSfx('snapsolve', 'next_filter', 0.85);
  };

  // Phase 6: Next Image
  const handleNextImage = () => {
    soundManager.playDynamicSfx('snapsolve', 'next_image', 0.8);
    if (roundNumber >= totalMatchRounds) {
      setIsMatchFinished(true);
      setIsWaiting(false);
      setIsAnswerRevealed(false);
      return;
    }

    setRoundNumber((prev) => prev + 1);
    setIsAnswerRevealed(false);
    setIsWaiting(true); // Return to Phase 0 for next player selection
  };

  // Render filter on Canvas whenever currentItem, currentFilter, or difficulty changes
  useEffect(() => {
    if (isWaiting || isMatchFinished || !currentItem?.image) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = currentItem.image;

    img.onload = () => {
      rawImageRef.current = img;
      setImageLoaded(true);
      applyCanvasFilter(img, currentFilter, difficulty);
    };

    img.onerror = () => {
      setImageLoaded(true);
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Unable to load remote image', canvas.width / 2, canvas.height / 2);
      }
    };
  }, [currentItem, currentFilter, difficulty, isWaiting, isMatchFinished]);

  const applyCanvasFilter = (img, filterType, diffLevel) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // If Original (diffLevel === 3), draw clean image
    if (diffLevel >= 3) {
      ctx.filter = 'none';
      ctx.imageSmoothingEnabled = true;
      drawImageCover(ctx, img, width, height);
      return;
    }

    if (filterType === 'blur') {
      const blurRadius = diffLevel === 0 ? 30 : diffLevel === 1 ? 16 : 6;
      ctx.filter = `blur(${blurRadius}px)`;
      drawImageCover(ctx, img, width, height);
      ctx.filter = 'none';
    } else if (filterType === 'pixelate') {
      const blockSize = diffLevel === 0 ? 38 : diffLevel === 1 ? 20 : 9;
      const offW = Math.max(1, Math.floor(width / blockSize));
      const offH = Math.max(1, Math.floor(height / blockSize));

      const offCanvas = document.createElement('canvas');
      offCanvas.width = offW;
      offCanvas.height = offH;
      const offCtx = offCanvas.getContext('2d');
      drawImageCover(offCtx, img, offW, offH);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(offCanvas, 0, 0, offW, offH, 0, 0, width, height);
      ctx.imageSmoothingEnabled = true;
    } else if (filterType === 'swirl') {
      drawImageCover(ctx, img, width, height);
      const imgData = ctx.getImageData(0, 0, width, height);
      const srcPixels = new Uint32Array(imgData.data.buffer);
      const dstData = ctx.createImageData(width, height);
      const dstPixels = new Uint32Array(dstData.data.buffer);

      const maxAngle = diffLevel === 0 ? 4.5 * Math.PI : diffLevel === 1 ? 2.3 * Math.PI : 0.9 * Math.PI;
      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) / 1.8;
      const radiusSq = radius * radius;

      for (let y = 0; y < height; y++) {
        const dy = y - cy;
        const dySq = dy * dy;
        for (let x = 0; x < width; x++) {
          const dx = x - cx;
          const distSq = dx * dx + dySq;

          if (distSq < radiusSq) {
            const dist = Math.sqrt(distSq);
            const factor = (1 - dist / radius);
            const angle = Math.atan2(dy, dx) + maxAngle * factor * factor;
            const srcX = Math.round(cx + dist * Math.cos(angle));
            const srcY = Math.round(cy + dist * Math.sin(angle));

            if (srcX >= 0 && srcX < width && srcY >= 0 && srcY < height) {
              dstPixels[y * width + x] = srcPixels[srcY * width + srcX];
            } else {
              dstPixels[y * width + x] = srcPixels[y * width + x];
            }
          } else {
            dstPixels[y * width + x] = srcPixels[y * width + x];
          }
        }
      }
      ctx.putImageData(dstData, 0, 0);
    } else if (filterType === 'displacement') {
      drawImageCover(ctx, img, width, height);
      const imgData = ctx.getImageData(0, 0, width, height);
      const srcPixels = new Uint32Array(imgData.data.buffer);
      const dstData = ctx.createImageData(width, height);
      const dstPixels = new Uint32Array(dstData.data.buffer);

      const amplitude = diffLevel === 0 ? 42 : diffLevel === 1 ? 22 : 8;
      const period = diffLevel === 0 ? 18 : diffLevel === 1 ? 30 : 50;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const shiftX = Math.round(amplitude * Math.sin((y / period) * Math.PI * 2));
          const shiftY = Math.round((amplitude * 0.7) * Math.cos((x / period) * Math.PI * 2));

          const srcX = Math.min(width - 1, Math.max(0, x + shiftX));
          const srcY = Math.min(height - 1, Math.max(0, y + shiftY));

          dstPixels[y * width + x] = srcPixels[srcY * width + srcX];
        }
      }
      ctx.putImageData(dstData, 0, 0);
    }
  };

  const drawImageCover = (targetCtx, image, canvasW, canvasH) => {
    const imgRatio = image.width / image.height;
    const canRatio = canvasW / canvasH;
    let renderW, renderH, offsetX, offsetY;

    if (imgRatio > canRatio) {
      renderH = canvasH;
      renderW = image.width * (canvasH / image.height);
      offsetX = (canvasW - renderW) / 2;
      offsetY = 0;
    } else {
      renderW = canvasW;
      renderH = image.height * (canvasW / image.width);
      offsetX = 0;
      offsetY = (canvasH - renderH) / 2;
    }
    targetCtx.drawImage(image, offsetX, offsetY, renderW, renderH);
  };

  const currentFilterObj = FILTER_INFO[currentFilter] || { name: 'Distortion', icon: 'lightning' };
  const currentDiffObj = DIFFICULTY_LABELS[difficulty] || DIFFICULTY_LABELS[0];

  return (
    <div className="w-full flex flex-col items-center justify-center text-center animate-fadeIn select-none text-gsc-text-primary">
      
      {/* HEADER STATUS / BADGES */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs font-black text-gsc-gold-text uppercase tracking-widest bg-gsc-gold-soft px-3.5 py-1 rounded-full border border-amber-600/35 shadow-sm flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5"><SvgEmoji name="lightning" /> Snap Solve</span>
          <span>•</span>
          <span>Round {Math.min(roundNumber, totalMatchRounds)} of {totalMatchRounds}</span>
        </span>
        <span className="text-[11px] font-bold text-gsc-text-secondary bg-gsc-elevated px-3 py-1 rounded-full border border-gsc-border-subtle">
          Remaining Pool: {workingPool.length}
        </span>
      </div>

      {/* ========================================================================= */}
      {/* 1. MATCH FINISHED SCREEN                                                  */}
      {/* ========================================================================= */}
      {isMatchFinished ? (
        <div className="w-full max-w-[680px] h-[380px] gsc-panel border-2 border-amber-500 p-8 flex flex-col items-center justify-center gap-4 animate-fadeIn text-center">
          <div className="w-16 h-16 rounded-2xl bg-gsc-gold-soft border border-amber-600/35 flex items-center justify-center text-4xl shadow-inner animate-bounce">
            <SvgEmoji name="trophy" size={40} />
          </div>
          <h3 className="text-2xl font-black text-gsc-gold-text uppercase tracking-wider">
            ALL SNAP SOLVE ROUNDS COMPLETED!
          </h3>
          <p className="text-xs font-bold text-gsc-text-secondary max-w-md leading-relaxed">
            All {totalMatchRounds} visual acuity clues have been presented ({numPlayers} contestant(s) × {roundsPerPlayer} round/player). Adjust final scores above or proceed to the next game!
          </p>
          <div className="flex items-center gap-2 text-[11px] font-bold text-gsc-text-secondary mt-2 bg-gsc-elevated px-4 py-2 rounded-xl border border-gsc-border-subtle">
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="flag" /> Ready for Winner Announcement</span>
          </div>
        </div>
      ) : isWaiting ? (
        /* ========================================================================= */
        /* 2. PHASE 0: WAITING SCREEN (Pause / Player Selection)                     */
        /* ========================================================================= */
        <div className="w-full max-w-[680px] h-[380px] gsc-panel border-2 border-gsc-border-strong p-8 flex flex-col items-center justify-center gap-5 animate-fadeIn text-center relative overflow-hidden group">
          <div className="w-20 h-20 rounded-3xl bg-gsc-accent-soft border border-indigo-500/35 flex items-center justify-center text-4xl shadow-inner group-hover:scale-105 transition-transform duration-300">
            <SvgEmoji name="lightning" size={40} />
          </div>

          <div className="space-y-1.5 z-10">
            <span className="text-[10px] font-black text-gsc-accent-text uppercase tracking-widest block">
              Turn {roundNumber} of {totalMatchRounds}
            </span>
            <h3 className="text-xl md:text-2xl font-black text-gsc-text-primary uppercase tracking-tight">
              Ready to Decode the Image?
            </h3>
            <p className="text-xs font-medium text-gsc-text-secondary max-w-sm mx-auto leading-relaxed">
              Select which contestant will take this turn. The image will start at its maximum distortion. Click the button when ready!
            </p>
          </div>

          <button
            type="button"
            onClick={handleStartTurn}
            className="gsc-btn-gold z-10 px-8 py-3.5 text-xs uppercase tracking-wider font-mono"
          >
            <span className="inline-flex items-center gap-1.5"><SvgEmoji name="rocket" /> Start Turn</span>
          </button>
        </div>
      ) : (
        /* ========================================================================= */
        /* 3. ACTIVE ROUND SCREEN: Canvas Viewport + Answer Banner + Controls         */
        /* ========================================================================= */
        <div className="w-full flex flex-col items-center gap-4">
          
          {/* FILTER & DIFFICULTY STATUS BAR */}
          <div className="flex flex-wrap items-center justify-center gap-2 z-20">
            <span className="text-xs font-bold text-gsc-text-primary bg-gsc-surface px-3 py-1 rounded-xl border border-gsc-border-strong flex items-center gap-1.5">
              <SvgEmoji name={currentFilterObj.icon} size={14} />
              <span>Filter: {currentFilterObj.name}</span>
            </span>

            <span className={`text-xs font-black px-3 py-1 rounded-xl border ${currentDiffObj.badge}`}>
              ● {currentDiffObj.text} ({difficulty + 1}/4)
            </span>
          </div>

          {/* IMAGE CANVAS CONTAINER (EXACT 680px x 380px VIEWPORT) */}
          <div className="w-full max-w-[680px] h-[380px] rounded-3xl overflow-hidden relative border-2 border-gsc-border-strong bg-gsc-stage-3d shadow-xl flex items-center justify-center group">
            
            {/* SKELETON / LOADING INDICATOR */}
            {!imageLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gsc-stage-3d z-10">
                <div className="w-8 h-8 border-3 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin" />
                <span className="text-[10px] font-bold text-slate-300 tracking-wider uppercase">Loading Image...</span>
              </div>
            )}

            {/* INTERACTIVE CANVAS */}
            <canvas
              ref={canvasRef}
              width={680}
              height={380}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* ROUND BADGE (BOTTOM CENTER) */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-slate-950/85 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 shadow-lg">
              <span className="text-xs font-black text-white tracking-wider">
                <span className="inline-flex items-center gap-1"><SvgEmoji name="lightning" /> Turn {roundNumber} / {totalMatchRounds}</span>
              </span>
            </div>
          </div>

          {/* ANSWER REVEAL BANNER (Revealed ONLY by pressing Reveal Answer) */}
          <div className={`w-full max-w-[680px] rounded-2xl border-2 px-6 py-3.5 transition-all duration-300 ${
            isAnswerRevealed
              ? 'bg-emerald-500/15 border-emerald-500/60 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
              : 'bg-gsc-elevated border-gsc-border-subtle'
          }`}>
            {isAnswerRevealed ? (
              <div className="flex flex-col items-center gap-0.5 animate-fadeIn">
                <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1">
                  <SvgEmoji name="eye" /> Answer Revealed
                </span>
                <span className="text-xl md:text-2xl font-black text-gsc-text-primary tracking-tight">
                  {currentItem.text || '—'}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-gsc-text-secondary">
                <SvgEmoji name="eye-off" />
                <span>Answer Hidden — Press &quot;Reveal Answer&quot; to display the answer</span>
              </div>
            )}
          </div>

          {/* ACTIONS ROW: CONTINUE GUESSING + REVEAL ANSWER + NEXT IMAGE */}
          <div className="w-full max-w-[680px] grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* CONTINUE GUESSING BUTTON */}
            <button
              type="button"
              onClick={handleContinueGuessing}
              disabled={difficulty >= 3}
              className={`py-3.5 px-4 text-xs uppercase tracking-wider ${
                difficulty >= 3 ? 'gsc-btn-secondary opacity-60 cursor-not-allowed' : 'gsc-btn-gold'
              }`}
            >
              <span>
                {difficulty === 0 && <span className="inline-flex items-center gap-1.5"><SvgEmoji name="search" /> Medium Difficulty</span>}
                {difficulty === 1 && <span className="inline-flex items-center gap-1.5"><SvgEmoji name="search" /> Easy Difficulty</span>}
                {difficulty === 2 && <span className="inline-flex items-center gap-1.5"><SvgEmoji name="image" /> View Original</span>}
                {difficulty >= 3 && <span className="inline-flex items-center gap-1.5"><SvgEmoji name="image" /> Original Visible</span>}
              </span>
            </button>

            {/* REVEAL ANSWER BUTTON */}
            <button
              type="button"
              onClick={handleRevealAnswer}
              disabled={isAnswerRevealed}
              className={`py-3.5 px-4 text-xs uppercase tracking-wider font-black rounded-xl transition-all ${
                isAnswerRevealed
                  ? 'gsc-btn-secondary opacity-50 cursor-not-allowed'
                  : 'gsc-btn-success'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <SvgEmoji name={isAnswerRevealed ? 'check' : 'eye'} />
                {isAnswerRevealed ? 'Answer Revealed' : 'Reveal Answer'}
              </span>
            </button>

            {/* NEXT IMAGE BUTTON */}
            <button
              type="button"
              onClick={handleNextImage}
              className="gsc-btn-primary py-3.5 px-4 text-xs uppercase tracking-wider"
            >
              <span className="inline-flex items-center gap-1.5">{roundNumber >= totalMatchRounds ? <><SvgEmoji name="flag" /> Finish Match</> : <>Next Image <SvgEmoji name="arrow-right" /></>}</span>
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
