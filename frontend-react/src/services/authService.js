import { supabase, isSupabaseConfigured } from './supabaseClient';
import { gamesList } from '../components/games/gamesRegistry';

const ADMIN_VAULT_SALT = 'gsc-yonia-vault-v1';
const ADMIN_USER_DIGEST = '3eef834f56f87361df9df44692bde5dbd9f891b72b591b8532552689ac7bf733';
const ADMIN_PASS_DIGEST = 'aa1eb9b4ee3f93c1728099d4bffcd09e83a742ddda36cbd32ebad3475c544f3f';
const ADMIN_SESSION_KEY = 'gsc_admin_vault_session_v1';

export const POINTS_PER_PREMIUM_SLOT = 50;
export const ARENA_BONUS_MIN_MS = 10 * 60 * 1000; // 10 minutes

export function getTotalPremiumGames() {
  return gamesList.filter((g) => g.plan === 'premium').length;
}

/**
 * Dynamic points cap: (numPremiumGames * 50) - 50.
 * Example with 5 premium games: (5 * 50) - 50 = 200 points.
 */
export function getMaxPoints() {
  const totalPremium = getTotalPremiumGames();
  return Math.max(0, totalPremium * POINTS_PER_PREMIUM_SLOT - POINTS_PER_PREMIUM_SLOT);
}

/**
 * Computes how many Premium games the current user can pick per match.
 * - Admin: all premium games without restriction.
 * - Google-linked user: 1 + floor(points / 50), capped at totalPremiumGames.
 * - Guest (unlinked): 1 premium game.
 */
export function getAllowedPremiumSlots(authState) {
  const totalPremium = getTotalPremiumGames();
  if (!authState) return Math.min(1, totalPremium);
  if (authState.role === 'admin') return totalPremium;
  if (authState.role === 'google') {
    const pts = Math.max(0, Math.min(getMaxPoints(), Number(authState.points) || 0));
    return Math.min(totalPremium, 1 + Math.floor(pts / POINTS_PER_PREMIUM_SLOT));
  }
  return Math.min(1, totalPremium);
}

export function getNextUnlockInfo(points) {
  const maxPoints = getMaxPoints();
  const clamped = Math.max(0, Math.min(maxPoints, Number(points) || 0));
  if (clamped >= maxPoints) {
    return { isMaxed: true, current: clamped, max: maxPoints, nextThreshold: maxPoints, remaining: 0 };
  }
  const nextThreshold = (Math.floor(clamped / POINTS_PER_PREMIUM_SLOT) + 1) * POINTS_PER_PREMIUM_SLOT;
  return {
    isMaxed: false,
    current: clamped,
    max: maxPoints,
    nextThreshold,
    remaining: Math.max(0, nextThreshold - clamped),
  };
}

async function sha256Hex(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function isAdminSessionActive() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === ADMIN_USER_DIGEST.slice(0, 24);
  } catch {
    return false;
  }
}

export async function loginAsAdmin(username, password) {
  const cleanUser = (username || '').trim();
  const cleanPass = (password || '').trim();
  if (!cleanUser || !cleanPass) {
    return { success: false, error: 'Please enter both username and password.' };
  }

  try {
    const [uHex, pHex] = await Promise.all([
      sha256Hex(`${ADMIN_VAULT_SALT}|user|${cleanUser}`),
      sha256Hex(`${ADMIN_VAULT_SALT}|pass|${cleanPass}`),
    ]);

    if (timingSafeHexEqual(uHex, ADMIN_USER_DIGEST) && timingSafeHexEqual(pHex, ADMIN_PASS_DIGEST)) {
      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, ADMIN_USER_DIGEST.slice(0, 24));
      } catch {
        // Ignore storage restrictions
      }
      return {
        success: true,
        authState: {
          role: 'admin',
          id: 'admin-vault',
          displayName: cleanUser,
          email: null,
          avatarUrl: null,
          points: getMaxPoints(),
        },
      };
    }

    return { success: false, error: 'Invalid administrator credentials.' };
  } catch {
    return { success: false, error: 'Secure cryptographic verification is unavailable in this browser context.' };
  }
}

export function clearAdminSession() {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignore
  }
}

export async function signInWithGoogle() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      success: false,
      error: 'Google login requires Supabase configuration (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).',
    };
  }

  clearAdminSession();

  const redirectTo = `${window.location.origin}${window.location.pathname}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

export async function signOutAll() {
  clearAdminSession();
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore signout errors
    }
  }
}

/**
 * Checks if the Google-authenticated user exists in `public.user_profiles`.
 * - If not found: inserts with 0 points.
 * - If found: returns existing points.
 */
export async function syncGoogleUserProfile(user) {
  if (!user || !supabase) return null;

  const displayName =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'Player';
  const avatarUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture || null;
  const email = user.email || null;

  const { data: existing, error: selectErr } = await supabase
    .from('user_profiles')
    .select('id, points, display_name, avatar_url')
    .eq('id', user.id)
    .maybeSingle();

  if (selectErr) {
    console.error('[AuthService] Error reading user_profiles:', selectErr.message);
    return {
      role: 'google',
      id: user.id,
      displayName,
      email,
      avatarUrl,
      points: 0,
      dbError: selectErr.message,
    };
  }

  if (!existing) {
    const { data: inserted, error: insertErr } = await supabase
      .from('user_profiles')
      .insert({
        id: user.id,
        email,
        display_name: displayName,
        avatar_url: avatarUrl,
        points: 0,
      })
      .select('points')
      .single();

    if (insertErr) {
      console.error('[AuthService] Error inserting user_profiles:', insertErr.message);
    }

    return {
      role: 'google',
      id: user.id,
      displayName,
      email,
      avatarUrl,
      points: inserted?.points ?? 0,
      isNewUser: true,
    };
  }

  // Keep profile metadata fresh without touching points
  if (existing.display_name !== displayName || existing.avatar_url !== avatarUrl) {
    supabase
      .from('user_profiles')
      .update({ display_name: displayName, avatar_url: avatarUrl })
      .eq('id', user.id)
      .then(() => {})
      .catch(() => {});
  }

  const maxPoints = getMaxPoints();
  const safePoints = Math.max(0, Math.min(maxPoints, Number(existing.points) || 0));

  return {
    role: 'google',
    id: user.id,
    displayName,
    email,
    avatarUrl,
    points: safePoints,
    isNewUser: false,
  };
}

/**
 * Awards +delta points to the active Google-linked user, strictly capped at getMaxPoints().
 */
export async function awardGoogleUserPoints(authState, delta = 1) {
  if (!authState || authState.role !== 'google' || !authState.id || !supabase) {
    return { awarded: false, newPoints: authState?.points || 0, unlockedNewSlot: false };
  }

  const maxCap = getMaxPoints();
  const prevPoints = Math.max(0, Math.min(maxCap, Number(authState.points) || 0));
  if (prevPoints >= maxCap) {
    return { awarded: false, newPoints: prevPoints, unlockedNewSlot: false, atCap: true };
  }

  const prevSlots = getAllowedPremiumSlots(authState);
  let newPoints = Math.min(maxCap, prevPoints + delta);

  // Prefer atomic PostgreSQL RPC; fallback to direct capped update if RPC not deployed yet
  const { data: rpcPoints, error: rpcError } = await supabase.rpc('award_user_points', {
    delta_points: delta,
    max_cap: maxCap,
  });

  if (!rpcError && typeof rpcPoints === 'number') {
    newPoints = Math.max(0, Math.min(maxCap, rpcPoints));
  } else {
    const { data: updated, error: updErr } = await supabase
      .from('user_profiles')
      .update({ points: newPoints })
      .eq('id', authState.id)
      .select('points')
      .single();

    if (updErr) {
      console.error('[AuthService] Could not award points:', updErr.message);
      return { awarded: false, newPoints: prevPoints, unlockedNewSlot: false, error: updErr.message };
    }
    if (typeof updated?.points === 'number') {
      newPoints = Math.max(0, Math.min(maxCap, updated.points));
    }
  }

  const nextSlots = getAllowedPremiumSlots({ ...authState, points: newPoints });

  return {
    awarded: newPoints > prevPoints,
    delta: newPoints - prevPoints,
    newPoints,
    unlockedNewSlot: nextSlots > prevSlots,
    newSlots: nextSlots,
  };
}

export function getGuestAuthState() {
  return {
    role: 'guest',
    id: null,
    displayName: 'Guest',
    email: null,
    avatarUrl: null,
    points: 0,
  };
}
