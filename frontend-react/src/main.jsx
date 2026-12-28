import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { parseStageQueryParams } from './services/stageSync.js';
import './index.css';

// Recover cleanly if a fresh Vercel deployment invalidated an older lazy chunk hash
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  window.location.reload();
});

const AudienceStageApp = lazy(() => import('./components/stage/AudienceStageApp.jsx'));

const { isPublicStage, sessionId } = parseStageQueryParams();

function AudienceBootstrapFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-screen bg-gsc-canvas text-gsc-text-primary flex items-center justify-center p-6 font-sans"
    >
      <div className="gsc-panel px-8 py-6 flex items-center gap-3 text-gsc-text-secondary">
        <div className="w-6 h-6 rounded-full border-2 border-gsc-border-strong border-t-gsc-accent animate-spin" />
        <span className="text-xs font-semibold tracking-wide uppercase font-mono">
          Loading Audience Screen…
        </span>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isPublicStage ? (
      <Suspense fallback={<AudienceBootstrapFallback />}>
        <AudienceStageApp sessionId={sessionId} />
      </Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>,
);
