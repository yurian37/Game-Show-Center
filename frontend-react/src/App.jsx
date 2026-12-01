import React, { useState, useEffect, useRef } from 'react';
import logoImg from './assets/logo.png';
import LoadPage from './components/LoadPage';
import Settings from './components/Settings';
import OnGameHost from './components/OnGameHost';
import ArenaStage from './components/ArenaStage';
import WinnerStage from './components/WinnerStage';
import AdsterraBanner from './components/AdsterraBanner';
import LegalModal from './components/LegalModal';
import CookieConsentBanner from './components/CookieConsentBanner';
import AuthModal from './components/AuthModal';
import SvgEmoji from './components/SvgEmoji';

import soundManager from './services/soundManager';
import { supabase, isSupabaseConfigured } from './services/supabaseClient';
import {
  ARENA_BONUS_MIN_MS,
  awardGoogleUserPoints,
  getGuestAuthState,
  getMaxPoints,
  isAdminSessionActive,
  signOutAll,
  syncGoogleUserProfile,
} from './services/authService';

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
        <div className="bg-[#1b2238] border-2 border-rose-500/50 p-8 rounded-3xl text-center max-w-lg mx-auto shadow-2xl my-8">
          <span className="text-4xl mb-4 block"><SvgEmoji name="warning" size={40} /></span>
          <h3 className="text-xl font-black text-rose-400 mb-2 uppercase">Render Error Caught</h3>
          <p className="text-xs text-slate-300 mb-4 bg-slate-900/80 p-3 rounded-xl font-mono text-left overflow-auto max-h-40 border border-slate-800">
            {this.state.error?.toString()}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false });
              if (this.props.onReset) this.props.onReset();
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-6 py-3 rounded-xl uppercase tracking-wider transition-all cursor-pointer"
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

  // 3.1. Auth State (Guest / Google / Encrypted Admin) & Points Rewards
  const [authState, setAuthState] = useState(() => {
    if (isAdminSessionActive()) {
      return {
        role: 'admin',
        id: 'admin-vault',
        displayName: 'Studio Admin',
        email: null,
        avatarUrl: null,
        points: getMaxPoints(),
      };
    }
    return getGuestAuthState();
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authRevealAdmin, setAuthRevealAdmin] = useState(false);
  const [pointsNotice, setPointsNotice] = useState(null);

  const arenaEnteredAtRef = useRef(null);
  const awardedRoundIdsRef = useRef(new Set());
  const awardedArenaFinishRef = useRef(new Set());
  const headerBadgeTapCountRef = useRef(0);
  const headerBadgeTimerRef = useRef(null);

  const showPointsNotice = (message, highlight = false) => {
    setPointsNotice({ message, highlight });
    setTimeout(() => {
      setPointsNotice((prev) => (prev?.message === message ? null : prev));
    }, 5000);
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let isMounted = true;

    const handleSession = async (session) => {
      if (!isMounted) return;
      if (isAdminSessionActive()) return;
      if (session?.user) {
        const profile = await syncGoogleUserProfile(session.user);
        if (isMounted && profile) {
          setAuthState(profile);
        }
      } else {
        setAuthState((prev) => (prev.role === 'admin' ? prev : getGuestAuthState()));
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      handleSession(data?.session || null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session);
    });

    return () => {
      isMounted = false;
      authSub?.subscription?.unsubscribe();
      if (headerBadgeTimerRef.current) clearTimeout(headerBadgeTimerRef.current);
    };
  }, []);

  const handleOpenAuthModal = (revealAdmin = false) => {
    setAuthRevealAdmin(Boolean(revealAdmin && authState.role === 'guest'));
    setIsAuthModalOpen(true);
  };

  const handleHeaderStudioTap = () => {
    if (authState.role !== 'guest') return;
    if (headerBadgeTimerRef.current) clearTimeout(headerBadgeTimerRef.current);
    headerBadgeTapCountRef.current += 1;
    if (headerBadgeTapCountRef.current >= 5) {
      headerBadgeTapCountRef.current = 0;
      handleOpenAuthModal(true);
    } else {
      headerBadgeTimerRef.current = setTimeout(() => {
        headerBadgeTapCountRef.current = 0;
      }, 2500);
    }
  };

  const handleSignOut = async () => {
    await signOutAll();
    setAuthState(getGuestAuthState());
  };

  const handleRoundCreated = async (matchSessionId) => {
    if (authState.role !== 'google') return;
    const key = matchSessionId || `round_${Date.now()}`;
    if (awardedRoundIdsRef.current.has(key)) return;
    awardedRoundIdsRef.current.add(key);

    const res = await awardGoogleUserPoints(authState, 1);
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

    // Track Arena entry time for the 10-minute completion bonus
    if (view === 'arena') {
      arenaEnteredAtRef.current = Date.now();
    }

    // Check 10-minute Arena completion bonus when finishing the round (arena -> winner)
    if (screen === 'arena' && view === 'winner' && authState.role === 'google') {
      const enteredAt = arenaEnteredAtRef.current;
      const sessionKey = matchData?.matchSessionId || `arena_${enteredAt || 0}`;
      if (
        enteredAt &&
        Date.now() - enteredAt >= ARENA_BONUS_MIN_MS &&
        !awardedArenaFinishRef.current.has(sessionKey)
      ) {
        awardedArenaFinishRef.current.add(sessionKey);
        awardGoogleUserPoints(authState, 1).then((res) => {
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
      setMatchData(prev => ({ ...(prev || {}), ...data }));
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
            src={logoImg} 
            alt="Game Show Center Logo" 
            className="h-9 w-auto object-contain"
          />
          <span className="text-xl md:text-2xl font-extrabold tracking-tight text-gsc-text-primary">
            Game Show Center
          </span>
        </button>

        <nav className="flex items-center gap-1.5 sm:gap-2 text-sm font-semibold text-gsc-text-secondary" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className={`px-3 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer ${
              screen === 'home'
                ? 'text-gsc-text-primary bg-gsc-elevated border border-gsc-border-strong'
                : 'hover:text-gsc-text-primary hover:bg-gsc-elevated/60'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            className={`px-3 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer ${
              screen === 'settings'
                ? 'text-gsc-text-primary bg-gsc-elevated border border-gsc-border-strong'
                : 'hover:text-gsc-text-primary hover:bg-gsc-elevated/60'
            }`}
          >
            Game Settings
          </button>
          <button
            type="button"
            onClick={() => handleOpenLegal('contact')}
            className="px-3 py-1.5 rounded-lg hover:text-gsc-text-primary hover:bg-gsc-elevated/60 transition-colors duration-150 cursor-pointer hidden sm:inline-flex"
          >
            Contact Us
          </button>
          <button
            type="button"
            onClick={() => handleOpenLegal('privacy')}
            className="px-3 py-1.5 rounded-lg hover:text-gsc-text-primary hover:bg-gsc-elevated/60 transition-colors duration-150 cursor-pointer hidden sm:inline-flex"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={toggleSfxMute}
            title={isSfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-label={isSfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gsc-elevated border text-xs font-bold transition-colors duration-150 cursor-pointer ${
              isSfxMuted
                ? 'border-rose-500/50 text-gsc-danger-text hover:border-rose-400'
                : 'border-gsc-border-strong text-gsc-text-primary hover:border-gsc-accent-text'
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gsc-elevated border border-gsc-border-strong text-xs font-bold text-gsc-text-primary hover:border-gsc-accent-text transition-colors duration-150 cursor-pointer"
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
            onClick={() => handleOpenAuthModal(false)}
            title={
              authState.role === 'admin'
                ? 'Administrator Vault Active'
                : authState.role === 'google'
                  ? `${authState.displayName} (${authState.points}/${getMaxPoints()} pts)`
                  : 'Sign in with Google to earn points & unlock more Premium games'
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors duration-150 cursor-pointer ${
              authState.role === 'admin'
                ? 'bg-amber-500/15 border-amber-500/50 text-gsc-gold-text hover:border-amber-400'
                : authState.role === 'google'
                  ? 'bg-indigo-500/15 border-indigo-400/50 text-gsc-text-primary hover:border-gsc-accent-text'
                  : 'bg-gsc-elevated border-gsc-border-strong text-gsc-text-primary hover:border-gsc-accent-text'
            }`}
          >
            {authState.role === 'admin' ? (
              <>
                <SvgEmoji name="crown" size={14} />
                <span>Admin</span>
              </>
            ) : authState.role === 'google' ? (
              <>
                {authState.avatarUrl ? (
                  <img
                    src={authState.avatarUrl}
                    alt=""
                    className="w-4 h-4 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <SvgEmoji name="sparkles" size={14} />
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
          <div
            onClick={handleHeaderStudioTap}
            className="bg-gsc-inset border border-gsc-border-subtle rounded-lg px-3 py-1 text-xs ml-1 select-none"
          >
            <span className="text-gsc-text-muted">by </span>
            <span className="font-bold text-gsc-text-secondary">YonIA Enterprise</span>
          </div>
        </nav>
      </header>

      {/* WRAPPER GLOBAL */}
      <div className="flex flex-grow w-full max-w-[1920px] mx-auto items-stretch relative">
        
        {/* PUBLICIDAD IZQUIERDA (SPONSOR SPACE 1 - Adsterra Banner & Offline Edition Spotlight) */}
        <aside className="hidden lg:flex w-52 xl:w-64 bg-gsc-surface/50 border-r border-gsc-border-subtle flex-col p-4 justify-start items-center relative shrink-0">
          <div className="w-full text-center sticky top-6">
            <p className="text-xs font-semibold text-gsc-text-muted tracking-wider uppercase mb-4">
              Sponsor Space
            </p>
            
            <AdsterraBanner zoneKey="4e1cbb94898a46491d4e929a66cfbc53" position="left" label="Sponsored Space" width={160} height={600} />
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-grow flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-10 min-w-0 overflow-x-hidden">
          <ErrorBoundary onReset={() => setScreen('settings')}>
            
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
                onOpenAuthModal={() => handleOpenAuthModal(false)}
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
                onNavigate={handleNavigate}
              />
            )}

            {/* VIEW: LIVE GAME ARENA STAGE */}
            {screen === 'arena' && (
              <ArenaStage
                matchData={matchData || {}}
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
          </ErrorBoundary>
        </main>

        {/* PUBLICIDAD DERECHA (SPONSOR SPACE 2 - Adsterra Banner & Local AI Spotlight) */}
        <aside className="hidden lg:flex w-52 xl:w-64 bg-gsc-surface/50 border-l border-gsc-border-subtle flex-col p-4 justify-start items-center relative shrink-0">
          <div className="w-full text-center sticky top-6">
            <p className="text-xs font-semibold text-gsc-text-muted tracking-wider uppercase mb-4">
              Sponsor Space
            </p>

            <AdsterraBanner zoneKey="4e1cbb94898a46491d4e929a66cfbc53" position="right" label="Sponsored Space" width={160} height={600} />
          </div>
        </aside>

      </div>

      {/* PUBLICIDAD RESPONSIVA PARA MÓVIL Y TABLET (< LG) */}
      <div className="lg:hidden w-full flex flex-col items-center justify-center py-6 bg-gsc-surface/50 border-t border-gsc-border-subtle">
        <p className="text-xs font-semibold text-gsc-text-muted tracking-wider uppercase mb-3">
          Sponsor Space
        </p>
        <AdsterraBanner zoneKey="4e1cbb94898a46491d4e929a66cfbc53" position="left" label="Sponsored Space" width={160} height={600} />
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
        <div className="flex items-center gap-4 text-gsc-text-secondary text-xs font-medium">
          <button 
            type="button" 
            onClick={() => handleOpenLegal('contact')}
            className="hover:text-gsc-text-primary transition-colors cursor-pointer"
          >
            Contact Us
          </button>
          <span className="text-gsc-text-muted" aria-hidden="true">·</span>
          <button 
            type="button" 
            onClick={() => handleOpenLegal('privacy')}
            className="hover:text-gsc-text-primary transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
          <span className="text-gsc-text-muted" aria-hidden="true">·</span>
          <button 
            type="button" 
            onClick={() => handleOpenLegal('terms')}
            className="hover:text-gsc-text-primary transition-colors cursor-pointer"
          >
            Terms of Service
          </button>
          <span className="text-gsc-text-muted" aria-hidden="true">·</span>
          <button 
            type="button" 
            onClick={() => handleOpenLegal('about')}
            className="hover:text-gsc-text-primary transition-colors cursor-pointer"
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

      {/* MODAL DE AUTENTICACION (GOOGLE / GUEST / HIDDEN ADMIN VAULT) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        authState={authState}
        initialRevealAdmin={authRevealAdmin}
        onAdminLoginSuccess={(adminAuth) => {
          setAuthState(adminAuth);
          showPointsNotice('Studio Admin Vault unlocked — all Basic & Premium games available.', true);
        }}
        onSignOut={handleSignOut}
      />

      {/* MODAL LEGAL Y DE POLÍTICAS */}
      <LegalModal 
        isOpen={isLegalModalOpen} 
        onClose={() => setIsLegalModalOpen(false)} 
        initialTab={legalInitialTab}
      />

      {/* BANNER DE CONSENTIMIENTO DE PRIVACIDAD Y COOKIES (GDPR & ISO 27701) */}
      <CookieConsentBanner onOpenPrivacyPolicy={() => handleOpenLegal('privacy')} />
    </div>
  );
}