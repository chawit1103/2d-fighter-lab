import assert from "node:assert/strict";
import test from "node:test";
import { createAudioManager } from "../src/game/audioManager";
import type { AudioPreferences } from "../src/game/audioTypes";

function createFakeAudioContext({
  state = "running",
  onResume,
}: {
  state?: AudioContextState;
  onResume?: () => void;
} = {}) {
  const context = {
    currentTime: 0,
    state,
    destination: {},
    createOscillator() {
      return {
        type: "sine",
        frequency: { setValueAtTime() {} },
        detune: { setValueAtTime() {} },
        connect() {},
        start() {},
        stop() {},
      };
    },
    createGain() {
      return {
        gain: {
          setValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
        disconnect() {},
      };
    },
    resume() {
      onResume?.();
      return Promise.resolve();
    },
    close() {
      return Promise.resolve();
    },
  };

  return context as unknown as AudioContext;
}

function unmutedPreferences(overrides: Partial<AudioPreferences> = {}): AudioPreferences {
  return {
    muted: false,
    soundVolume: 0.7,
    musicVolume: 0.3,
    ...overrides,
  };
}

test("audio manager respects mute state", () => {
  const manager = createAudioManager({
    getPreferences: () => unmutedPreferences({ muted: true }),
    getSupportStatus: () => ({ supported: true }),
    createAudioContext: createFakeAudioContext,
  });

  assert.deepEqual(manager.playEffect("lightHit"), { played: false, reason: "muted" });
  assert.equal(manager.getContextCreateCount(), 0);
});

test("audio manager unlocks AudioContext even while preferences are muted", () => {
  let created = 0;
  let resumeCalls = 0;
  const manager = createAudioManager({
    getPreferences: () => unmutedPreferences({ muted: true }),
    getSupportStatus: () => ({ supported: true }),
    createAudioContext() {
      created += 1;
      return createFakeAudioContext({
        state: "suspended",
        onResume: () => {
          resumeCalls += 1;
        },
      });
    },
  });

  assert.deepEqual(manager.playEffect("menuSelect"), { played: false, reason: "muted" });
  assert.equal(created, 0);

  assert.deepEqual(manager.unlock(), { played: true });
  assert.equal(created, 1);
  assert.equal(resumeCalls, 1);
  assert.equal(manager.getContextCreateCount(), 1);

  assert.deepEqual(manager.unlock(), { played: true });
  assert.equal(created, 1);
});

test("audio manager debounces repeated effect spam", () => {
  let now = 1_000;
  const manager = createAudioManager({
    getPreferences: () => unmutedPreferences(),
    getSupportStatus: () => ({ supported: true }),
    createAudioContext: createFakeAudioContext,
    now: () => now,
  });

  assert.equal(manager.playEffect("lightHit").played, true);
  now += 10;
  assert.deepEqual(manager.playEffect("lightHit"), { played: false, reason: "cooldown" });
  now += 100;
  assert.equal(manager.playEffect("lightHit").played, true);
});

test("audio manager falls back safely when audio is unsupported", () => {
  const warnings: string[] = [];
  const manager = createAudioManager({
    getPreferences: () => unmutedPreferences(),
    getSupportStatus: () => ({ supported: false, message: "No audio" }),
    createAudioContext: createFakeAudioContext,
    onWarning: (message) => warnings.push(message),
  });

  assert.deepEqual(manager.playEffect("heavyHit"), { played: false, reason: "unsupported" });
  assert.deepEqual(warnings, ["No audio"]);
});

test("audio manager handles autoplay or context creation blocking", () => {
  const warnings: string[] = [];
  const manager = createAudioManager({
    getPreferences: () => unmutedPreferences(),
    getSupportStatus: () => ({ supported: true }),
    createAudioContext() {
      throw new Error("blocked");
    },
    onWarning: (message) => warnings.push(message),
  });

  assert.deepEqual(manager.playEffect("specialHit"), { played: false, reason: "unsupported" });
  assert.match(warnings[0] ?? "", /blocked/i);
});

test("audio manager reuses one AudioContext for effects and music", () => {
  let created = 0;
  const manager = createAudioManager({
    getPreferences: () => unmutedPreferences(),
    getSupportStatus: () => ({ supported: true }),
    createAudioContext() {
      created += 1;
      return createFakeAudioContext();
    },
    now: () => 2_000,
  });

  assert.equal(manager.playEffect("block").played, true);
  assert.equal(manager.playEffect("heavyHit").played, true);
  assert.equal(manager.setMusicTrack("battle").played, true);
  assert.equal(manager.setMusicTrack("battle").played, true);
  assert.equal(created, 1);
  assert.equal(manager.getContextCreateCount(), 1);
  manager.dispose();
});
