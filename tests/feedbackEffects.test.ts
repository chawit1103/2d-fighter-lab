import assert from "node:assert/strict";
import test from "node:test";
import {
  getImpactShakeMagnitude,
  getScreenShakeOffset,
  isFeedbackEffectActive,
  pruneFeedbackEffects,
} from "../src/game/feedbackEffects";
import type { VisualEffect } from "../src/game/types";

function effect(overrides: Partial<VisualEffect> = {}): VisualEffect {
  return {
    id: "effect-1",
    kind: "hit",
    x: 100,
    y: 100,
    accent: "#ffffff",
    createdAt: 1_000,
    durationMs: 400,
    shakeMagnitude: 6,
    ...overrides,
  };
}

test("feedback effects expire after their duration", () => {
  const activeEffect = effect();

  assert.equal(isFeedbackEffectActive(activeEffect, 1_200), true);
  assert.equal(isFeedbackEffectActive(activeEffect, 1_401), false);
  assert.deepEqual(pruneFeedbackEffects([activeEffect], 1_401), []);
});

test("screen shake uses active impact effects only", () => {
  const activeShake = getScreenShakeOffset([effect()], 1_120);
  const expiredShake = getScreenShakeOffset([effect()], 1_600);

  assert.notEqual(activeShake.x, 0);
  assert.notEqual(activeShake.y, 0);
  assert.deepEqual(expiredShake, { x: 0, y: 0 });
});

test("impact shake is stronger for heavy, special, and combo hits", () => {
  const light = getImpactShakeMagnitude("light", false, false);
  const heavy = getImpactShakeMagnitude("heavy", false, false);
  const special = getImpactShakeMagnitude("special", false, false);
  const combo = getImpactShakeMagnitude("light", false, true);
  const blocked = getImpactShakeMagnitude("special", true, true);

  assert.ok(heavy > light);
  assert.ok(special > heavy);
  assert.ok(combo > special);
  assert.ok(blocked < combo);
});
