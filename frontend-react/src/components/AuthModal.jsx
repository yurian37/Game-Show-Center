import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import SvgEmoji from './SvgEmoji';
import {
  getAllowedPremiumSlots,
  getMaxPoints,
  getNextUnlockInfo,
  getTotalPremiumGames,
  isFirebaseConfigured,
  refreshCurrentUser,
  registerWithEmail,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../services/authService';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.27A7.2 7.2 0 0 1 4.88 12c0-.79.14-1.56.37-2.27v-3.1H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.37l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1C6.2 6.89 8.86 4.77 12 4.77z"
      />
    </svg>
  );
}

export default function AuthModal({
  isOpen,
  onClose,
  authState,
  onPlayerLoginSuccess,
  onAdminLoginSuccess,
  onProfileRefresh,
  onSignOut,
}) {
  const [authTab, setAuthTab] = useState('signin'); // 'signin' | 'signup'
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAuthTab('signin');
      setDisplayNameInput('');
      setEmailInput('');
      setPasswordInput('');
      setErrorMsg('');
      setInfoMsg('');
      setIsSubmitting(false);
    }
  }, [isOpen, authState?.role]);

  if (!isOpen) return null;

  const totalPremium = getTotalPremiumGames();
  const maxPoints = getMaxPoints();
  const allowedSlots = getAllowedPremiumSlots(authState);
  const unlockInfo = getNextUnlockInfo(authState?.points || 0);
  const progressPct = maxPoints > 0 ? Math.min(100, Math.round(((authState?.points || 0) / maxPoints) * 100)) : 100;

  const notifyLoginOutcome = (nextAuth) => {
    if (nextAuth.role === 'admin') {
      onAdminLoginSuccess?.(nextAuth);
    } else {
      onPlayerLoginSuccess?.(nextAuth);
    }
    onClose?.();
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);
    const res = await signInWithGoogle();
    setIsSubmitting(false);
    if (res.success && res.authState) {
      notifyLoginOutcome(res.authState);
    } else {
      setErrorMsg(res.error || 'Could not sign in with Google.');
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);

    const res =
      authTab === 'signup'
        ? await registerWithEmail(displayNameInput, emailInput, passwordInput)
        : await signInWithEmail(emailInput, passwordInput);

    setIsSubmitting(false);
    if (res.success && res.authState) {
      setDisplayNameInput('');
      setEmailInput('');
      setPasswordInput('');
      notifyLoginOutcome(res.authState);
    } else {
      setErrorMsg(res.error || 'Authentication failed.');
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);
    const res = await sendPasswordReset(emailInput);
    setIsSubmitting(false);
    if (res.success) {
      setInfoMsg('Password reset link sent! Check your email inbox (and spam folder).');
    } else {
      setErrorMsg(res.error || 'Could not send reset email.');
    }
  };

  const handleResendVerification = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);
    const res = await resendVerificationEmail();
    setIsSubmitting(false);
    if (res.success) {
      setInfoMsg('Verification email sent! Click the link in your inbox, then tap Refresh Status.');
    } else {
      setErrorMsg(res.error || 'Could not send verification email.');
    }
  };

  const handleRefreshStatus = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);
    const refreshed = await refreshCurrentUser();
    setIsSubmitting(false);
    if (refreshed) {
      onProfileRefresh?.(refreshed);
      if (refreshed.emailVerified) {
        setInfoMsg('Email verified! You can now earn points and unlock Premium slots.');
      } else {
        setInfoMsg('Email is not verified yet. Open the link we sent to your inbox first.');
      }
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="auth-modal-title"
      ariaDescribedBy="auth-modal-desc"
      panelClassName="bg-gsc-surface border border-gsc-border-strong rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-5 border-b border-gsc-border-subtle flex items-center justify-between bg-gsc-elevated/60 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gsc-accent/15 border border-gsc-accent/30 flex items-center justify-center shrink-0">
            <SvgEmoji name={authState?.role === 'admin' ? 'crown' : 'sparkles'} size={22} />
          </div>
          <div className="min-w-0">
            <h2 id="auth-modal-title" className="text-base font-black text-gsc-text-primary tracking-tight">
              {authState?.role === 'admin'
                ? 'Studio Administrator'
                : authState?.role === 'player'
                  ? 'Player Profile'
                  : 'Sign In to Game Show Center'}
            </h2>
            <p id="auth-modal-desc" className="text-xs text-gsc-text-secondary">
              {authState?.role === 'admin'
                ? 'Protected Firestore Admin Role · Unrestricted access'
                : authState?.role === 'player'
                  ? 'Cloud synced · Earn points to unlock Premium games'
                  : 'Save progress with Google or Email & Password'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account modal"
          className="gsc-btn-secondary gsc-touch-target !p-0 shrink-0"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      {/* Body */}
      <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
        {/* ADMIN SIGNED IN */}
        {authState?.role === 'admin' && (
          <div className="space-y-4">
            <div className="bg-gsc-gold-soft border border-gsc-gold/50 rounded-2xl p-4 flex items-center gap-3">
              {authState.photoURL ? (
                <img
                  src={authState.photoURL}
                  alt={authState.displayName}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full border-2 border-gsc-gold object-cover shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gsc-gold/20 border border-gsc-gold/50 flex items-center justify-center shrink-0">
                  <SvgEmoji name="crown" size={24} />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-black text-gsc-gold-text truncate">{authState.displayName}</p>
                {authState.email && (
                  <p className="text-xs font-mono text-gsc-text-muted truncate">{authState.email}</p>
                )}
                <p className="text-xs text-gsc-text-secondary mt-1">
                  All Basic &amp; {totalPremium} Premium games unlocked with no restrictions.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onSignOut?.();
                onClose?.();
              }}
              className="gsc-btn-secondary w-full py-2.5 px-4 text-xs uppercase tracking-wider hover:border-gsc-danger hover:text-gsc-danger-text"
            >
              Sign Out Admin Session
            </button>
          </div>
        )}

        {/* PLAYER SIGNED IN */}
        {authState?.role === 'player' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 bg-gsc-elevated border border-gsc-border-subtle rounded-2xl p-4">
              {authState.photoURL ? (
                <img
                  src={authState.photoURL}
                  alt={authState.displayName}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full border-2 border-gsc-accent/40 object-cover shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gsc-accent-soft border border-gsc-accent/40 flex items-center justify-center font-black text-gsc-accent-text text-lg shrink-0">
                  {(authState.displayName || 'P').charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-gsc-text-primary truncate">{authState.displayName}</p>
                {authState.email && (
                  <p className="text-xs font-mono text-gsc-text-muted truncate">{authState.email}</p>
                )}
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-gsc-gold-soft border border-gsc-gold/40 text-gsc-gold-text text-xs font-black tabular-nums shrink-0">
                {authState.points} / {maxPoints} PTS
              </span>
            </div>

            {!authState.emailVerified && (
              <div className="bg-gsc-gold-soft border border-gsc-gold/50 rounded-2xl p-3.5 space-y-2.5 text-xs">
                <p className="font-extrabold text-gsc-gold-text flex items-center gap-1.5">
                  <SvgEmoji name="warning" size={14} /> Verify your email to earn points
                </p>
                <p className="text-gsc-text-secondary">
                  We sent a verification link to your inbox. Confirm your email once to enable cloud point rewards.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleResendVerification}
                    className="gsc-btn-secondary py-1.5 px-3 text-xs"
                  >
                    Resend Email
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleRefreshStatus}
                    className="gsc-btn-gold py-1.5 px-3 text-xs"
                  >
                    Refresh Status
                  </button>
                </div>
              </div>
            )}

            {/* Points Progress Bar */}
            <div className="bg-gsc-inset border border-gsc-border-subtle rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-gsc-text-secondary">Premium Slots Unlocked</span>
                <span className="text-gsc-gold-text font-black tabular-nums">
                  {allowedSlots} / {totalPremium} Premium
                </span>
              </div>
              <div className="w-full h-2.5 bg-gsc-elevated rounded-full overflow-hidden border border-gsc-border-subtle">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-amber-400 to-amber-500 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-gsc-text-muted">
                {unlockInfo.isMaxed
                  ? 'Maximum rank reached! All Premium games are unlocked simultaneously.'
                  : `${unlockInfo.remaining} more point${unlockInfo.remaining === 1 ? '' : 's'} to unlock ${allowedSlots + 1} simultaneous Premium games (${unlockInfo.nextThreshold} pts).`}
              </p>
            </div>

            {/* How to Earn Points */}
            <div className="bg-gsc-elevated/60 border border-gsc-border-subtle rounded-2xl p-3.5 text-xs text-gsc-text-secondary space-y-1.5">
              <p className="font-extrabold text-gsc-text-primary text-[11px] uppercase tracking-wider">How to earn points</p>
              <p>• <strong className="text-gsc-success-text">+1 pt</strong> when you create &amp; launch a round of activities.</p>
              <p>• <strong className="text-gsc-success-text">+1 pt</strong> when you stay in the Arena for 10+ minutes and finish the round.</p>
              <p>• Every <strong className="text-gsc-gold-text">50 pts</strong> unlocks +1 extra Premium slot (cap: {maxPoints} pts).</p>
            </div>

            {infoMsg && (
              <p className="text-xs font-semibold text-gsc-success-text bg-gsc-success-soft border border-gsc-success/40 rounded-xl px-3 py-2">
                {infoMsg}
              </p>
            )}
            {errorMsg && (
              <p className="text-xs font-semibold text-gsc-danger-text bg-gsc-danger-soft border border-gsc-danger/40 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={async () => {
                await onSignOut?.();
                onClose?.();
              }}
              className="gsc-btn-secondary w-full py-2.5 px-4 text-xs uppercase tracking-wider hover:border-gsc-danger hover:text-gsc-danger-text"
            >
              Sign Out
            </button>
          </div>
        )}

        {/* GUEST VIEW: GOOGLE + EMAIL/PASSWORD */}
        {authState?.role === 'guest' && (
          <div className="space-y-4">
            <div className="bg-gsc-elevated border border-gsc-border-subtle rounded-2xl p-4 space-y-1.5 text-xs text-gsc-text-secondary">
              <p className="font-extrabold text-gsc-text-primary text-sm">Save points &amp; unlock more Premium games</p>
              <p>
                Sign in with Google or email to persist your rewards across devices and unlock{' '}
                <strong className="text-gsc-gold-text">+1 Premium slot every 50 pts</strong> (up to {totalPremium} at {maxPoints} pts).
              </p>
            </div>

            {!isFirebaseConfigured && (
              <p className="text-xs font-semibold text-gsc-gold-text bg-gsc-gold-soft border border-gsc-gold/40 rounded-xl px-3 py-2">
                Firebase environment variables (<code>VITE_FIREBASE_*</code>) are not configured yet.
              </p>
            )}

            {/* Primary Google Sign-In Button */}
            <button
              type="button"
              disabled={isSubmitting || !isFirebaseConfigured}
              onClick={handleGoogleSignIn}
              className="gsc-interactive-card w-full min-h-[46px] px-4 py-3 rounded-xl flex items-center justify-center gap-3 text-sm font-extrabold text-gsc-text-primary cursor-pointer disabled:opacity-50"
            >
              <GoogleIcon />
              <span>{isSubmitting ? 'Connecting...' : 'Continue with Google'}</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-wider text-gsc-text-muted">
              <span className="h-px flex-1 bg-gsc-border-subtle" />
              <span>or email &amp; password</span>
              <span className="h-px flex-1 bg-gsc-border-subtle" />
            </div>

            {/* Sign In / Create Account Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-gsc-inset border border-gsc-border-subtle">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signin');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  authTab === 'signin'
                    ? 'bg-gsc-accent text-white shadow-xs'
                    : 'text-gsc-text-secondary hover:text-gsc-text-primary'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signup');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                  authTab === 'signup'
                    ? 'bg-gsc-accent text-white shadow-xs'
                    : 'text-gsc-text-secondary hover:text-gsc-text-primary'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {authTab === 'signup' && (
                <div>
                  <label htmlFor="gsc-name-input" className="block text-[11px] font-bold uppercase tracking-wider text-gsc-text-secondary mb-1">
                    Display Name
                  </label>
                  <input
                    id="gsc-name-input"
                    type="text"
                    value={displayNameInput}
                    onChange={(e) => setDisplayNameInput(e.target.value)}
                    placeholder="e.g. Prof. Ana, Studio Host..."
                    minLength={2}
                    maxLength={48}
                    required
                    className="gsc-input font-semibold"
                  />
                </div>
              )}

              <div>
                <label htmlFor="gsc-email-input" className="block text-[11px] font-bold uppercase tracking-wider text-gsc-text-secondary mb-1">
                  Email
                </label>
                <input
                  id="gsc-email-input"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="gsc-input font-semibold"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="gsc-password-input" className="block text-[11px] font-bold uppercase tracking-wider text-gsc-text-secondary">
                    Password
                  </label>
                  {authTab === 'signin' && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleForgotPassword}
                      className="text-[11px] font-bold text-gsc-accent-text hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="gsc-password-input"
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={authTab === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                  minLength={6}
                  autoComplete={authTab === 'signup' ? 'new-password' : 'current-password'}
                  required
                  className="gsc-input font-semibold"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !isFirebaseConfigured}
                className="gsc-btn-primary w-full py-3 px-4 text-sm font-extrabold"
              >
                <SvgEmoji name="lock" size={16} />
                <span>
                  {isSubmitting
                    ? 'Please wait...'
                    : authTab === 'signup'
                      ? 'Create Account'
                      : 'Sign In with Email'}
                </span>
              </button>
            </form>

            {infoMsg && (
              <p className="text-xs font-semibold text-gsc-success-text bg-gsc-success-soft border border-gsc-success/40 rounded-xl px-3 py-2">
                {infoMsg}
              </p>
            )}
            {errorMsg && (
              <p className="text-xs font-semibold text-gsc-danger-text bg-gsc-danger-soft border border-gsc-danger/40 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={onClose}
              className="gsc-btn-secondary w-full py-2.5 px-4 text-xs"
            >
              Continue as Guest (1 Premium Slot)
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-3 bg-gsc-inset/80 border-t border-gsc-border-subtle flex items-center justify-between text-[11px] text-gsc-text-muted select-none">
        <span>YonIA Enterprise · Game Show Center</span>
        <span className="tabular-nums">Firebase Auth</span>
      </div>
    </Modal>
  );
}
