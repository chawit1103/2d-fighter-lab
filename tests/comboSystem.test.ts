import assert from "node:assert/strict";
import test from "node:test";
import {
  activateComboCooldown,
  chooseCpuComboDefinition,
  createComboTracker,
  getComboDefinition,
  getComboDefinitions,
  registerComboInput,
} from "../src/game/comboSystem";
import type { AttackKind } from "../src/game/types";

function playSequence(
  styleId: Parameters<typeof registerComboInput>[0],
  sequence: AttackKind[],
  startAt = 100,
  stepMs = 160,
) {
  let tracker = createComboTracker();
  let result: ReturnType<typeof registerComboInput> = { tracker };

  sequence.forEach((input, index) => {
    result = registerComboInput(styleId, tracker, input, startAt + index * stepMs);
    tracker = result.tracker;
  });

  return result;
}

test("registerComboInput completes a style combo inside the input window", () => {
  const combo = getComboDefinition("boxer");
  const result = playSequence("boxer", combo.sequence);

  assert.equal(result.completedCombo?.id, combo.id);
  assert.deepEqual(result.tracker.sequence, []);
  assert.equal(result.tracker.startedAt, 0);
  assert.equal(result.tracker.cooldownUntil, 0);
});

test("registerComboInput expires stale combo sequences by total timing window", () => {
  const combo = getComboDefinition("boxer");
  let tracker = createComboTracker();

  let result = registerComboInput("boxer", tracker, combo.sequence[0], 100);
  tracker = result.tracker;
  result = registerComboInput("boxer", tracker, combo.sequence[1], 450);
  tracker = result.tracker;
  result = registerComboInput("boxer", tracker, combo.sequence[2], 100 + combo.windowMs + 1);

  assert.equal(result.completedCombo, undefined);
  assert.deepEqual(result.tracker.sequence, []);
  assert.equal(result.tracker.startedAt, 0);
});

test("registerComboInput rejects wrong sequences without triggering a combo", () => {
  const result = playSequence("ninja", ["light", "heavy", "heavy"]);

  assert.equal(result.completedCombo, undefined);
  assert.deepEqual(result.tracker.sequence, []);
});

test("registerComboInput blocks repeated combos during combo cooldown", () => {
  const combo = getComboDefinition("balanced");
  let result = playSequence("balanced", combo.sequence, 100, 120);
  let tracker = activateComboCooldown(result.tracker, combo, 340);

  combo.sequence.forEach((input, index) => {
    result = registerComboInput("balanced", tracker, input, 450 + index * 80);
    tracker = result.tracker;
  });

  assert.equal(result.completedCombo, undefined);
  assert.equal(result.blockedCombo?.id, combo.id);
  assert.deepEqual(result.tracker.sequence, []);
  assert.equal(result.tracker.startedAt, 0);
});

test("activateComboCooldown starts cooldown after combo activation", () => {
  const combo = getComboDefinition("grappler");
  const result = playSequence("grappler", combo.sequence, 100, 120);
  const tracker = activateComboCooldown(result.tracker, combo, 240);

  assert.equal(tracker.cooldownUntil, 240 + combo.cooldownMs);
  assert.deepEqual(tracker.sequence, []);
  assert.equal(tracker.startedAt, 0);
});

test("getComboDefinitions returns style-specific combo lists", () => {
  assert.deepEqual(
    getComboDefinitions("kickboxer").map((combo) => combo.name),
    ["Rising Kick", "Roundhouse Chain"],
  );
  assert.deepEqual(getComboDefinition("grappler").sequence, ["heavy", "special"]);
});

test("chooseCpuComboDefinition caps CPU combo probability below guaranteed success", () => {
  assert.equal(chooseCpuComboDefinition("boxer", 1, () => 0.9), undefined);

  const rolls = [0.1, 0.7];
  const combo = chooseCpuComboDefinition("boxer", 1, () => rolls.shift() ?? 0);

  assert.equal(combo?.id, "boxer-body-break");
});
