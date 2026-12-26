/**
 * Dual-Screen Stage Synchronization Engine (Host <-> Public Audience Projector)
 *
 * Transport: BroadcastChannel ('gsc_stage_<sessionId>') + localStorage snapshot ('gsc_stage_state_<sessionId>')
 * Security / Anti-Spoiler invariant:
 * - Only public metadata ({ name, plan }) is kept for selectedGames.
 * - `hostSecret` is stripped recursively and NEVER persisted or broadcast.
 */

export const STAGE_CHANNEL_PREFIX = 'gsc_stage_';
export const STAGE_STORAGE_PREFIX = 'gsc_stage_state_';

export const STAGE_HEARTBEAT_INTERVAL_MS = 3000;
export const STAGE_CONNECTION_TIMEOUT_MS = 7500;

export const STAGE_PHASES = Object.freeze({
  WAITING: 'waiting',
  ARENA: 'arena',
  WINNER: 'winner',
  CLOSED: 'closed',
});

export const STAGE_THEMES = Object.freeze({
  DARK: 'dark',
  LIGHT: 'light',
});

export const STAGE_AUDIO_TARGETS = Object.freeze({
  AUDIENCE: 'audience',
  HOST: 'host',
  BOTH: 'both',
});

export const STAGE_MESSAGE_TYPES = Object.freeze({
  HELLO: 'STAGE_HELLO',
  ACK: 'STAGE_ACK',
  STATE_SYNC: 'STAGE_STATE_SYNC',
  HEARTBEAT: 'STAGE_HEARTBEAT',
  SFX: 'STAGE_SFX',
  AUDIENCE_BYE: 'STAGE_AUDIENCE_BYE',
  HOST_CLOSED: 'STAGE_HOST_CLOSED',
});

const VALID_PHASES = new Set(Object.values(STAGE_PHASES));
const VALID_THEMES = new Set(Object.values(STAGE_THEMES));
const VALID_AUDIO_TARGETS = new Set(Object.values(STAGE_AUDIO_TARGETS));

function normalizeSessionId(sessionId) {
  if (typeof sessionId !== 'string') return '';
  return sessionId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
}

function generateRandomToken(length = 8) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i += 1) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }
  let fallback = '';
  for (let i = 0; i < length; i += 1) {
    fallback += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return fallback;
}

/**
 * Generates a unique, URL-safe session identifier for a live dual-screen match.
 */
export function createStageSessionId() {
  const timePart = Date.now().toString(36);
  const randPart = generateRandomToken(8);
  return `s_${timePart}_${randPart}`;
}

/**
 * Parses URL query parameters to detect public audience projector mode.
 */
export function parseStageQueryParams(search) {
  const rawSearch =
    typeof search === 'string'
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  const params = new URLSearchParams(rawSearch);
  const stage = params.get('stage');
  const sessionId = normalizeSessionId(params.get('session') || '');
  return {
    isPublicStage: stage === 'public',
    stage,
    sessionId,
  };
}

/**
 * Builds the Audience Stage URL over `window.location.origin + window.location.pathname`
 * so Vercel static routing serves index.html with zero 404s and no router library.
 */
export function buildAudienceStageUrl(sessionId) {
  const cleanId = normalizeSessionId(sessionId);
  const params = new URLSearchParams();
  params.set('stage', 'public');
  if (cleanId) {
    params.set('session', cleanId);
  }
  if (typeof window === 'undefined') {
    return `?${params.toString()}`;
  }
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?${params.toString()}`;
}

export function getStageStorageKey(sessionId) {
  const cleanId = normalizeSessionId(sessionId);
  return cleanId ? `${STAGE_STORAGE_PREFIX}${cleanId}` : '';
}

export function getStageChannelName(sessionId) {
  const cleanId = normalizeSessionId(sessionId);
  return cleanId ? `${STAGE_CHANNEL_PREFIX}${cleanId}` : '';
}

function readPreferredThemeFallback() {
  if (typeof window === 'undefined') return STAGE_THEMES.DARK;
  try {
    return localStorage.getItem('gsc_theme') === STAGE_THEMES.LIGHT
      ? STAGE_THEMES.LIGHT
      : STAGE_THEMES.DARK;
  } catch {
    return STAGE_THEMES.DARK;
  }
}

/**
 * Deeply clones a public payload while guaranteeing `hostSecret` can never leak
 * at any nesting level into BroadcastChannel or localStorage.
 */
function stripHostSecrets(value, depth = 0) {
  if (depth > 12 || value === null || value === undefined) return value ?? null;
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripHostSecrets(item, depth + 1));
  }
  const clean = {};
  for (const [key, val] of Object.entries(value)) {
    if (key === 'hostSecret') continue;
    clean[key] = stripHostSecrets(val, depth + 1);
  }
  return clean;
}

function sanitizePublicSelectedGames(selectedGames) {
  if (!Array.isArray(selectedGames)) return [];
  return selectedGames
    .filter((g) => g && (typeof g === 'string' || typeof g === 'object'))
    .map((g) => {
      if (typeof g === 'string') {
        return { name: g, plan: 'basic' };
      }
      return {
        name: String(g.name || 'Game'),
        plan: g.plan === 'premium' ? 'premium' : 'basic',
      };
    });
}

function sanitizePublicProfiles(profiles) {
  if (!Array.isArray(profiles)) return [];
  return profiles
    .filter((p) => p && typeof p === 'object')
    .map((p, idx) => ({
      id: p.id ?? `player_${idx}`,
      name: String(p.name || `Player ${idx + 1}`),
      ...(typeof p.avatar === 'string' ? { avatar: p.avatar } : {}),
      ...(typeof p.customAvatar === 'string' ? { customAvatar: p.customAvatar } : {}),
      ...(typeof p.team === 'string' ? { team: p.team } : {}),
      ...(typeof p.colorIndex === 'number' ? { colorIndex: p.colorIndex } : {}),
    }));
}

function sanitizeScoresMap(scores) {
  if (!scores || typeof scores !== 'object' || Array.isArray(scores)) return {};
  const out = {};
  for (const [id, rawScore] of Object.entries(scores)) {
    const num = Number(rawScore);
    out[id] = Number.isFinite(num) ? num : 0;
  }
  return out;
}

function sanitizeScoreFxMap(scoreFx) {
  if (!scoreFx || typeof scoreFx !== 'object' || Array.isArray(scoreFx)) return {};
  const out = {};
  for (const [id, fx] of Object.entries(scoreFx)) {
    if (fx && typeof fx === 'object') {
      const delta = Number(fx.delta);
      const nonce = Number(fx.nonce);
      if (Number.isFinite(delta) && Number.isFinite(nonce)) {
        out[id] = { delta, nonce };
      }
    }
  }
  return out;
}

function sanitizeGameTransition(gameTransition) {
  if (!gameTransition || typeof gameTransition !== 'object') return null;
  return {
    id: gameTransition.id ?? Date.now(),
    targetIndex: Number.isFinite(Number(gameTransition.targetIndex))
      ? Number(gameTransition.targetIndex)
      : 0,
    index: Number.isFinite(Number(gameTransition.index))
      ? Number(gameTransition.index)
      : 0,
    total: Number.isFinite(Number(gameTransition.total))
      ? Number(gameTransition.total)
      : 0,
    gameName: String(gameTransition.gameName || 'Activity'),
    plan: gameTransition.plan === 'premium' ? 'premium' : 'basic',
  };
}

function sanitizeWinnerPayload(winnerPayload) {
  if (!winnerPayload || typeof winnerPayload !== 'object') return null;
  return {
    gameMode: typeof winnerPayload.gameMode === 'string' ? winnerPayload.gameMode : '1vs1',
    profiles: sanitizePublicProfiles(winnerPayload.profiles),
    scores: sanitizeScoresMap(winnerPayload.scores),
    selectedGames: sanitizePublicSelectedGames(winnerPayload.selectedGames),
  };
}

/**
 * Creates a default public stage state snapshot adhering strictly to STAGE_STATE_SYNC schema.
 */
export function createInitialStageState(overrides = {}) {
  const base = {
    phase: STAGE_PHASES.WAITING,
    theme: readPreferredThemeFallback(),
    audioTarget: STAGE_AUDIO_TARGETS.AUDIENCE,
    gameMode: '1vs1',
    profiles: [],
    scores: {},
    scoreFx: {},
    leaderIds: [],
    currentGameIndex: 0,
    selectedGames: [],
    activeGamePublicState: null,
    gameTransition: null,
    activeChanceOverlay: null,
    winnerPayload: null,
    updatedAt: Date.now(),
  };
  return sanitizeStageState({ ...base, ...(overrides || {}) });
}

/**
 * Enforces the STAGE_STATE_SYNC schema and strips any private/spoiler properties.
 */
export function sanitizeStageState(rawState = {}) {
  const src = rawState && typeof rawState === 'object' ? rawState : {};

  const phase = VALID_PHASES.has(src.phase) ? src.phase : STAGE_PHASES.WAITING;
  const theme = VALID_THEMES.has(src.theme) ? src.theme : readPreferredThemeFallback();
  const audioTarget = VALID_AUDIO_TARGETS.has(src.audioTarget)
    ? src.audioTarget
    : STAGE_AUDIO_TARGETS.AUDIENCE;

  const gameMode = typeof src.gameMode === 'string' && src.gameMode.trim()
    ? src.gameMode.trim()
    : '1vs1';

  const currentGameIndex =
    Number.isInteger(src.currentGameIndex) && src.currentGameIndex >= 0
      ? src.currentGameIndex
      : 0;

  const leaderIds = Array.isArray(src.leaderIds)
    ? src.leaderIds.filter((id) => typeof id === 'string' || typeof id === 'number')
    : [];

  return {
    phase,
    theme,
    audioTarget,
    gameMode,
    profiles: sanitizePublicProfiles(src.profiles),
    scores: sanitizeScoresMap(src.scores),
    scoreFx: sanitizeScoreFxMap(src.scoreFx),
    leaderIds,
    currentGameIndex,
    selectedGames: sanitizePublicSelectedGames(src.selectedGames),
    activeGamePublicState:
      src.activeGamePublicState && typeof src.activeGamePublicState === 'object'
        ? stripHostSecrets(src.activeGamePublicState)
        : null,
    gameTransition: sanitizeGameTransition(src.gameTransition),
    activeChanceOverlay:
      src.activeChanceOverlay && typeof src.activeChanceOverlay === 'object'
        ? stripHostSecrets(src.activeChanceOverlay)
        : null,
    winnerPayload: sanitizeWinnerPayload(src.winnerPayload),
    updatedAt: Number.isFinite(Number(src.updatedAt)) ? Number(src.updatedAt) : Date.now(),
  };
}

/**
 * Reads the persisted public snapshot for `sessionId` from localStorage.
 */
export function readStoredStageState(sessionId) {
  if (typeof window === 'undefined') return null;
  const storageKey = getStageStorageKey(sessionId);
  if (!storageKey) return null;
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return sanitizeStageState(parsed);
  } catch {
    return null;
  }
}

/**
 * Writes a sanitized public snapshot for `sessionId` to localStorage.
 */
export function writeStoredStageState(sessionId, state) {
  if (typeof window === 'undefined') return null;
  const storageKey = getStageStorageKey(sessionId);
  if (!storageKey) return null;
  const sanitized = sanitizeStageState(state);
  try {
    localStorage.setItem(storageKey, JSON.stringify(sanitized));
  } catch {
    // Ignore quota or private-browsing storage restrictions
  }
  return sanitized;
}

export function clearStoredStageState(sessionId) {
  if (typeof window === 'undefined') return;
  const storageKey = getStageStorageKey(sessionId);
  if (!storageKey) return;
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage restrictions
  }
}

function openBroadcastChannel(channelName) {
  if (!channelName || typeof BroadcastChannel === 'undefined') return null;
  try {
    return new BroadcastChannel(channelName);
  } catch {
    return null;
  }
}

/**
 * Opens the Host-side synchronization channel (Screen 1 — single source of truth).
 *
 * @param {string} sessionId
 * @param {object} [options]
 * @param {(info: { count: number, sessionId: string }) => void} [options.onAudienceConnect]
 * @param {(info: { count: number, sessionId: string }) => void} [options.onAudienceDisconnect]
 * @param {object} [options.initialState]
 */
export function createHostChannel(
  sessionId,
  { onAudienceConnect, onAudienceDisconnect, initialState } = {}
) {
  const cleanSessionId = normalizeSessionId(sessionId) || createStageSessionId();
  const channelName = getStageChannelName(cleanSessionId);
  const channel = openBroadcastChannel(channelName);

  let isClosed = false;
  let wasAudienceConnected = false;
  let hasPublishedState = Boolean(initialState);
  const audienceClients = new Map(); // clientId -> lastSeenTimestamp

  let currentState = createInitialStageState(initialState || {});
  if (initialState) {
    currentState = writeStoredStageState(cleanSessionId, currentState) || currentState;
  }

  const safePost = (payload) => {
    if (isClosed || !channel) return;
    try {
      channel.postMessage({
        ...payload,
        sessionId: cleanSessionId,
        timestamp: Date.now(),
      });
    } catch {
      // Ignore post errors if channel is closing
    }
  };

  const evaluateAudienceConnection = () => {
    if (isClosed) return;
    const isNowConnected = audienceClients.size > 0;
    if (!wasAudienceConnected && isNowConnected) {
      wasAudienceConnected = true;
      onAudienceConnect?.({ count: audienceClients.size, sessionId: cleanSessionId });
    } else if (wasAudienceConnected && !isNowConnected) {
      wasAudienceConnected = false;
      onAudienceDisconnect?.({ count: 0, sessionId: cleanSessionId });
    }
  };

  const sendAckAndState = (targetClientId = null) => {
    safePost({
      type: STAGE_MESSAGE_TYPES.ACK,
      role: 'host',
      targetClientId,
    });
    if (hasPublishedState) {
      safePost({
        type: STAGE_MESSAGE_TYPES.STATE_SYNC,
        state: currentState,
      });
    }
  };

  const handleMessage = (event) => {
    if (isClosed) return;
    const msg = event?.data;
    if (!msg || typeof msg !== 'object' || msg.sessionId !== cleanSessionId) return;

    if (msg.type === STAGE_MESSAGE_TYPES.HELLO) {
      const clientId = typeof msg.clientId === 'string' && msg.clientId ? msg.clientId : 'audience_default';
      audienceClients.set(clientId, Date.now());
      evaluateAudienceConnection();
      sendAckAndState(clientId);
      return;
    }

    if (msg.type === STAGE_MESSAGE_TYPES.HEARTBEAT && msg.role === 'audience') {
      const clientId = typeof msg.clientId === 'string' && msg.clientId ? msg.clientId : 'audience_default';
      const isNewClient = !audienceClients.has(clientId);
      audienceClients.set(clientId, Date.now());
      evaluateAudienceConnection();
      if (isNewClient) {
        sendAckAndState(clientId);
      }
      return;
    }

    if (msg.type === STAGE_MESSAGE_TYPES.AUDIENCE_BYE) {
      const clientId = typeof msg.clientId === 'string' && msg.clientId ? msg.clientId : 'audience_default';
      audienceClients.delete(clientId);
      evaluateAudienceConnection();
    }
  };

  if (channel) {
    channel.addEventListener('message', handleMessage);
  }

  // Prune disconnected audience tabs & broadcast host heartbeat every 3 seconds
  const heartbeatTimer =
    typeof window !== 'undefined'
      ? window.setInterval(() => {
          if (isClosed) return;
          const now = Date.now();
          for (const [clientId, lastSeen] of audienceClients.entries()) {
            if (now - lastSeen > STAGE_CONNECTION_TIMEOUT_MS) {
              audienceClients.delete(clientId);
            }
          }
          evaluateAudienceConnection();
          safePost({
            type: STAGE_MESSAGE_TYPES.HEARTBEAT,
            role: 'host',
          });
        }, STAGE_HEARTBEAT_INTERVAL_MS)
      : null;

  // Announce host readiness immediately in case Screen 2 was opened beforehand
  sendAckAndState(null);

  const publishState = (nextStateOrUpdater) => {
    if (isClosed) return currentState;
    hasPublishedState = true;
    const rawNext =
      typeof nextStateOrUpdater === 'function'
        ? nextStateOrUpdater(currentState)
        : { ...currentState, ...(nextStateOrUpdater || {}) };

    currentState = sanitizeStageState({
      ...rawNext,
      updatedAt: Date.now(),
    });

    writeStoredStageState(cleanSessionId, currentState);
    safePost({
      type: STAGE_MESSAGE_TYPES.STATE_SYNC,
      state: currentState,
    });
    return currentState;
  };

  const close = ({
    preserveSnapshot = currentState.phase === STAGE_PHASES.WINNER,
    notifyHostClosed = currentState.phase !== STAGE_PHASES.WINNER,
  } = {}) => {
    if (isClosed) return;

    if (!preserveSnapshot && notifyHostClosed) {
      currentState = sanitizeStageState({
        ...currentState,
        phase: STAGE_PHASES.CLOSED,
        updatedAt: Date.now(),
      });
      writeStoredStageState(cleanSessionId, currentState);
    }

    if (notifyHostClosed) {
      safePost({
        type: STAGE_MESSAGE_TYPES.HOST_CLOSED,
      });
    }

    isClosed = true;

    if (heartbeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(heartbeatTimer);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    }
    if (channel) {
      channel.removeEventListener('message', handleMessage);
      try {
        channel.close();
      } catch {
        // Ignore close errors
      }
    }
  };

  function handleBeforeUnload() {
    close({
      preserveSnapshot: currentState.phase === STAGE_PHASES.WINNER,
      notifyHostClosed: currentState.phase !== STAGE_PHASES.WINNER,
    });
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', handleBeforeUnload);
  }

  const emitSfx = (sfxPayload) => {
    if (isClosed || !sfxPayload || typeof sfxPayload !== 'object') return;
    safePost({
      type: STAGE_MESSAGE_TYPES.SFX,
      sfx: sfxPayload,
    });
  };

  return {
    sessionId: cleanSessionId,
    publishState,
    syncState: publishState,
    emitSfx,
    getState: () => currentState,
    isAudienceConnected: () => audienceClients.size > 0,
    getAudienceCount: () => audienceClients.size,
    close,
    destroy: close,
  };
}

/**
 * Opens the Audience-side read-only synchronization channel (Screen 2 — Public Projector).
 *
 * @param {string} sessionId
 * @param {object} [options]
 * @param {(state: object, meta: { source: string }) => void} [options.onStateSync]
 * @param {() => void} [options.onHostClosed]
 * @param {(connected: boolean) => void} [options.onConnectionChange]
 */
export function createAudienceChannel(
  sessionId,
  { onStateSync, onHostClosed, onConnectionChange, onSfx } = {}
) {
  const cleanSessionId = normalizeSessionId(sessionId);
  const clientId = `aud_${generateRandomToken(8)}`;
  const storageKey = getStageStorageKey(cleanSessionId);
  const channelName = getStageChannelName(cleanSessionId);
  const channel = openBroadcastChannel(channelName);

  let isClosed = false;
  let hostConnected = false;
  let lastHostSeenAt = 0;
  let lastSyncedUpdatedAt = 0;

  const setHostConnected = (nextConnected) => {
    if (hostConnected === nextConnected) return;
    hostConnected = nextConnected;
    onConnectionChange?.(hostConnected);
  };

  const markHostAlive = () => {
    lastHostSeenAt = Date.now();
    setHostConnected(true);
  };

  const deliverState = (rawState, source) => {
    if (isClosed || !rawState || typeof rawState !== 'object') return;
    const sanitized = sanitizeStageState(rawState);
    if (sanitized.updatedAt < lastSyncedUpdatedAt && source === 'storage') {
      return;
    }
    lastSyncedUpdatedAt = sanitized.updatedAt;
    onStateSync?.(sanitized, { source });
    if (sanitized.phase === STAGE_PHASES.CLOSED) {
      setHostConnected(false);
      onHostClosed?.();
    }
  };

  const safePost = (payload) => {
    if (isClosed || !channel || !cleanSessionId) return;
    try {
      channel.postMessage({
        ...payload,
        sessionId: cleanSessionId,
        clientId,
        timestamp: Date.now(),
      });
    } catch {
      // Ignore post errors if channel is closing
    }
  };

  // 1. Immediate hydration from localStorage so F5 reload recovers match/podium state cleanly
  if (cleanSessionId) {
    const cached = readStoredStageState(cleanSessionId);
    if (cached) {
      deliverState(cached, 'storage-init');
    }
  }

  const handleMessage = (event) => {
    if (isClosed) return;
    const msg = event?.data;
    if (!msg || typeof msg !== 'object' || msg.sessionId !== cleanSessionId) return;

    if (msg.type === STAGE_MESSAGE_TYPES.ACK) {
      markHostAlive();
      if (msg.targetClientId === null) {
        safePost({
          type: STAGE_MESSAGE_TYPES.HELLO,
          role: 'audience',
        });
      }
      if (msg.state && typeof msg.state === 'object') {
        deliverState(msg.state, 'ack');
      }
      return;
    }

    if (msg.type === STAGE_MESSAGE_TYPES.STATE_SYNC) {
      markHostAlive();
      if (msg.state && typeof msg.state === 'object') {
        deliverState(msg.state, 'broadcast');
      }
      return;
    }

    if (msg.type === STAGE_MESSAGE_TYPES.HEARTBEAT && msg.role === 'host') {
      markHostAlive();
      return;
    }

    if (msg.type === STAGE_MESSAGE_TYPES.SFX && msg.sfx && typeof msg.sfx === 'object') {
      markHostAlive();
      onSfx?.(msg.sfx);
      return;
    }

    if (msg.type === STAGE_MESSAGE_TYPES.HOST_CLOSED) {
      setHostConnected(false);
      onHostClosed?.();
    }
  };

  const handleStorageEvent = (event) => {
    if (isClosed || !storageKey || event.key !== storageKey || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue);
      if (parsed && typeof parsed === 'object') {
        deliverState(parsed, 'storage');
      }
    } catch {
      // Ignore malformed JSON
    }
  };

  if (channel) {
    channel.addEventListener('message', handleMessage);
  }
  if (typeof window !== 'undefined' && storageKey) {
    window.addEventListener('storage', handleStorageEvent);
  }

  // 2. Initiate STAGE_HELLO handshake immediately
  const sendHello = () => {
    safePost({
      type: STAGE_MESSAGE_TYPES.HELLO,
      role: 'audience',
    });
  };
  sendHello();

  // 3. Emit audience heartbeat every 3s & detect host disconnect timeout
  const heartbeatTimer =
    typeof window !== 'undefined' && cleanSessionId
      ? window.setInterval(() => {
          if (isClosed) return;
          safePost({
            type: STAGE_MESSAGE_TYPES.HEARTBEAT,
            role: 'audience',
          });
          if (hostConnected && lastHostSeenAt > 0 && Date.now() - lastHostSeenAt > STAGE_CONNECTION_TIMEOUT_MS) {
            setHostConnected(false);
          }
        }, STAGE_HEARTBEAT_INTERVAL_MS)
      : null;

  const close = () => {
    if (isClosed) return;
    safePost({
      type: STAGE_MESSAGE_TYPES.AUDIENCE_BYE,
      role: 'audience',
    });
    isClosed = true;

    if (heartbeatTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(heartbeatTimer);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorageEvent);
      window.removeEventListener('beforeunload', close);
    }
    if (channel) {
      channel.removeEventListener('message', handleMessage);
      try {
        channel.close();
      } catch {
        // Ignore close errors
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', close);
  }

  return {
    sessionId: cleanSessionId,
    clientId,
    isHostConnected: () => hostConnected,
    getStoredState: () => readStoredStageState(cleanSessionId),
    requestSync: sendHello,
    close,
    destroy: close,
  };
}
