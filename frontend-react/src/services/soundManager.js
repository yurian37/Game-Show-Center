/**
 * Dedicated Sound Manager for Online Mode (Game Show Center).
 * Acts as the centralized, dedicated sound controller ensuring strict mutual exclusion:
 * - NO two sounds can ever play simultaneously within a window.
 * - Dual-screen aware: respects `audioTarget` ('audience' | 'host' | 'both') and window `stageRole`
 *   ('host' | 'audience') so SFX and music never echo/duplicate across Host and Audience tabs.
 */

// Auto-discovery of per-dynamic audio assets (strictly co-located in src/assets/<dynamic>/)
// Non-eager glob keeps audio URLs and small inlined assets out of the initial JS bundle.
const dynamicAudioLoaders = import.meta.glob('../assets/*/*.{mp3,wav,ogg}', {
  import: 'default'
});

const SUPPORTED_AUDIO_EXTS = ['mp3', 'wav', 'ogg'];
const VALID_AUDIO_TARGETS = new Set(['audience', 'host', 'both']);
const VALID_STAGE_ROLES = new Set(['host', 'audience']);
const DEDUP_WINDOW_MS = 80;

function detectDefaultStageRole() {
  if (typeof window === 'undefined') return 'host';
  try {
    return new URLSearchParams(window.location.search).get('stage') === 'public'
      ? 'audience'
      : 'host';
  } catch {
    return 'host';
  }
}

class SoundManager {
  constructor() {
    this.activeAudio = null;
    this.activeTrackConfig = null;
    this.muted = false;
    this.resolvedAudioUrls = new Map();
    this.playRequestId = 0;

    // Dual-screen routing state
    this.stageRole = detectDefaultStageRole(); // 'host' | 'audience'
    this.audioTarget = 'audience'; // 'audience' | 'host' | 'both'
    this.audienceConnected = false;
    this.sfxForwarder = null;

    // Rapid duplicate trigger guard
    this._lastSfxKey = '';
    this._lastSfxAt = 0;
  }

  /**
   * Updates dual-screen audio routing context and immediately reconciles any active playback.
   */
  configureStageAudio({ role, audioTarget, audienceConnected, sfxForwarder } = {}) {
    if (VALID_STAGE_ROLES.has(role)) {
      this.stageRole = role;
    }
    if (VALID_AUDIO_TARGETS.has(audioTarget)) {
      this.audioTarget = audioTarget;
    }
    if (typeof audienceConnected === 'boolean') {
      this.audienceConnected = audienceConnected;
    }
    if (sfxForwarder !== undefined) {
      this.sfxForwarder = typeof sfxForwarder === 'function' ? sfxForwarder : null;
    }

    this._reconcileActiveAudioOutput();
  }

  setStageRole(role) {
    this.configureStageAudio({ role });
  }

  getStageRole() {
    return this.stageRole;
  }

  setAudioTarget(audioTarget) {
    this.configureStageAudio({ audioTarget });
  }

  getAudioTarget() {
    return this.audioTarget;
  }

  setAudienceConnected(audienceConnected) {
    this.configureStageAudio({ audienceConnected: Boolean(audienceConnected) });
  }

  /**
   * Determines whether the current browser window should output sound right now.
   * - If globally muted: false.
   * - On Audience window: true when audioTarget is 'audience' or 'both'.
   * - On Host window:
   *     * If Audience window is NOT connected: always true (1-screen mode fallback).
   *     * If Audience window IS connected: true only when audioTarget is 'host' or 'both'.
   */
  shouldOutputAudio() {
    if (this.muted) return false;
    if (this.stageRole === 'audience') {
      return this.audioTarget === 'audience' || this.audioTarget === 'both';
    }
    if (!this.audienceConnected) {
      return true;
    }
    return this.audioTarget === 'host' || this.audioTarget === 'both';
  }

  _shouldForwardToAudience() {
    return (
      !this.muted &&
      this.stageRole === 'host' &&
      this.audienceConnected &&
      typeof this.sfxForwarder === 'function' &&
      (this.audioTarget === 'audience' || this.audioTarget === 'both')
    );
  }

  _reconcileActiveAudioOutput() {
    if (!this.activeAudio) return;
    const allowOutput = this.shouldOutputAudio();

    // For tracked music segments (e.g. Rapid Rhythm), mute/unmute non-destructively so timers keep running
    if (this.activeTrackConfig) {
      this.activeAudio.muted = !allowOutput;
      this.activeAudio.volume = allowOutput
        ? Math.max(0, Math.min(1, this.activeTrackConfig.volume ?? 0.8))
        : 0;
      return;
    }

    // For one-shot SFX, silence immediately if this window is no longer an active audio target
    if (!allowOutput) {
      this.stopAll({ internal: true });
    }
  }

  _findDynamicSfxKey(dynamicFolder, soundName) {
    if (!dynamicFolder || !soundName) return null;
    const folder = String(dynamicFolder).trim().toLowerCase();
    const name = String(soundName).trim().replace(/\.(mp3|wav|ogg)$/i, '').toLowerCase();

    for (const ext of SUPPORTED_AUDIO_EXTS) {
      const exactKey = `../assets/${folder}/${name}.${ext}`;
      if (exactKey in dynamicAudioLoaders) {
        return exactKey;
      }
    }
    return null;
  }

  /**
   * Resolves a co-located sound asset URL lazily from src/assets/<dynamicFolder>/<soundName>.<ext>
   * Returns null if the file has not been added yet (fail-safe plug-and-play).
   */
  async resolveDynamicSfx(dynamicFolder, soundName) {
    const exactKey = this._findDynamicSfxKey(dynamicFolder, soundName);
    if (!exactKey) return null;
    if (this.resolvedAudioUrls.has(exactKey)) {
      return this.resolvedAudioUrls.get(exactKey);
    }
    const url = await dynamicAudioLoaders[exactKey]();
    this.resolvedAudioUrls.set(exactKey, url);
    return url;
  }

  /**
   * Returns true if a specific dynamic sound asset is currently installed.
   */
  hasDynamicSfx(dynamicFolder, soundName) {
    return this._findDynamicSfxKey(dynamicFolder, soundName) !== null;
  }

  /**
   * Plays a sound effect located inside src/assets/<dynamicFolder>/<soundName>.{mp3,wav,ogg}.
   * Respects `audioTarget` and forwards cue to Audience screen when appropriate.
   *
   * @param {string} dynamicFolder - Dedicated asset folder for the dynamic (e.g. 'arena', 'settings', 'triviaquiz')
   * @param {string} soundName - Base filename without extension (e.g. 'score_up', 'answer_reveal')
   * @param {number} volume - Volume between 0.0 and 1.0
   * @param {object} [options]
   * @param {boolean} [options.fromRemote] - True when invoked from incoming STAGE_SFX broadcast
   * @returns {boolean} True if an asset was found and triggered (locally or forwarded)
   */
  playDynamicSfx(dynamicFolder, soundName, volume = 0.85, options = {}) {
    if (this.muted) return false;
    const exactKey = this._findDynamicSfxKey(dynamicFolder, soundName);
    if (!exactKey) return false;

    const fromRemote = Boolean(options?.fromRemote);

    // Forward SFX cue to Screen 2 when Host triggers SFX and Audience is an active output target
    let forwarded = false;
    if (!fromRemote && this._shouldForwardToAudience()) {
      try {
        this.sfxForwarder({
          action: 'playDynamicSfx',
          dynamicFolder,
          soundName,
          volume,
        });
        forwarded = true;
      } catch {
        // Ignore channel forwarding errors
      }
    }

    if (!this.shouldOutputAudio()) {
      this.stopAll({ internal: true });
      return forwarded;
    }

    // Prevent echo if both remote forward and local mount trigger the same SFX simultaneously
    const now = Date.now();
    if (exactKey === this._lastSfxKey && now - this._lastSfxAt < DEDUP_WINDOW_MS) {
      return true;
    }
    this._lastSfxKey = exactKey;
    this._lastSfxAt = now;

    const cachedUrl = this.resolvedAudioUrls.get(exactKey);
    if (cachedUrl) {
      this.playSfx(cachedUrl, volume);
      return true;
    }

    this.stopAll({ internal: true });
    const requestId = this.playRequestId;
    dynamicAudioLoaders[exactKey]()
      .then((url) => {
        this.resolvedAudioUrls.set(exactKey, url);
        if (this.shouldOutputAudio() && this.playRequestId === requestId && url) {
          this.playSfx(url, volume);
        }
      })
      .catch((err) => {
        console.warn('[SoundManager] Failed to load dynamic SFX:', err);
      });
    return true;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this.stopAll();
    } else {
      this._reconcileActiveAudioOutput();
    }
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Immediately stops any currently playing sound or song and cleans up listeners.
   */
  stopAll(options = {}) {
    const isInternal = Boolean(options?.internal);
    const fromRemote = Boolean(options?.fromRemote);

    if (!isInternal && !fromRemote && this.stageRole === 'host' && this.audienceConnected && typeof this.sfxForwarder === 'function') {
      try {
        this.sfxForwarder({ action: 'stopAll' });
      } catch {
        // Ignore channel forwarding errors
      }
    }

    this.playRequestId += 1;
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.ontimeupdate = null;
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.onplay = null;
        this.activeAudio.onpause = null;
        this.activeAudio.currentTime = 0;
        this.activeAudio.src = '';
      } catch (err) {
        console.warn('[SoundManager] Error while stopping audio:', err);
      }
      this.activeAudio = null;
      this.activeTrackConfig = null;
    }
  }

  /**
   * Plays a single sound effect (e.g. roulette spin, win fanfare, coin flip).
   * Stops any other active sound or song immediately.
   *
   * @param {string} src - Audio source URL or imported asset
   * @param {number} volume - Volume between 0.0 and 1.0
   * @returns {HTMLAudioElement|null}
   */
  playSfx(src, volume = 1.0) {
    if (!src || !this.shouldOutputAudio()) return null;

    // 1. Stop any currently playing local audio immediately
    this.stopAll({ internal: true });

    try {
      const audio = new Audio(src);
      audio.volume = Math.max(0, Math.min(1, volume));
      this.activeAudio = audio;

      audio.onended = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
        }
      };

      audio.onerror = (err) => {
        console.warn('[SoundManager] SFX Play Error:', err);
        if (this.activeAudio === audio) {
          this.activeAudio = null;
        }
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('[SoundManager] Autoplay prevented or error:', err.message);
          if (this.activeAudio === audio) {
            this.activeAudio = null;
          }
        });
      }

      return audio;
    } catch (e) {
      console.error('[SoundManager] Could not instantiate audio:', e);
      return null;
    }
  }

  /**
   * Plays a musical track or segment with optional start/end boundaries and callbacks.
   * Stops any other active sound or song immediately, and respects `audioTarget` via live muting.
   *
   * @param {string} src - Audio source URL
   * @param {Object} options - Options { startTime, endTime, volume, onTimeUpdate, onEnded, onError, onPlay, onPause }
   * @returns {Promise<HTMLAudioElement>}
   */
  async playTrack(src, options = {}) {
    if (!src) return null;

    // 1. Stop previous audio immediately
    this.stopAll({ internal: true });

    const {
      startTime = 0,
      endTime = null,
      volume = 0.8,
      onTimeUpdate = null,
      onEnded = null,
      onError = null,
      onPlay = null,
      onPause = null
    } = options;

    try {
      const clampedVolume = Math.max(0, Math.min(1, volume));
      const allowOutput = this.shouldOutputAudio();

      const audio = new Audio();
      audio.preload = 'auto';
      audio.muted = !allowOutput;
      audio.volume = allowOutput ? clampedVolume : 0;
      this.activeAudio = audio;
      this.activeTrackConfig = { src, startTime, endTime, volume: clampedVolume };

      const applyStartTime = () => {
        if (this.activeAudio !== audio) return;
        if (startTime > 0) {
          try {
            audio.currentTime = startTime;
          } catch {
            // Ignore seek errors if stream is not yet seekable
          }
        }
      };

      audio.addEventListener('loadedmetadata', applyStartTime, { once: true });
      audio.src = src;
      applyStartTime();

      audio.ontimeupdate = () => {
        if (this.activeAudio !== audio) return;

        if (onTimeUpdate) {
          onTimeUpdate(audio.currentTime, audio.duration);
        }

        // Enforce end time constraint if specified
        if (endTime !== null && audio.currentTime >= endTime) {
          audio.pause();
          audio.currentTime = startTime;
          if (onEnded) onEnded();
        }
      };

      audio.onended = () => {
        if (this.activeAudio !== audio) return;
        audio.currentTime = startTime;
        if (onEnded) onEnded();
      };

      audio.onerror = (e) => {
        if (this.activeAudio !== audio) return;
        console.warn('[SoundManager] Track audio error:', e);
        if (onError) onError(e);
      };

      if (onPlay) audio.onplay = onPlay;
      if (onPause) audio.onpause = onPause;

      await audio.play();
      return audio;
    } catch (err) {
      console.warn('[SoundManager] Error playing track:', err.message);
      if (onError) onError(err);
      throw err;
    }
  }

  /**
   * Pauses the currently active audio.
   */
  pause() {
    if (this.activeAudio && !this.activeAudio.paused) {
      this.activeAudio.pause();
    }
  }

  /**
   * Resumes playback of the active audio.
   */
  async resume() {
    if (this.activeAudio && this.activeAudio.paused) {
      try {
        await this.activeAudio.play();
      } catch (err) {
        console.warn('[SoundManager] Resume playback error:', err.message);
      }
    }
  }

  /**
   * Checks if audio is currently playing.
   */
  isPlaying() {
    return !!(this.activeAudio && !this.activeAudio.paused && !this.activeAudio.ended);
  }

  /**
   * Adjusts volume of the active audio element while respecting `audioTarget`.
   */
  setVolume(volume) {
    const v = Math.max(0, Math.min(1, parseFloat(volume) || 0));
    if (this.activeTrackConfig) {
      this.activeTrackConfig.volume = v;
    }
    if (this.activeAudio) {
      this.activeAudio.volume = this.shouldOutputAudio() ? v : 0;
    }
  }

  /**
   * Seeks active audio to a specific time.
   */
  seek(timeInSeconds) {
    if (this.activeAudio) {
      this.activeAudio.currentTime = Math.max(0, parseFloat(timeInSeconds) || 0);
    }
  }

  /**
   * Returns currently active Audio instance.
   */
  getActiveAudio() {
    return this.activeAudio;
  }
}

// Singleton dedicated sound manager instance
export const soundManager = new SoundManager();
export default soundManager;
