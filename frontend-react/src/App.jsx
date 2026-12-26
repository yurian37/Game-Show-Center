import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import LoadPage from './components/LoadPage';

const LOGO_URL = `${import.meta.env.BASE_URL}logo.webp`;
import AdsterraBanner from './components/AdsterraBanner';
import CookieConsentBanner from './components/CookieConsentBanner';
import SvgEmoji from './components/SvgEmoji';

const Settings = lazy(() => import('./components/Settings'));
const OnGameHost = lazy(() => import('./components/OnGameHost'));
const ArenaStage = lazy(() => import('./components/ArenaStage'));
const WinnerStage = lazy(() => import('./components/WinnerStage'));
const LegalModal = lazy(() => import('./components/LegalModal'));
const AuthModal = lazy(() => import('./components/AuthModal'));

function ScreenLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full max-w-4xl gsc-panel p-10 flex flex-col items-center justify-center gap-3 text-gsc-text-secondary animate-fadeIn"
    >
      <div className="w-8 h-8 rounded-full border-2 border-gsc-border-strong border-t-gsc-accent animate-spin" />
      <span className="text-xs font-semibold tracking-wide uppercase font-mono">Loading view…</span>
    </div>
  );
}

import soundManager from './services/soundManager';
import {
  ARENA_BONUS_MIN_MS,
  awardPlayerPoints,
  getGuestAuthState,
  getMaxPoints,
  signOutAll,
  subscribeToAuthState,
} from './services/authService';
import {
  initAnalyticsConsentBridge,
  trackMatchCompleted,
  trackRoundStarted,
  trackScreenView,
  trackUserSignIn,
} from './services/analytics';

const SCREEN_TITLES = {
  home: 'Game Show Center – Live Classroom & Event Gameshows',
  settings: 'Game Settings | Game Show Center',
  host: 'Host Production Deck | Game Show Center',
  arena: 'Live Arena Stage | Game Show Center',
  winner: 'Championship Podium | Game Show Center',
};

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Game Show Center Render Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="gsc-panel border-2 border-gsc-danger p-8 rounded-3xl text-center max-w-lg mx-auto my-8">
          <span className="text-4xl mb-4 block"><SvgEmoji name="warning" size={40} /></span>
          <h3 className="text-xl font-black text-gsc-danger-text mb-2 uppercase">Render Error Caught</h3>
          <p className="text-xs text-gsc-text-secondary mb-4 gsc-inset p-3 font-mono text-left overflow-auto max-h-40">
            {this.state.error?.toString()}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false });
              if (this.props.onReset) this.props.onReset();
            }}
            className="gsc-btn-primary text-xs uppercase tracking-wider px-6 py-3"
          >
            Return to Settings
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function App() {
  // 0. Theme state (Dark Mode by default, persisted in localStorage)
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('gsc_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('gsc_theme', theme);
    } catch {
      // Ignore storage quota / private mode restrictions
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  // 0.1. Global SFX mute state (persisted in localStorage)
  const [isSfxMuted, setIsSfxMuted] = useState(() => {
    try {
      const saved = localStorage.getItem('gsc_sfx_muted') === 'true';
      soundManager.setMuted(saved);
      return saved;
    } catch {
      return soundManager.isMuted();
    }
  });

  const toggleSfxMute = () => {
    const nextMuted = soundManager.toggleMute();
    setIsSfxMuted(nextMuted);
    try {
      localStorage.setItem('gsc_sfx_muted', String(nextMuted));
    } catch {
      // Ignore storage restrictions
    }
  };

  // 1. Estado maestro para la pantalla actual
  const [screen, setScreen] = useState('home');
  
  // 2. Estado para guardar la configuración de la dinámica que viene de Settings
  const [matchData, setMatchData] = useState(null);

  // 3. Modal Legal (Privacidad, Términos, Acerca de)
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] = useState('privacy');

  // 3.1. Auth State (Guest / Firebase Player / Protected Firestore Admin) & Points Rewards
  const [authState, setAuthState] = useState(() => getGuestAuthState());
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [pointsNotice, setPointsNotice] = useState(null);

  const arenaEnteredAtRef = useRef(null);
  const awardedRoundIdsRef = useRef(new Set());
  const awardedArenaFinishRef = useRef(new Set());

  const showPointsNotice = (message, highlight = false) => {
    setPointsNotice({ message, highlight });
    setTimeout(() => {
      setPointsNotice((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  };

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((nextAuthState) => {
      setAuthState(nextAuthState);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    return initAnalyticsConsentBridge();
  }, []);

  useEffect(() => {
    document.title = SCREEN_TITLES[screen] || SCREEN_TITLES.home;
    trackScreenView(screen);
  }, [screen]);

  const handleOpenAuthModal = () => {
    setIsAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    await signOutAll();
    setAuthState(getGuestAuthState());
  };

  const handleRoundCreated = async (matchSessionId) => {
    if (authState.role !== 'player') return;
    const key = matchSessionId || `round_${Date.now()}`;
    if (awardedRoundIdsRef.current.has(key)) return;
    awardedRoundIdsRef.current.add(key);

    const res = await awardPlayerPoints(authState, 1);
    if (res.requiresEmailVerification) {
      showPointsNotice('Verify your email in your Profile to start earning cloud points!', false);
      return;
    }
    if (res.awarded) {
      setAuthState((prev) => ({ ...prev, points: res.newPoints }));
      showPointsNotice(
        res.unlockedNewSlot
          ? `+1 pt earned! New milestone: ${res.newSlots} Premium slots unlocked (${res.newPoints} pts)`
          : `+1 pt earned for creating a round! (${res.newPoints}/${getMaxPoints()} pts)`,
        res.unlockedNewSlot
      );
    }
  };

  const handleOpenLegal = (tab = 'privacy') => {
    setLegalInitialTab(tab);
    setIsLegalModalOpen(true);
  };

  // 4. Función unificada de navegación que atrapa la pantalla y los datos
  const handleNavigate = (view, data = null) => {
    soundManager.stopAll();

    // Track Arena entry time for the 10-minute completion bonus & analytics
    if (view === 'arena') {
      arenaEnteredAtRef.current = Date.now();
      const nextGames = data?.selectedGames || matchData?.selectedGames || [];
      trackRoundStarted({
        gameMode: data?.gameMode || matchData?.gameMode || '1vs1',
        gameCount: nextGames.length,
      });
    }

    // Track match completion & 10-minute Arena completion bonus (arena -> winner or dual-screen arena -> home)
    const isFinishingMatch =
      screen === 'arena' && (view === 'winner' || data?.matchCompleted === true);

    if (isFinishingMatch) {
      const finishedGames = data?.selectedGames || matchData?.selectedGames || [];
      trackMatchCompleted({
        gameMode: data?.gameMode || matchData?.gameMode || '1vs1',
        gameCount: finishedGames.length,
      });
    }

    if (isFinishingMatch && authState.role === 'player') {
      const enteredAt = arenaEnteredAtRef.current;
      const sessionKey = matchData?.matchSessionId || `arena_${enteredAt || 0}`;
      if (
        enteredAt &&
        Date.now() - enteredAt >= ARENA_BONUS_MIN_MS &&
        !awardedArenaFinishRef.current.has(sessionKey)
      ) {
        awardedArenaFinishRef.current.add(sessionKey);
        awardPlayerPoints(authState, 1).then((res) => {
          if (res.awarded) {
            setAuthState((prev) => ({ ...prev, points: res.newPoints }));
            showPointsNotice(
              res.unlockedNewSlot
                ? `+1 pt Arena 10-min Bonus! ${res.newSlots} Premium slots unlocked (${res.newPoints} pts)`
                : `+1 pt earned for finishing a 10+ min Arena round! (${res.newPoints}/${getMaxPoints()} pts)`,
              true
            );
          }
        });
      }
      arenaEnteredAtRef.current = null;
    } else if (view !== 'arena') {
      arenaEnteredAtRef.current = null;
    }

    setScreen(view);
    if (data) {
      const nextPayload = { ...data };
      delete nextPayload.matchCompleted;
      if (Object.keys(nextPayload).length > 0) {
        setMatchData(prev => ({ ...(prev || {}), ...nextPayload }));
      }
    }
  };



  return (
    <div className="min-h-screen bg-gsc-canvas text-gsc-text-primary flex flex-col justify-between font-sans">
      
      {/* HEADER */}
      <header className="bg-gsc-surface py-3.5 px-6 md:px-8 flex flex-wrap justify-between items-center border-b border-gsc-border-subtle z-10 gap-3">
        <button
          type="button"
          className="flex items-center gap-3 cursor-pointer text-left rounded-lg"
          onClick={() => handleNavigate('home')}
        >
          <img 
            src={LOGO_URL} 
            alt="Game Show Center Logo" 
            width={677}
            height={369}
            decoding="async"
            className="h-9 w-auto object-contain"
          />
          <span className="text-xl md:text-2xl font-extrabold tracking-tight text-gsc-text-primary">
            Game Show Center
          </span>
        </button>

        <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-sm font-semibold text-gsc-text-secondary" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            aria-current={screen === 'home' ? 'page' : undefined}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg transition-all duration-150 cursor-pointer inline-flex items-center border ${
              screen === 'home'
                ? 'text-gsc-text-primary bg-gsc-interactive border-gsc-accent font-bold shadow-xs'
                : 'border-transparent hover:text-gsc-text-primary hover:bg-gsc-interactive hover:border-gsc-interactive-border'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            aria-current={screen === 'settings' ? 'page' : undefined}
            className={`min-h-[44px] px-3.5 py-2 rounded-lg transition-all duration-150 cursor-pointer inline-flex items-center border ${
              screen === 'settings'
                ? 'text-gsc-text-primary bg-gsc-interactive border-gsc-accent font-bold shadow-xs'
                : 'border-transparent hover:text-gsc-text-primary hover:bg-gsc-interactive hover:border-gsc-interactive-border'
            }`}
          >
            Game Settings
          </button>
          <button
            type="button"
            onClick={() => handleOpenLegal('contact')}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-transparent hover:text-gsc-text-primary hover:bg-gsc-interactive hover:border-gsc-interactive-border transition-all duration-150 cursor-pointer hidden sm:inline-flex items-center"
          >
            Contact Us
          </button>
          <button
            type="button"
            onClick={() => handleOpenLegal('privacy')}
            className="min-h-[44px] px-3.5 py-2 rounded-lg border border-transparent hover:text-gsc-text-primary hover:bg-gsc-interactive hover:border-gsc-interactive-border transition-all duration-150 cursor-pointer hidden sm:inline-flex items-center"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={toggleSfxMute}
            title={isSfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-label={isSfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-pressed={isSfxMuted}
            className={`gsc-touch-target inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-all duration-150 cursor-pointer border shadow-xs ${
              isSfxMuted
                ? 'bg-gsc-danger-soft border-gsc-danger text-gsc-danger-text hover:opacity-90'
                : 'bg-gsc-interactive border-gsc-interactive-border text-gsc-text-primary hover:bg-gsc-interactive-hover hover:border-gsc-accent'
            }`}
          >
            <SvgEmoji name={isSfxMuted ? 'speaker-mute' : 'speaker'} size={15} />
            <span className="hidden md:inline">{isSfxMuted ? 'Muted' : 'SFX On'}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="gsc-touch-target inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gsc-interactive border border-gsc-interactive-border shadow-xs text-xs font-bold text-gsc-text-primary hover:bg-gsc-interactive-hover hover:border-gsc-accent transition-all duration-150 cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
                <span className="hidden md:inline">Light</span>
              </>
            ) : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
                <span className="hidden md:inline">Dark</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleOpenAuthModal}
            title={
              authState.role === 'admin'
                ? 'Studio Administrator Active (Protected Firestore Role)'
                : authState.role === 'player'
                  ? `${authState.displayName} (${authState.points}/${getMaxPoints()} pts)`
                  : 'Sign in with Google or Email to earn points & unlock Premium games'
            }
            className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border shadow-xs text-xs font-bold transition-all duration-150 cursor-pointer ${
              authState.role === 'admin'
                ? 'bg-gsc-gold-soft border-gsc-gold text-gsc-gold-text hover:opacity-90'
                : authState.role === 'player'
                  ? 'bg-gsc-accent-soft border-gsc-accent text-gsc-text-primary hover:bg-gsc-interactive-hover'
                  : 'bg-gsc-interactive border-gsc-interactive-border text-gsc-text-primary hover:bg-gsc-interactive-hover hover:border-gsc-accent'
            }`}
          >
            {authState.role === 'admin' ? (
              <>
                <SvgEmoji name="crown" size={14} />
                <span>Admin</span>
              </>
            ) : authState.role === 'player' ? (
              <>
                {authState.photoURL ? (
                  <img
                    src={authState.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover border border-gsc-accent/40 shrink-0"
                  />
                ) : (
                  <SvgEmoji name="user" size={14} />
                )}
                <span className="hidden md:inline max-w-[96px] truncate">{authState.displayName}</span>
                <span className="font-mono gsc-tabular text-gsc-gold-text">{authState.points} pts</span>
              </>
            ) : (
              <>
                <SvgEmoji name="lock" size={14} />
                <span>Sign In</span>
              </>
            )}
          </button>
          <div className="bg-gsc-inset border border-gsc-border-subtle rounded-lg px-3 py-1 text-xs ml-1 select-none">
            <span className="text-gsc-text-muted">by </span>
            <span className="font-bold text-gsc-text-secondary">YonIA Enterprise</span>
          </div>
        </nav>
      </header>

      {/* WRAPPER GLOBAL */}
      <div className="flex flex-grow w-full max-w-[1920px] mx-auto items-stretch relative">
        
        {/* PUBLICIDAD IZQUIERDA (SPONSOR SPACE 1 - Adsterra Banner & Offline Edition Spotlight) */}
        <aside className="hidden lg:flex w-52 xl:w-64 bg-gsc-surface border-r border-gsc-border-subtle flex-col p-4 justify-start items-center relative shrink-0">
          <div className="w-full text-center sticky top-6">
            <p className="text-xs font-bold text-gsc-text-muted tracking-wider uppercase mb-3">
              Sponsor Space
            </p>
            
            <AdsterraBanner zoneKey="4e1cbb94898a46491d4e929a66cfbc53" position="left" label="Sponsored Space" width={160} height={600} />
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-grow flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-10 min-w-0 overflow-x-hidden">
          <ErrorBoundary onReset={() => setScreen('settings')}>
            <Suspense fallback={<ScreenLoadingFallback />}>
              {screen === 'home' && (
                <LoadPage 
                  onNavigate={handleNavigate} 
                  onOpenLegal={handleOpenLegal}
                />
              )}
              
              {screen === 'settings' && (
                <Settings
                  onNavigate={handleNavigate}
                  authState={authState}
                  onOpenAuthModal={handleOpenAuthModal}
                  onRoundCreated={handleRoundCreated}
                />
              )}
              
              {/* VISTA: EL ESTUDIO DE PRODUCCIÓN */}
              {screen === 'host' && (
                <OnGameHost 
                  selectedGames={matchData?.selectedGames || []}
                  gameMode={matchData?.gameMode || '1vs1'}
                  initialPlayers={matchData?.initialPlayers || {}}
                  scorePresets={matchData?.scorePresets}
                  initialGamesSetup={matchData?.initialGamesSetup || null}
                  onNavigate={handleNavigate}
                />
              )}

              {/* VIEW: LIVE GAME ARENA STAGE */}
              {screen === 'arena' && (
                <ArenaStage
                  matchData={matchData || {}}
                  theme={theme}
                  onNavigate={handleNavigate}
                />
              )}

              {/* VIEW: WINNER & FINAL PODIUM STAGE */}
              {screen === 'winner' && (
                <WinnerStage
                  matchData={matchData || {}}
                  onNavigate={handleNavigate}
                />
              )}
            </Suspense>
          </ErrorBoundary>
        </main>

        {/* PUBLICIDAD DERECHA (SPONSOR SPACE 2 - Adsterra Banner & Local AI Spotlight) */}
        <aside className="hidden lg:flex w-52 xl:w-64 bg-gsc-surface border-l border-gsc-border-subtle flex-col p-4 justify-start items-center relative shrink-0">
          <div className="w-full text-center sticky top-6">
            <p className="text-xs font-bold text-gsc-text-muted tracking-wider uppercase mb-3">
              Sponsor Space
            </p>

            <AdsterraBanner zoneKey="4e1cbb94898a46491d4e929a66cfbc53" position="right" label="Sponsored Space" width={160} height={600} />
          </div>
        </aside>

      </div>

      {/* PUBLICIDAD RESPONSIVA PARA MÓVIL Y TABLET (< LG) */}
      <div className="lg:hidden w-full flex flex-col items-center justify-center py-6 px-4 bg-gsc-surface border-t border-gsc-border-subtle">
        <p className="text-xs font-bold text-gsc-text-muted tracking-wider uppercase mb-3">
          Sponsor Space
        </p>
        <div className="w-full max-w-xs">
          <AdsterraBanner zoneKey="4e1cbb94898a46491d4e929a66cfbc53" position="left" label="Sponsored Space" width={160} height={600} />
        </div>
      </div>

      {/* FOOTER */}
      <footer className="bg-gsc-surface py-4 text-center text-xs text-gsc-text-muted border-t border-gsc-border-subtle z-10 flex flex-col sm:flex-row items-center justify-between px-8 gap-3">
        <p>
          &copy; {new Date().getFullYear()} Game Show Center. Developed by{' '}
          <strong className="text-gsc-text-secondary font-semibold">
            YonIA Enterprise
          </strong>
          . All rights reserved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-gsc-text-secondary text-xs font-medium">
          <button 
            type="button" 
            onClick={() => handleOpenLegal('contact')}
            className="min-h-[44px] px-2 hover:text-gsc-text-primary transition-colors cursor-pointer inline-flex items-center"
          >
            Contact Us
          </button>
          <span className="text-gsc-text-muted" aria-hidden="true">·</span>
          <button 
            type="button" 
            onClick={() => handleOpenLegal('privacy')}
            className="min-h-[44px] px-2 hover:text-gsc-text-primary transition-colors cursor-pointer inline-flex items-center"
          >
            Privacy Policy
          </button>
          <span className="text-gsc-text-muted" aria-hidden="true">·</span>
          <button 
            type="button" 
            onClick={() => handleOpenLegal('terms')}
            className="min-h-[44px] px-2 hover:text-gsc-text-primary transition-colors cursor-pointer inline-flex items-center"
          >
            Terms of Service
          </button>
          <span className="text-gsc-text-muted" aria-hidden="true">·</span>
          <button 
            type="button" 
            onClick={() => handleOpenLegal('about')}
            className="min-h-[44px] px-2 hover:text-gsc-text-primary transition-colors cursor-pointer inline-flex items-center"
          >
            About YonIA Enterprise
          </button>
        </div>
      </footer>

      {/* FLOATING POINTS AWARD NOTICE */}
      {pointsNotice && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-2xl border text-xs font-extrabold flex items-center gap-2.5 max-w-sm ${
            pointsNotice.highlight
              ? 'bg-amber-500/20 border-amber-400 text-gsc-gold-text backdrop-blur-md'
              : 'bg-gsc-surface/95 border-gsc-accent text-gsc-text-primary backdrop-blur-md'
          }`}
        >
          <SvgEmoji name={pointsNotice.highlight ? 'trophy' : 'sparkles'} size={18} />
          <span>{pointsNotice.message}</span>
        </div>
      )}

      {/* MODAL DE AUTENTICACION (FIREBASE GOOGLE / EMAIL & PROTECTED FIRESTORE ADMIN) */}
      {isAuthModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            authState={authState}
            onPlayerLoginSuccess={(playerAuth) => {
              setAuthState(playerAuth);
              trackUserSignIn(playerAuth.providerId);
              showPointsNotice(
                playerAuth.isNewUser
                  ? `Welcome, ${playerAuth.displayName}! Play rounds to earn points and unlock Premium games.`
                  : `Welcome back, ${playerAuth.displayName}! (${playerAuth.points}/${getMaxPoints()} pts)`,
                false
              );
            }}
            onAdminLoginSuccess={(adminAuth) => {
              setAuthState(adminAuth);
              trackUserSignIn(adminAuth.providerId);
              showPointsNotice('Studio Admin role verified — all Basic & Premium games unlocked.', true);
            }}
            onProfileRefresh={(refreshedAuth) => {
              setAuthState(refreshedAuth);
            }}
            onSignOut={handleSignOut}
          />
        </Suspense>
      )}

      {/* MODAL LEGAL Y DE POLÍTICAS */}
      {isLegalModalOpen && (
        <Suspense fallback={null}>
          <LegalModal 
            isOpen={isLegalModalOpen} 
            onClose={() => setIsLegalModalOpen(false)} 
            initialTab={legalInitialTab}
          />
        </Suspense>
      )}

      {/* BANNER DE CONSENTIMIENTO DE PRIVACIDAD Y COOKIES (GDPR & ISO 27701) */}
      <CookieConsentBanner onOpenPrivacyPolicy={() => handleOpenLegal('privacy')} />
    </div>
  );
}