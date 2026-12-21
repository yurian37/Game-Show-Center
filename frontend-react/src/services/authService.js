import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from './firebase';

const premiumGameDescriptors = import.meta.glob('../components/games/premium-plan/*/description.json');
const TOTAL_PREMIUM_GAMES = Object.keys(premiumGameDescriptors).length;

export { isFirebaseConfigured };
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
 * - Admin (verified Firestore role): all premium games without restriction.
 * - Signed-in player: 1 + floor(points / 50), capped at totalPremiumGames.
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

export function getGuestAuthState() {
  return {
    role: 'guest',
    uid: null,
    id: null,
    email: null,
    emailVerified: false,
    displayName: 'Guest',
    photoURL: null,
    points: 0,
    providerId: null,
  };
}

function sanitizeDisplayName(rawName, email) {
  const trimmed = String(rawName || '')
    .trim()
    .replace(/\s+/g, ' ');
  if (trimmed.length >= 2) {
    return trimmed.slice(0, 48);
  }
  const emailPrefix = String(email || '')
    .split('@')[0]
    .replace(/[^a-zA-Z0-9._\-\s]/g, '')
    .trim();
  if (emailPrefix.length >= 2) {
    return emailPrefix.slice(0, 48);
  }
  return 'Studio Player';
}

export function sanitizePhotoUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (trimmed.length > 512) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Invalid URL
  }
  return null;
}

function mapFirebaseAuthError(error) {
  const code = error?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Console (Authentication → Sign-in method).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    default:
      return error?.message || 'Authentication failed. Please try again.';
  }
}

async function checkAdminDocExists(uid) {
  if (!db || !uid) return false;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

function buildAuthStateFromSnapshot(fbUser, profileData, hasAdminDoc) {
  const maxPoints = getMaxPoints();
  const isVerified = Boolean(fbUser.emailVerified);
  const hasProtectedAdminRole = isVerified && (hasAdminDoc || profileData?.role === 'admin');
  const safePoints = Math.max(0, Math.min(maxPoints, Number(profileData?.points) || 0));

  return {
    role: hasProtectedAdminRole ? 'admin' : 'player',
    uid: fbUser.uid,
    id: fbUser.uid,
    email: fbUser.email || profileData?.email || null,
    emailVerified: isVerified,
    displayName: sanitizeDisplayName(profileData?.displayName || fbUser.displayName, fbUser.email),
    photoURL: sanitizePhotoUrl(profileData?.photoURL || fbUser.photoURL),
    points: hasProtectedAdminRole ? maxPoints : safePoints,
    providerId: fbUser.providerData?.[0]?.providerId || 'password',
  };
}

async function ensureUserProfileDoc(fbUser) {
  if (!db || !fbUser?.uid) return null;
  const userPath = `users/${fbUser.uid}`;
  const userRef = doc(db, 'users', fbUser.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    return { data: snap.data(), isNewUser: false };
  }

  const newProfile = {
    uid: fbUser.uid,
    displayName: sanitizeDisplayName(fbUser.displayName, fbUser.email),
    email: fbUser.email || null,
    photoURL: sanitizePhotoUrl(fbUser.photoURL),
    role: 'player',
    points: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, newProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  return { data: newProfile, isNewUser: true };
}

/**
 * Subscribes to Firebase Authentication state and keeps the signed-in user's
 * Firestore profile & protected admin role synchronized in real time.
 */
export function subscribeToAuthState(onChange) {
  if (!isFirebaseConfigured || !auth || !db) {
    onChange(getGuestAuthState());
    return () => {};
  }

  let unsubscribeProfile = null;

  const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
    if (unsubscribeProfile) {
      unsubscribeProfile();
      unsubscribeProfile = null;
    }

    if (!fbUser) {
      onChange(getGuestAuthState());
      return;
    }

    try {
      const ensured = await ensureUserProfileDoc(fbUser);
      const hasAdminDoc = fbUser.emailVerified ? await checkAdminDocExists(fbUser.uid) : false;
      onChange(buildAuthStateFromSnapshot(fbUser, ensured?.data || {}, hasAdminDoc));

      const userPath = `users/${fbUser.uid}`;
      unsubscribeProfile = onSnapshot(
        doc(db, 'users', fbUser.uid),
        (snapshot) => {
          if (!snapshot.exists()) return;
          onChange(buildAuthStateFromSnapshot(fbUser, snapshot.data(), hasAdminDoc));
        },
        (error) => {
          console.error('Firestore profile listener error:', error?.message || error, userPath);
        }
      );
    } catch (error) {
      // Fall back to authenticated player view with 0 points if Firestore rules aren't published yet
      console.error('Failed to sync Firestore profile:', error);
      onChange(buildAuthStateFromSnapshot(fbUser, { role: 'player', points: 0 }, false));
    }
  });

  return () => {
    if (unsubscribeProfile) unsubscribeProfile();
    unsubscribeAuth();
  };
}

export async function signInWithGoogle() {
  if (!isFirebaseConfigured || !auth) {
    return { success: false, error: 'Firebase is not configured. Add VITE_FIREBASE_* variables to enable sign-in.' };
  }
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    let profileData = {};
    let isNewUser = false;
    try {
      const ensured = await ensureUserProfileDoc(cred.user);
      profileData = ensured?.data || {};
      isNewUser = Boolean(ensured?.isNewUser);
    } catch {
      // Allow sign-in to complete even if Firestore rules are pending deployment
    }
    const hasAdminDoc = cred.user.emailVerified ? await checkAdminDocExists(cred.user.uid) : false;
    const authState = buildAuthStateFromSnapshot(cred.user, profileData, hasAdminDoc);
    return { success: true, authState: { ...authState, isNewUser } };
  } catch (error) {
    return { success: false, error: mapFirebaseAuthError(error) };
  }
}

export async function signInWithEmail(email, password) {
  if (!isFirebaseConfigured || !auth) {
    return { success: false, error: 'Firebase is not configured. Add VITE_FIREBASE_* variables to enable sign-in.' };
  }
  const cleanEmail = String(email || '').trim();
  const cleanPassword = String(password || '');
  if (!cleanEmail || !cleanPassword) {
    return { success: false, error: 'Please enter both email and password.' };
  }
  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
    let profileData = {};
    try {
      const ensured = await ensureUserProfileDoc(cred.user);
      profileData = ensured?.data || {};
    } catch {
      // Continue with auth user even if Firestore rules are pending
    }
    const hasAdminDoc = cred.user.emailVerified ? await checkAdminDocExists(cred.user.uid) : false;
    const authState = buildAuthStateFromSnapshot(cred.user, profileData, hasAdminDoc);
    return { success: true, authState: { ...authState, isNewUser: false } };
  } catch (error) {
    return { success: false, error: mapFirebaseAuthError(error) };
  }
}

export async function registerWithEmail(displayName, email, password) {
  if (!isFirebaseConfigured || !auth) {
    return { success: false, error: 'Firebase is not configured. Add VITE_FIREBASE_* variables to enable sign-in.' };
  }
  const cleanName = String(displayName || '').trim().replace(/\s+/g, ' ');
  const cleanEmail = String(email || '').trim();
  const cleanPassword = String(password || '');

  if (cleanName.length < 2 || cleanName.length > 48) {
    return { success: false, error: 'Display name must be between 2 and 48 characters.' };
  }
  if (!cleanEmail) {
    return { success: false, error: 'Please enter a valid email address.' };
  }
  if (cleanPassword.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters long.' };
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
    await updateProfile(cred.user, { displayName: cleanName });

    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Non-fatal if verification email rate-limited
    }

    let profileData = { displayName: cleanName, role: 'player', points: 0 };
    try {
      const ensured = await ensureUserProfileDoc(cred.user);
      profileData = ensured?.data || profileData;
    } catch {
      // Non-fatal if Firestore rules are pending
    }

    const authState = buildAuthStateFromSnapshot(cred.user, profileData, false);
    return { success: true, authState: { ...authState, isNewUser: true } };
  } catch (error) {
    return { success: false, error: mapFirebaseAuthError(error) };
  }
}

export async function resendVerificationEmail() {
  if (!auth?.currentUser) {
    return { success: false, error: 'No active user session.' };
  }
  try {
    await sendEmailVerification(auth.currentUser);
    return { success: true };
  } catch (error) {
    return { success: false, error: mapFirebaseAuthError(error) };
  }
}

export async function refreshCurrentUser() {
  if (!auth?.currentUser || !db) return null;
  try {
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshedUser = auth.currentUser;
    const ensured = await ensureUserProfileDoc(refreshedUser);
    const hasAdminDoc = refreshedUser.emailVerified ? await checkAdminDocExists(refreshedUser.uid) : false;
    return buildAuthStateFromSnapshot(refreshedUser, ensured?.data || {}, hasAdminDoc);
  } catch {
    return null;
  }
}

export async function sendPasswordReset(email) {
  if (!isFirebaseConfigured || !auth) {
    return { success: false, error: 'Firebase is not configured.' };
  }
  const cleanEmail = String(email || '').trim();
  if (!cleanEmail) {
    return { success: false, error: 'Enter your email address first to reset your password.' };
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
    return { success: true };
  } catch (error) {
    return { success: false, error: mapFirebaseAuthError(error) };
  }
}

export async function signOutAll() {
  if (!auth) return;
  try {
    await signOut(auth);
  } catch {
    // Ignore sign-out errors
  }
}

/**
 * Awards +delta points (clamped 1..5, capped at getMaxPoints()) to the signed-in
 * verified player, persisted directly to their protected Firestore document.
 */
export async function awardPlayerPoints(authState, delta = 1) {
  if (!authState || authState.role !== 'player' || !authState.uid || !db || !auth?.currentUser) {
    return { awarded: false, newPoints: authState?.points || 0, unlockedNewSlot: false };
  }

  if (!authState.emailVerified) {
    return {
      awarded: false,
      newPoints: authState.points || 0,
      unlockedNewSlot: false,
      requiresEmailVerification: true,
    };
  }

  const maxCap = getMaxPoints();
  const prevPoints = Math.max(0, Math.min(maxCap, Number(authState.points) || 0));
  if (prevPoints >= maxCap) {
    return { awarded: false, newPoints: prevPoints, unlockedNewSlot: false, atCap: true };
  }

  const safeDelta = Math.max(1, Math.min(5, Math.floor(Number(delta) || 1)));
  const newPoints = Math.min(maxCap, prevPoints + safeDelta);
  const prevSlots = getAllowedPremiumSlots(authState);
  const userPath = `users/${authState.uid}`;

  try {
    await updateDoc(doc(db, 'users', authState.uid), {
      points: newPoints,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    } catch {
      // Structured error logged; avoid crashing active gameplay
    }
    return { awarded: false, newPoints: prevPoints, unlockedNewSlot: false };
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
