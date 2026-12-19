/**
 * Dedicated Sound Manager for Online Mode (Game Show Center).
 * Acts as the centralized, dedicated sound controller ensuring strict mutual exclusion:
 * - NO two sounds can ever play simultaneously.
 * - Any new sound/track request immediately stops and clears any currently playing audio.
 * - Switching games or navigating screens immediately halts all ongoing audio/music.
 */

// Auto-discovery of per-dynamic audio assets (strictly co-located in src/assets/<dynamic>/)
// Non-eager glob keeps audio URLs and small inlined assets out of the initial JS bundle.
const dynamicAudioLoaders = import.meta.glob('../assets/*/*.{mp3,wav,ogg}', {
  import: 'default'
});

const SUPPORTED_AUDIO_EXTS = ['mp3', 'wav', 'ogg'];

class SoundManager {
  constructor() {
    this.activeAudio = null;
    this.activeTrackConfig = null;
    this.muted = false;
    this.resolvedAudioUrls = new Map();
    this.playRequestId = 0;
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
   * Fails silently if the audio file is not yet present so development/production never breaks.
   *
   * @param {string} dynamicFolder - Dedicated asset folder for the dynamic (e.g. 'arena', 'settings', 'triviaquiz')
   * @param {string} soundName - Base filename without extension (e.g. 'score_up', 'answer_reveal')
   * @param {number} volume - Volume between 0.0 and 1.0
   * @returns {boolean} True if an asset was found and triggered
   */
  playDynamicSfx(dynamicFolder, soundName, volume = 0.85) {
    if (this.muted) return false;
    const exactKey = this._findDynamicSfxKey(dynamicFolder, soundName);
    if (!exactKey) return false;

    const cachedUrl = this.resolvedAudioUrls.get(exactKey);
    if (cachedUrl) {
      this.playSfx(cachedUrl, volume);
      return true;
    }

    this.stopAll();
    const requestId = this.playRequestId;
    dynamicAudioLoaders[exactKey]()
      .then((url) => {
        this.resolvedAudioUrls.set(exactKey, url);
        if (!this.muted && this.playRequestId === requestId && url) {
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
  stopAll() {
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
    if (!src || this.muted) return null;

    // 1. Stop any currently playing audio immediately
    this.stopAll();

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
   * Stops any other active sound or song immediately.
   * 
   * @param {string} src - Audio source URL
   * @param {Object} options - Options { startTime, endTime, volume, onTimeUpdate, onEnded, onError, onPlay, onPause }
   * @returns {Promise<HTMLAudioElement>}
   */
  async playTrack(src, options = {}) {
    if (!src) return null;

    // 1. Stop previous audio immediately
    this.stopAll();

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
      const audio = new Audio();
      audio.preload = 'auto';
      audio.volume = Math.max(0, Math.min(1, volume));
      this.activeAudio = audio;
      this.activeTrackConfig = { src, startTime, endTime, volume };

      const applyStartTime = () => {
        if (this.activeAudio !== audio) return;
        if (startTime > 0) {
          try {
            audio.currentTime = startTime;
          } catch (_) {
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
   * Adjusts volume of the active audio element.
   */
  setVolume(volume) {
    const v = Math.max(0, Math.min(1, parseFloat(volume) || 0));
    if (this.activeAudio) {
      this.activeAudio.volume = v;
    }
    if (this.activeTrackConfig) {
      this.activeTrackConfig.volume = v;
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
