import React, { useEffect, useRef, useMemo } from 'react';
import gsap from 'gsap';
import SvgEmoji from '../SvgEmoji';

/**
 * Broadcast-grade Game Transition Bumper ("Cortinilla de Cambio de Juego").
 * Implements `cinematic-ui-ux` standards:
 * - GSAP 3.12+ timeline with compositor-friendly transform/opacity + scoped clip-path wipe
 * - Kinetic typography segmented safely via Intl.Segmenter
 * - Midpoint callback so the underlying mini-game swaps while the curtain is opaque
 * - WCAG 2.2 Tier 3 reduced-motion instant fallback & symmetric teardown
 */
export default function CinematicGameTransition({
  transition,
  onMidpoint,
  onComplete
}) {
  const overlayRef = useRef(null);
  const curtainRef = useRef(null);
  const accentBarRef = useRef(null);
  const badgeRef = useRef(null);
  const wordsContainerRef = useRef(null);
  const sublineRef = useRef(null);

  const onMidpointRef = useRef(onMidpoint);
  const onCompleteRef = useRef(onComplete);
  onMidpointRef.current = onMidpoint;
  onCompleteRef.current = onComplete;

  const titleWords = useMemo(() => {
    const title = transition?.gameName || 'Next Activity';
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      const segmenter = new Intl.Segmenter('en', { granularity: 'word' });
      const words = [];
      for (const seg of segmenter.segment(title)) {
        if (seg.segment.trim().length > 0) {
          words.push(seg.segment);
        }
      }
      return words.length > 0 ? words : [title];
    }
    return title.split(/\s+/).filter(Boolean);
  }, [transition?.gameName]);

  useEffect(() => {
    if (!transition) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Tier 3 WCAG 2.2 Reduced-Motion instant swap
    if (prefersReducedMotion) {
      onMidpointRef.current?.();
      onCompleteRef.current?.();
      return;
    }

    const ctx = gsap.context(() => {
      const wordNodes = wordsContainerRef.current
        ? gsap.utils.toArray('.gsc-kinetic-word', wordsContainerRef.current)
        : [];

      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          onCompleteRef.current?.();
        }
      });

      // Reset initial states
      gsap.set(overlayRef.current, { autoAlpha: 1 });
      gsap.set(curtainRef.current, { clipPath: 'inset(0% 100% 0% 0%)' });
      gsap.set(accentBarRef.current, { scaleX: 0, transformOrigin: 'left center' });
      gsap.set(badgeRef.current, { opacity: 0, y: -12 });
      gsap.set(wordNodes, { opacity: 0, y: 26, rotateX: -20 });
      gsap.set(sublineRef.current, { opacity: 0, y: 10 });

      // Act 1: Broadcast curtain wipe IN
      tl.to(curtainRef.current, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.3,
        ease: 'power4.inOut'
      })
        // Swap underlying mini-game while curtain is 100% opaque
        .add(() => {
          onMidpointRef.current?.();
        })
        // Act 2: Kinetic typography + studio accent bar reveal
        .to(
          accentBarRef.current,
          { scaleX: 1, duration: 0.28, ease: 'power3.out' },
          '-=0.06'
        )
        .to(
          badgeRef.current,
          { opacity: 1, y: 0, duration: 0.22 },
          '-=0.22'
        )
        .to(
          wordNodes,
          {
            opacity: 1,
            y: 0,
            rotateX: 0,
            duration: 0.34,
            stagger: 0.055,
            ease: 'power3.out'
          },
          '-=0.18'
        )
        .to(
          sublineRef.current,
          { opacity: 1, y: 0, duration: 0.2 },
          '-=0.2'
        )
        // Brief broadcast readability beat
        .to({}, { duration: 0.42 })
        // Act 3: Exit text slightly ahead of curtain wipe OUT
        .to(
          [badgeRef.current, ...wordNodes, sublineRef.current],
          {
            opacity: 0,
            y: -14,
            duration: 0.18,
            ease: 'power2.in'
          }
        )
        .to(
          curtainRef.current,
          {
            clipPath: 'inset(0% 0% 0% 100%)',
            duration: 0.32,
            ease: 'power4.inOut'
          },
          '-=0.08'
        )
        .set(overlayRef.current, { autoAlpha: 0 });
    }, overlayRef);

    // Symmetric teardown on unmount or superseded transition
    return () => {
      ctx.revert();
    };
  }, [transition]);

  if (!transition) return null;

  const isPremium = transition.plan === 'premium';

  return (
    <div
      ref={overlayRef}
      aria-live="polite"
      className="absolute inset-0 z-40 pointer-events-none overflow-hidden rounded-xl"
    >
      <div
        ref={curtainRef}
        className="w-full h-full bg-gsc-canvas/95 backdrop-blur-md flex flex-col items-center justify-center px-6 text-center relative border border-gsc-border-strong rounded-xl"
      >
        {/* Top studio broadcast bar */}
        <div
          ref={accentBarRef}
          className={`absolute top-0 left-0 right-0 h-1 ${
            isPremium ? 'bg-gsc-gold' : 'bg-gsc-accent'
          }`}
        />

        {/* Round / Activity Badge */}
        <div
          ref={badgeRef}
          className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-lg text-xs font-bold font-mono gsc-tabular uppercase tracking-wider border mb-4 ${
            isPremium
              ? 'bg-amber-500/15 text-gsc-gold-text border-amber-500/40'
              : 'bg-indigo-500/15 text-gsc-accent-text border-indigo-500/40'
          }`}
        >
          <SvgEmoji name={isPremium ? 'star' : 'gamepad'} size={14} />
          <span>
            Round {transition.index + 1} of {transition.total}
          </span>
          <span aria-hidden="true">·</span>
          <span>{isPremium ? 'Premium' : 'Basic'}</span>
        </div>

        {/* Kinetic Typography Title */}
        <div
          ref={wordsContainerRef}
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 max-w-2xl"
          style={{ perspective: '600px' }}
        >
          {titleWords.map((word, idx) => (
            <span
              key={`${transition.id}-${idx}`}
              className="gsc-kinetic-word inline-block text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-gsc-text-primary"
            >
              {word}
            </span>
          ))}
        </div>

        {/* Broadcast Subline */}
        <p
          ref={sublineRef}
          className="text-xs font-semibold uppercase tracking-widest text-gsc-text-muted mt-4"
        >
          Up Next on Live Arena
        </p>
      </div>
    </div>
  );
}
