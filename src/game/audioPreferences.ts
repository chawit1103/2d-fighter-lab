import type { AudioPreferences } from "./audioTypes";

export const AUDIO_PREFERENCES_KEY = "2dfighter.audio.v1";

export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
  muted: true,
  soundVolume: 0.55,
  musicVolume: 0.22,
};

export function clampAudioVolume(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(1, value));
}

export function sanitizeAudioPreferences(value: unknown): AudioPreferences {
  if (!value || typeof value !== "object") {
    return DEFAULT_AUDIO_PREFERENCES;
  }

  const maybePreferences = value as Partial<AudioPreferences>;

  return {
    muted:
      typeof maybePreferences.muted === "boolean"
        ? maybePreferences.muted
        : DEFAULT_AUDIO_PREFERENCES.muted,
    soundVolume:
      typeof maybePreferences.soundVolume === "number"
        ? clampAudioVolume(maybePreferences.soundVolume)
        : DEFAULT_AUDIO_PREFERENCES.soundVolume,
    musicVolume:
      typeof maybePreferences.musicVolume === "number"
        ? clampAudioVolume(maybePreferences.musicVolume)
        : DEFAULT_AUDIO_PREFERENCES.musicVolume,
  };
}

export function loadAudioPreferences(): AudioPreferences {
  if (typeof window === "undefined") {
    return DEFAULT_AUDIO_PREFERENCES;
  }

  try {
    const raw = window.localStorage.getItem(AUDIO_PREFERENCES_KEY);
    return raw ? sanitizeAudioPreferences(JSON.parse(raw)) : DEFAULT_AUDIO_PREFERENCES;
  } catch {
    return DEFAULT_AUDIO_PREFERENCES;
  }
}

export function saveAudioPreferences(preferences: AudioPreferences): boolean {
  if (typeof window === "undefined") {
    return true;
  }

  try {
    window.localStorage.setItem(
      AUDIO_PREFERENCES_KEY,
      JSON.stringify(sanitizeAudioPreferences(preferences)),
    );
    return true;
  } catch {
    return false;
  }
}

export function updateAudioPreferences(
  current: AudioPreferences,
  patch: Partial<AudioPreferences>,
): AudioPreferences {
  return sanitizeAudioPreferences({
    ...current,
    ...patch,
  });
}
