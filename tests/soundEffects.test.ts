import assert from "node:assert/strict";
import test from "node:test";
import {
  createBrowserSoundEffects,
  createSilentSoundEffects,
  getSoundSupportStatus,
  getSoundEventForEffect,
} from "../src/game/soundEffects";
import type { VisualEffect } from "../src/game/types";

function effect(overrides: Partial<VisualEffect>): VisualEffect {
  return {
    id: "effect-1",
    kind: "hit",
    x: 0,
    y: 0,
    accent: "#ffffff",
    createdAt: 0,
    durationMs: 100,
    ...overrides,
  };
}

test("sound event mapping follows block, attack, and combo feedback", () => {
  assert.equal(getSoundEventForEffect(effect({ kind: "block" })), "block");
  assert.equal(getSoundEventForEffect(effect({ attackKind: "light" })), "lightHit");
  assert.equal(getSoundEventForEffect(effect({ attackKind: "heavy" })), "heavyHit");
  assert.equal(getSoundEventForEffect(effect({ attackKind: "special" })), "specialHit");
  assert.equal(
    getSoundEventForEffect(effect({ attackKind: "light", comboName: "Rapid Cross" })),
    "combo",
  );
  assert.equal(getSoundEventForEffect(effect({ kind: "ko" })), undefined);
});

test("silent sound hook records safely without browser audio", () => {
  const events: string[] = [];
  const sound = createSilentSoundEffects((event) => events.push(event));

  sound.play("combo");
  sound.dispose();

  assert.deepEqual(events, ["combo"]);
});

test("browser sound hook falls back safely when AudioContext is unavailable", () => {
  const sound = createBrowserSoundEffects(() => true);

  assert.doesNotThrow(() => sound.play("lightHit"));
  assert.doesNotThrow(() => sound.dispose());
});

test("sound support status reports safe fallback when browser audio is unavailable", () => {
  const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {},
  });

  try {
    const status = getSoundSupportStatus();

    assert.equal(status.supported, false);
    assert.match(status.message ?? "", /unavailable/);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});
