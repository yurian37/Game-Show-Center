const premiumGameDescriptors = import.meta.glob('../components/games/premium-plan/*/description.json');
const TOTAL_PREMIUM_GAMES = Object.keys(premiumGameDescriptors).length;

const ADMIN_VAULT_SALT = 'gsc-yonia-vault-v1';
const ADMIN_USER_DIGEST = '3eef834f56f87361df9df44692bde5dbd9f891b72b591b8532552689ac7bf733';
const ADMIN_PASS_DIGEST = 'aa1eb9b4ee3f93c1728099d4bffcd09e83a742ddda36cbd32ebad3475c544f3f';
const ADMIN_SESSION_KEY = 'gsc_admin_vault_session_v1';

const USER_SESSION_KEY = 'gsc_username_session_v1';
const LOCAL_USERS_DB_KEY = 'gsc_local_users_db_v1';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

export const POINTS_PER_PREMIUM_SLOT = 50;
export const ARENA_BONUS_MIN_MS = 10 * 60 * 1000; // 10 minutes

export function getTotalPremiumGames() {
  return TOTAL_PREMIUM_GAMES;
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
 * - Signed-in player (username): 1 + floor(points / 50), capped at totalPremiumGames.
 * - Guest: 1 premium game.
 */
export function getAllowedPremiumSlots(authState) {
  const totalPremium = getTotalPremiumGames();
  if (!authState) return Math.min(1, totalPremium);
  if (authState.role === 'admin') return totalPremium;
  if (authState.role === 'player' || authState.role === 'google') {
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
          username: cleanUser,
          displayName: cleanUser,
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

// =========================================================================
// PASSWORDLESS USERNAME AUTH (BACKEND BASIC DB + GRACEFUL LOCAL FALLBACK)
// =========================================================================

function readLocalUsersDb() {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_DB_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalUsersDb(db) {
  try {
    localStorage.setItem(LOCAL_USERS_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors
  }
}

function savePlayerSession(player) {
  try {
    localStorage.setItem(
      USER_SESSION_KEY,
      JSON.stringify({
        username: player.username,
        displayName: player.displayName,
        points: player.points,
      })
    );
  } catch {
    // Ignore
  }
}

function clearPlayerSession() {
  try {
    localStorage.removeItem(USER_SESSION_KEY);
  } catch {
    // Ignore
  }
}

function normalizeUsernameInput(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

export async function loginWithUsername(rawUsername) {
  const displayName = normalizeUsernameInput(rawUsername);
  if (displayName.length < 2 || displayName.length > 32) {
    return { success: false, error: 'Username must be between 2 and 32 characters.' };
  }

  clearAdminSession();
  const key = displayName.toLowerCase();
  const maxPoints = getMaxPoints();

  // 1. Primary path: Basic User & Points DB on backend-java
  try {
    const resp = await fetch(`${API_BASE}/api/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: displayName }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { success: false, error: data.error || 'Invalid username.' };
    }

    const safePoints = Math.max(0, Math.min(maxPoints, Number(data.points) || 0));
    const authState = {
      role: 'player',
      id: data.username || key,
      username: data.username || key,
      displayName: data.displayName || displayName,
      points: safePoints,
      isNewUser: Boolean(data.isNewUser),
      storageMode: 'backend',
    };
    savePlayerSession(authState);
    return { success: true, authState };
  } catch {
    // 2. Graceful offline fallback if backend is not currently reachable
    const db = readLocalUsersDb();
    const existing = db[key];
    const isNewUser = !existing;
    const safePoints = Math.max(0, Math.min(maxPoints, Number(existing?.points) || 0));
    const record = {
      username: key,
      displayName: existing?.displayName || displayName,
      points: safePoints,
    };
    db[key] = record;
    writeLocalUsersDb(db);

    const authState = {
      role: 'player',
      id: record.username,
      username: record.username,
      displayName: record.displayName,
      points: record.points,
      isNewUser,
      storageMode: 'local',
    };
    savePlayerSession(authState);
    return { success: true, authState };
  }
}

export async function restoreSavedUserSession() {
  if (isAdminSessionActive()) return null;
  let saved = null;
  try {
    const raw = localStorage.getItem(USER_SESSION_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!saved || !saved.username) return null;

  const maxPoints = getMaxPoints();
  try {
    const resp = await fetch(`${API_BASE}/api/users/${encodeURIComponent(saved.username)}`);
    if (resp.ok) {
      const data = await resp.json();
      const safePoints = Math.max(0, Math.min(maxPoints, Number(data.points) || 0));
      const refreshed = {
        role: 'player',
        id: data.username || saved.username,
        username: data.username || saved.username,
        displayName: data.displayName || saved.displayName || saved.username,
        points: safePoints,
        storageMode: 'backend',
      };
      savePlayerSession(refreshed);
      return refreshed;
    }
  } catch {
    // Use cached session if backend is offline
  }

  return {
    role: 'player',
    id: saved.username,
    username: saved.username,
    displayName: saved.displayName || saved.username,
    points: Math.max(0, Math.min(maxPoints, Number(saved.points) || 0)),
    storageMode: 'local',
  };
}

export async function signOutAll() {
  clearAdminSession();
  clearPlayerSession();
}

/**
 * Awards +delta points to the active username player, persisted in backend DB (capped at getMaxPoints()).
 */
export async function awardPlayerPoints(authState, delta = 1) {
  if (!authState || authState.role !== 'player' || !authState.username) {
    return { awarded: false, newPoints: authState?.points || 0, unlockedNewSlot: false };
  }

  const maxCap = getMaxPoints();
  const prevPoints = Math.max(0, Math.min(maxCap, Number(authState.points) || 0));
  if (prevPoints >= maxCap) {
    return { awarded: false, newPoints: prevPoints, unlockedNewSlot: false, atCap: true };
  }

  const prevSlots = getAllowedPremiumSlots(authState);
  let newPoints = Math.min(maxCap, prevPoints + delta);

  try {
    const resp = await fetch(`${API_BASE}/api/users/${encodeURIComponent(authState.username)}/points`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta, maxCap }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (typeof data.points === 'number') {
        newPoints = Math.max(0, Math.min(maxCap, data.points));
      }
    }
  } catch {
    // Fallback to local storage DB if backend is unavailable
    const db = readLocalUsersDb();
    const key = authState.username.toLowerCase();
    db[key] = {
      username: key,
      displayName: authState.displayName || authState.username,
      points: newPoints,
    };
    writeLocalUsersDb(db);
  }

  savePlayerSession({
    username: authState.username,
    displayName: authState.displayName || authState.username,
    points: newPoints,
  });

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
    username: null,
    displayName: 'Guest',
    points: 0,
  };
}
