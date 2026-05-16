import {
  DEFAULT_AUDIO_PREFERENCES,
  sanitizeAudioPreferences,
} from "./audioPreferences";
import { MUSIC_DEFINITIONS } from "./musicManager";
import type {
  AudioEffectEvent,
  AudioPlaybackResult,
  AudioPreferences,
  MusicTrackId,
  SoundSupportStatus,
  ToneDefinition,
} from "./audioTypes";

type AudioContextFactory = () => AudioContext;

const EFFECT_TONES: Record<AudioEffectEvent, ToneDefinition> = {
  lightHit: { frequency: 220, durationMs: 58, type: "triangle", cooldownMs: 36 },
  heavyHit: { frequency: 150, durationMs: 86, type: "triangle", cooldownMs: 64 },
  specialHit: { frequency: 320, durationMs: 110, type: "sawtooth", cooldownMs: 90 },
  combo: { frequency: 440, durationMs: 132, type: "triangle", cooldownMs: 160 },
  block: { frequency: 105, durationMs: 48, type: "square", cooldownMs: 48 },
  jump: { frequency: 310, durationMs: 70, type: "sine", cooldownMs: 140 },
  ko: { frequency: 82, durationMs: 240, type: "sawtooth", cooldownMs: 500 },
  victory: { frequency: 620, durationMs: 170, type: "triangle", cooldownMs: 700 },
  defeat: { frequency: 92, durationMs: 190, type: "square", cooldownMs: 700 },
  menuSelect: { frequency: 520, durationMs: 42, type: "sine", cooldownMs: 80 },
  bossIntro: { frequency: 72, durationMs: 300, type: "sawtooth", cooldownMs: 1_200 },
};

export interface AudioManager {
  unlock: () => AudioPlaybackResult;
  playEffect: (event: AudioEffectEvent) => AudioPlaybackResult;
  setMusicTrack: (track: MusicTrackId) => AudioPlaybackResult;
  stopMusic: () => void;
  dispose: () => void;
  getContextCreateCount: () => number;
}

export interface AudioManagerOptions {
  getPreferences?: () => AudioPreferences;
  getSupportStatus?: () => SoundSupportStatus;
  createAudioContext?: AudioContextFactory;
  now?: () => number;
  onWarning?: (message: string) => void;
}

function defaultSupportStatus(): SoundSupportStatus {
  if (typeof window === "undefined") {
    return { supported: false, message: "Sound is unavailable during server rendering." };
  }

  if (typeof AudioContext === "undefined") {
    return {
      supported: false,
      message: "Sound is unavailable in this browser. Visual feedback still works.",
    };
  }

  return { supported: true };
}

function defaultCreateAudioContext(): AudioContext {
  return new AudioContext();
}

function getSafePreferences(getPreferences?: () => AudioPreferences): AudioPreferences {
  return sanitizeAudioPreferences(getPreferences?.() ?? DEFAULT_AUDIO_PREFERENCES);
}

export function createAudioManager({
  getPreferences,
  getSupportStatus = defaultSupportStatus,
  createAudioContext = defaultCreateAudioContext,
  now = () => Date.now(),
  onWarning,
}: AudioManagerOptions = {}): AudioManager {
  let audioContext: AudioContext | undefined;
  let contextCreateCount = 0;
  let currentMusicTrack: MusicTrackId | undefined;
  let musicNodes: {
    oscillators: OscillatorNode[];
    gain: GainNode;
  } | undefined;
  const lastPlayedAt = new Map<AudioEffectEvent, number>();

  function ensureContext(): AudioContext | undefined {
    const support = getSupportStatus();

    if (!support.supported) {
      if (support.message) {
        onWarning?.(support.message);
      }
      return undefined;
    }

    if (audioContext) {
      return audioContext;
    }

    try {
      audioContext = createAudioContext();
      contextCreateCount += 1;
      return audioContext;
    } catch {
      onWarning?.("Audio is blocked by this browser. Visual feedback still works.");
      return undefined;
    }
  }

  function resumeIfNeeded(context: AudioContext) {
    if (context.state === "suspended") {
      context.resume().catch(() => {
        onWarning?.("Audio playback is waiting for a browser-approved interaction.");
      });
    }
  }

  function playTone(
    context: AudioContext,
    frequency: number,
    durationMs: number,
    type: OscillatorType,
    volume: number,
  ) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const currentTime = context.currentTime;

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, currentTime);
    gain.gain.setValueAtTime(0.0001, currentTime);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, currentTime + durationMs / 1000);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(currentTime);
    oscillator.stop(currentTime + durationMs / 1000);
  }

  function stopMusic() {
    if (!musicNodes) {
      return;
    }

    for (const oscillator of musicNodes.oscillators) {
      try {
        oscillator.stop();
      } catch {
        // Oscillator may already be stopped; generated audio is optional.
      }
    }
    musicNodes.gain.disconnect();
    musicNodes = undefined;
    currentMusicTrack = undefined;
  }

  return {
    unlock() {
      const context = ensureContext();

      if (!context) {
        return { played: false, reason: "unsupported" };
      }

      try {
        resumeIfNeeded(context);
        return { played: true };
      } catch {
        onWarning?.("Audio activation was blocked. Visual feedback still works.");
        return { played: false, reason: "blocked" };
      }
    },
    playEffect(event) {
      const preferences = getSafePreferences(getPreferences);

      if (preferences.muted) {
        return { played: false, reason: "muted" };
      }

      if (preferences.soundVolume <= 0) {
        return { played: false, reason: "volume" };
      }

      const tone = EFFECT_TONES[event];
      const currentTimeMs = now();
      const lastPlayed = lastPlayedAt.get(event) ?? -Infinity;

      if (currentTimeMs - lastPlayed < tone.cooldownMs) {
        return { played: false, reason: "cooldown" };
      }

      const context = ensureContext();

      if (!context) {
        return { played: false, reason: "unsupported" };
      }

      try {
        resumeIfNeeded(context);
        playTone(context, tone.frequency, tone.durationMs, tone.type, preferences.soundVolume * 0.08);
        lastPlayedAt.set(event, currentTimeMs);
        return { played: true };
      } catch {
        onWarning?.("Audio playback was blocked. Visual feedback still works.");
        return { played: false, reason: "blocked" };
      }
    },
    setMusicTrack(track) {
      const preferences = getSafePreferences(getPreferences);

      if (preferences.muted) {
        stopMusic();
        return { played: false, reason: "muted" };
      }

      if (preferences.musicVolume <= 0) {
        stopMusic();
        return { played: false, reason: "volume" };
      }

      if (currentMusicTrack === track && musicNodes) {
        return { played: true };
      }

      const context = ensureContext();

      if (!context) {
        return { played: false, reason: "unsupported" };
      }

      try {
        stopMusic();
        resumeIfNeeded(context);
        const definition = MUSIC_DEFINITIONS[track];
        const gain = context.createGain();
        const oscillators = definition.frequencies.map((frequency, index) => {
          const oscillator = context.createOscillator();
          oscillator.type = definition.type;
          oscillator.frequency.setValueAtTime(frequency, context.currentTime);
          oscillator.detune.setValueAtTime(index * 7, context.currentTime);
          oscillator.connect(gain);
          oscillator.start(context.currentTime);
          return oscillator;
        });

        gain.gain.setValueAtTime(Math.max(0.0001, preferences.musicVolume * 0.025), context.currentTime);
        gain.connect(context.destination);
        musicNodes = { oscillators, gain };
        currentMusicTrack = track;
        return { played: true };
      } catch {
        onWarning?.("Music playback was blocked. Sound effects and visuals still work.");
        return { played: false, reason: "blocked" };
      }
    },
    stopMusic,
    dispose() {
      stopMusic();
      audioContext?.close().catch(() => {});
      audioContext = undefined;
    },
    getContextCreateCount() {
      return contextCreateCount;
    },
  };
}
