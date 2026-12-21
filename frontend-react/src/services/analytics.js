import {
  getAnalytics,
  isSupported,
  logEvent,
  setAnalyticsCollectionEnabled,
} from 'firebase/analytics';
import { app, isFirebaseConfigured } from './firebase';

let analyticsInstance = null;
let initPromise = null;

function hasAnalyticsConsent() {
  try {
    return localStorage.getItem('gsc_cookie_consent') === 'accepted';
  } catch {
    return false;
  }
}

async function ensureAnalytics() {
  if (typeof window === 'undefined') return null;
  if (!isFirebaseConfigured || !app || !import.meta.env.VITE_FIREBASE_MEASUREMENT_ID) {
    return null;
  }
  if (analyticsInstance) return analyticsInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const supported = await isSupported();
      if (!supported) return null;
      const instance = getAnalytics(app);
      setAnalyticsCollectionEnabled(instance, hasAnalyticsConsent());
      analyticsInstance = instance;
      return instance;
    } catch {
      return null;
    }
  })();

  return initPromise;
}

/**
 * Initializes Google Analytics 4 (via Firebase Analytics) and syncs collection
 * state with the user's GDPR cookie consent banner preference.
 */
export function initAnalyticsConsentBridge() {
  if (typeof window === 'undefined') return () => {};

  if (hasAnalyticsConsent()) {
    ensureAnalytics();
  }

  const handleConsentUpdate = async (event) => {
    const accepted = event?.detail?.choice === 'accepted';
    if (accepted) {
      const instance = await ensureAnalytics();
      if (instance) {
        setAnalyticsCollectionEnabled(instance, true);
      }
    } else if (analyticsInstance) {
      setAnalyticsCollectionEnabled(analyticsInstance, false);
    }
  };

  window.addEventListener('gsc_cookie_consent_updated', handleConsentUpdate);
  return () => {
    window.removeEventListener('gsc_cookie_consent_updated', handleConsentUpdate);
  };
}

export async function trackEvent(eventName, params = {}) {
  if (!hasAnalyticsConsent()) return;
  const instance = await ensureAnalytics();
  if (!instance) return;
  try {
    logEvent(instance, eventName, params);
  } catch {
    // Non-fatal analytics error
  }
}

export function trackScreenView(screenName) {
  trackEvent('screen_view', {
    firebase_screen: screenName,
    firebase_screen_class: 'GameShowCenterSPA',
  });
}

export function trackRoundStarted({ gameMode, gameCount }) {
  trackEvent('round_started', {
    game_mode: String(gameMode || 'unknown'),
    game_count: Number(gameCount) || 0,
  });
}

export function trackMatchCompleted({ gameMode, gameCount }) {
  trackEvent('match_completed', {
    game_mode: String(gameMode || 'unknown'),
    game_count: Number(gameCount) || 0,
  });
}

export function trackUserSignIn(method) {
  trackEvent('login', { method: String(method || 'firebase') });
}
