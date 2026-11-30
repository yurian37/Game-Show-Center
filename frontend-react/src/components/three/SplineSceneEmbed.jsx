import React, { lazy, Suspense, useEffect, useState } from 'react';

const LazySpline = lazy(() => import('@splinetool/react-spline'));

/**
 * Capability check per `spline-3d-integration` performance guidelines:
 * verifies WebGL support, non-minimal hardware concurrency, and reduced-motion preference.
 */
export function canRunWebGL3D() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  if (typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

class SplineErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err) {
    console.warn('[SplineSceneEmbed] Falling back to local 3D/static stage:', err);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

/**
 * Production-hardened Spline 3D Wrapper (`spline-3d-integration` skill).
 * - Lazy-loaded via React.lazy + Suspense (zero runtime weight when no sceneUrl is provided)
 * - 8-second CDN timeout fallback so prod.spline.design latency never leaves a blank box
 * - Automatic WebGL + reduced-motion guard with seamless fallback to Three.js or static poster
 */
export default function SplineSceneEmbed({
  sceneUrl,
  className = '',
  fallback = null,
  onLoad,
  onMouseDown,
  timeoutMs = 8000
}) {
  const [loaded, setLoaded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [capable] = useState(() => canRunWebGL3D());

  const validUrl =
    typeof sceneUrl === 'string' &&
    sceneUrl.trim().length > 0 &&
    !sceneUrl.includes('REPLACE_ME');

  useEffect(() => {
    if (!validUrl || !capable) return;
    setLoaded(false);
    setTimedOut(false);

    const id = setTimeout(() => {
      setTimedOut(true);
    }, timeoutMs);

    return () => clearTimeout(id);
  }, [sceneUrl, validUrl, capable, timeoutMs]);

  if (!validUrl || !capable || timedOut) {
    return fallback;
  }

  const handleLoad = (splineApp) => {
    setLoaded(true);
    onLoad?.(splineApp);
  };

  return (
    <SplineErrorBoundary fallback={fallback}>
      <div className={`relative w-full h-full ${className}`}>
        {!loaded && fallback && (
          <div className="absolute inset-0 z-10 pointer-events-none">{fallback}</div>
        )}
        <Suspense fallback={fallback}>
          <LazySpline
            scene={sceneUrl}
            onLoad={handleLoad}
            onMouseDown={onMouseDown}
            className="w-full h-full"
          />
        </Suspense>
      </div>
    </SplineErrorBoundary>
  );
}
