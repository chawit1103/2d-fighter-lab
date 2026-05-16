import assert from "node:assert/strict";
import test from "node:test";
import {
  AUDIO_PREFERENCES_KEY,
  DEFAULT_AUDIO_PREFERENCES,
  clampAudioVolume,
  loadAudioPreferences,
  saveAudioPreferences,
  sanitizeAudioPreferences,
  updateAudioPreferences,
} from "../src/game/audioPreferences";

test("audio preferences sanitize mute and volume state", () => {
  assert.deepEqual(sanitizeAudioPreferences(undefined), DEFAULT_AUDIO_PREFERENCES);
  assert.equal(clampAudioVolume(2), 1);
  assert.equal(clampAudioVolume(-1), 0);
  assert.equal(clampAudioVolume(Number.NaN), 0);
  assert.deepEqual(
    sanitizeAudioPreferences({ muted: false, soundVolume: 2, musicVolume: -1 }),
    { muted: false, soundVolume: 1, musicVolume: 0 },
  );
});

test("audio preferences update mute and volumes safely", () => {
  const updated = updateAudioPreferences(DEFAULT_AUDIO_PREFERENCES, {
    muted: false,
    soundVolume: 0.8,
    musicVolume: 0.4,
  });

  assert.deepEqual(updated, {
    muted: false,
    soundVolume: 0.8,
    musicVolume: 0.4,
  });
});

test("audio preference persistence round-trips through localStorage", () => {
  const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;
  let storedValue = "";

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem(key: string) {
          return key === AUDIO_PREFERENCES_KEY ? storedValue : null;
        },
        setItem(key: string, value: string) {
          if (key === AUDIO_PREFERENCES_KEY) {
            storedValue = value;
          }
        },
      },
    },
  });

  try {
    const preferences = { muted: false, soundVolume: 0.7, musicVolume: 0.3 };

    assert.equal(saveAudioPreferences(preferences), true);
    assert.deepEqual(loadAudioPreferences(), preferences);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});
