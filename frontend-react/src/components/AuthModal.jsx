import React, { useState, useEffect, useRef } from 'react';
import SvgEmoji from './SvgEmoji';
import {
  getAllowedPremiumSlots,
  getMaxPoints,
  getNextUnlockInfo,
  getTotalPremiumGames,
  loginAsAdmin,
  loginWithUsername,
} from '../services/authService';

export default function AuthModal({
  isOpen,
  onClose,
  authState,
  onPlayerLoginSuccess,
  onAdminLoginSuccess,
  onSignOut,
  initialRevealAdmin = false,
}) {
  const [usernameInput, setUsernameInput] = useState('');
  const [showHiddenAdmin, setShowHiddenAdmin] = useState(false);
  const [secretTapCount, setSecretTapCount] = useState(0);
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const tapResetTimerRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setShowHiddenAdmin(Boolean(initialRevealAdmin && authState?.role === 'guest'));
      setSecretTapCount(0);
      setUsernameInput('');
      setAdminUser('');
      setAdminPass('');
      setErrorMsg('');
      setIsSubmitting(false);
    }
  }, [isOpen, initialRevealAdmin, authState?.role]);

  useEffect(() => {
    if (!isOpen || authState?.role !== 'guest') return;
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey && e.altKey && (e.key === 'Y' || e.key === 'y')) {
        e.preventDefault();
        setShowHiddenAdmin((prev) => !prev);
        setErrorMsg('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, authState?.role]);

  useEffect(() => {
    return () => {
      if (tapResetTimerRef.current) clearTimeout(tapResetTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const totalPremium = getTotalPremiumGames();
  const maxPoints = getMaxPoints();
  const allowedSlots = getAllowedPremiumSlots(authState);
  const unlockInfo = getNextUnlockInfo(authState?.points || 0);
  const progressPct = maxPoints > 0 ? Math.min(100, Math.round(((authState?.points || 0) / maxPoints) * 100)) : 100;

  const handleSecretFooterTap = () => {
    if (authState?.role !== 'guest') return;
    if (tapResetTimerRef.current) clearTimeout(tapResetTimerRef.current);
    const next = secretTapCount + 1;
    if (next >= 5) {
      setShowHiddenAdmin(true);
      setSecretTapCount(0);
      setErrorMsg('');
    } else {
      setSecretTapCount(next);
      tapResetTimerRef.current = setTimeout(() => setSecretTapCount(0), 2500);
    }
  };

  const handleUsernameSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    const res = await loginWithUsername(usernameInput);
    setIsSubmitting(false);
    if (res.success && res.authState) {
      setUsernameInput('');
      onPlayerLoginSuccess?.(res.authState);
      onClose?.();
    } else {
      setErrorMsg(res.error || 'Could not sign in with that username.');
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    const res = await loginAsAdmin(adminUser, adminPass);
    setIsSubmitting(false);
    if (res.success && res.authState) {
      setAdminUser('');
      setAdminPass('');
      setShowHiddenAdmin(false);
      onAdminLoginSuccess?.(res.authState);
      onClose?.();
    } else {
      setErrorMsg(res.error || 'Access denied.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="bg-gsc-surface border border-gsc-border-strong rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-gsc-border-subtle flex items-center justify-between bg-gsc-elevated/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gsc-accent/15 border border-gsc-accent/30 flex items-center justify-center">
              <SvgEmoji name={authState?.role === 'admin' ? 'crown' : 'sparkles'} size={22} />
            </div>
            <div>
              <h2 className="text-base font-black text-gsc-text-primary tracking-tight">
                {authState?.role === 'admin'
                  ? 'Administrator Vault'
                  : authState?.role === 'player'
                    ? 'Player Profile'
                    : 'Quick Username Sign In'}
              </h2>
              <p className="text-xs text-gsc-text-secondary">
                {authState?.role === 'admin'
                  ? 'Full unrestricted studio access'
                  : authState?.role === 'player'
                    ? 'No password needed · Points saved automatically'
                    : 'Enter a username to save points & unlock Premium'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="w-8 h-8 rounded-lg bg-gsc-inset border border-gsc-border-subtle text-gsc-text-secondary hover:text-gsc-text-primary flex items-center justify-center cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* ADMIN SIGNED IN */}
          {authState?.role === 'admin' && (
            <div className="space-y-4">
              <div className="bg-gsc-gold/10 border border-gsc-gold/40 rounded-2xl p-4 flex items-center gap-3">
                <SvgEmoji name="crown" size={28} />
                <div>
                  <p className="text-sm font-black text-gsc-gold-text">{authState.displayName}</p>
                  <p className="text-xs text-gsc-text-secondary">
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
                className="w-full py-2.5 px-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-gsc-danger-text text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Sign Out Admin Session
              </button>
            </div>
          )}

          {/* PLAYER SIGNED IN (USERNAME) */}
          {authState?.role === 'player' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 bg-gsc-elevated border border-gsc-border-subtle rounded-2xl p-4">
                <div className="w-12 h-12 rounded-full bg-gsc-accent/20 border border-gsc-accent/40 flex items-center justify-center font-black text-gsc-accent-text text-lg shrink-0">
                  {(authState.displayName || 'P').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-gsc-text-primary truncate">{authState.displayName}</p>
                  <p className="text-xs font-mono text-gsc-text-muted truncate">@{authState.username}</p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-gsc-gold/15 border border-gsc-gold/40 text-gsc-gold-text text-xs font-black tabular-nums shrink-0">
                  {authState.points} / {maxPoints} PTS
                </span>
              </div>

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
              <div className="bg-gsc-elevated/50 border border-gsc-border-subtle rounded-2xl p-3.5 text-xs text-gsc-text-secondary space-y-1.5">
                <p className="font-extrabold text-gsc-text-primary text-[11px] uppercase tracking-wider">How to earn points</p>
                <p>• <strong className="text-gsc-success-text">+1 pt</strong> when you create &amp; launch a round of activities.</p>
                <p>• <strong className="text-gsc-success-text">+1 pt</strong> when you stay in the Arena for 10+ minutes and finish the round.</p>
                <p>• Every <strong className="text-gsc-gold-text">50 pts</strong> unlocks +1 extra Premium slot (cap: {maxPoints} pts).</p>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await onSignOut?.();
                  onClose?.();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-gsc-elevated hover:bg-rose-500/15 border border-gsc-border-strong hover:border-rose-500/40 text-gsc-text-secondary hover:text-gsc-danger-text text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Switch Username / Sign Out
              </button>
            </div>
          )}

          {/* GUEST VIEW: PASSWORDLESS USERNAME LOGIN */}
          {authState?.role === 'guest' && (
            <div className="space-y-4">
              <div className="bg-gsc-elevated border border-gsc-border-subtle rounded-2xl p-4 space-y-2 text-xs text-gsc-text-secondary">
                <p className="font-extrabold text-gsc-text-primary text-sm">Sign in with just a username</p>
                <p>
                  No password or email required. Enter your username to save your points and unlock{' '}
                  <strong className="text-gsc-gold-text">+1 Premium slot every 50 pts</strong> (up to {totalPremium} Premium games at {maxPoints} pts).
                </p>
              </div>

              <form onSubmit={handleUsernameSubmit} className="space-y-3">
                <div>
                  <label htmlFor="gsc-username-input" className="block text-[11px] font-bold uppercase tracking-wider text-gsc-text-secondary mb-1.5">
                    Username
                  </label>
                  <input
                    id="gsc-username-input"
                    type="text"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="e.g. TeacherAna, StudioHost..."
                    minLength={2}
                    maxLength={32}
                    required
                    autoFocus
                    className="w-full px-4 py-3 rounded-xl bg-gsc-inset border border-gsc-border-strong text-gsc-text-primary text-sm font-semibold focus:outline-none focus:border-gsc-accent"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting || usernameInput.trim().length < 2}
                  className="gsc-btn-primary w-full py-3 px-4 text-sm font-extrabold disabled:opacity-50"
                >
                  <SvgEmoji name="user" size={16} />
                  <span>{isSubmitting ? 'Signing in...' : 'Continue with Username'}</span>
                </button>
              </form>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-4 rounded-xl bg-gsc-elevated hover:bg-gsc-inset border border-gsc-border-strong text-gsc-text-secondary hover:text-gsc-text-primary text-xs font-bold transition-colors cursor-pointer"
              >
                Continue as Guest (1 Premium Slot)
              </button>

              {/* HIDDEN ADMIN ACCESS SECTION (only revealed via secret trigger) */}
              {showHiddenAdmin && (
                <form
                  onSubmit={handleAdminSubmit}
                  className="mt-4 pt-4 border-t border-gsc-border-strong space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-widest text-gsc-gold-text inline-flex items-center gap-1.5">
                      <SvgEmoji name="lock" size={12} /> Studio Vault Access
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHiddenAdmin(false)}
                      className="text-[10px] text-gsc-text-muted hover:text-gsc-text-primary cursor-pointer"
                    >
                      Hide
                    </button>
                  </div>
                  <input
                    type="text"
                    value={adminUser}
                    onChange={(e) => setAdminUser(e.target.value)}
                    placeholder="Administrator ID"
                    autoComplete="off"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gsc-inset border border-gsc-border-strong text-gsc-text-primary text-xs font-semibold focus:outline-none focus:border-gsc-accent"
                  />
                  <input
                    type="password"
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="Access Passkey"
                    autoComplete="off"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-gsc-inset border border-gsc-border-strong text-gsc-text-primary text-xs font-semibold focus:outline-none focus:border-gsc-accent"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 px-4 rounded-xl bg-gsc-gold hover:opacity-90 text-slate-950 text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? 'Verifying...' : 'Unlock Studio Admin'}
                  </button>
                </form>
              )}

              {errorMsg && (
                <p className="text-xs font-semibold text-gsc-danger-text bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                  {errorMsg}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Subtle footer with hidden 5-tap trigger for Guest */}
        <div className="px-6 py-3 bg-gsc-inset/80 border-t border-gsc-border-subtle flex items-center justify-between text-[11px] text-gsc-text-muted select-none">
          <span
            onClick={handleSecretFooterTap}
            className="cursor-default"
          >
            YonIA Enterprise · Game Show Center
          </span>
          <span className="tabular-nums">Username Auth</span>
        </div>
      </div>
    </div>
  );
}
