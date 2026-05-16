import assert from "node:assert/strict";
import test from "node:test";
import {
  ARENA,
  MAX_FRAME_DELTA_MS,
  clampFrameDeltaMs,
  createFightState,
  updateFightState,
} from "../src/game/gameEngine";
import { startAttack } from "../src/game/combatSystem";
import { getComboDefinition } from "../src/game/comboSystem";
import { createEmptyControls } from "../src/game/inputController";
import { getStageConfig } from "../src/game/stageProgression";
import type { AttackKind, FighterAsset } from "../src/game/types";
import { generateFighterProfile } from "../src/fighters/fighter-generator";

function asset(id: string): FighterAsset {
  return {
    ...generateFighterProfile({
      displayName: id,
      index: 0,
      source: "demo",
      rng: () => 0,
    }),
    id,
    accent: "#ffffff",
  };
}

test("clampFrameDeltaMs prevents large or invalid frame deltas", () => {
  assert.equal(clampFrameDeltaMs(16), 16);
  assert.equal(clampFrameDeltaMs(10_000), MAX_FRAME_DELTA_MS);
  assert.equal(clampFrameDeltaMs(-10), 0);
  assert.equal(clampFrameDeltaMs(Number.NaN), 0);
});

test("updateFightState uses capped delta for round timer", () => {
  const stage = getStageConfig(1);
  const initial = createFightState(asset("player"), asset("cpu"), stage, 0);
  const updated = updateFightState(
    initial,
    { controls: createEmptyControls() },
    ARENA.introMs + 100,
    10_000,
    () => 1,
  );

  assert.equal(updated.status, "fighting");
  assert.equal(updated.timeRemainingMs, ARENA.roundTimeMs - MAX_FRAME_DELTA_MS);
});

test("updateFightState ends the round when the CPU is knocked out", () => {
  const stage = getStageConfig(1);
  const now = ARENA.introMs + 100;
  const initial = createFightState(asset("player"), asset("cpu"), stage, 0);
  const fightingState = {
    ...initial,
    status: "fighting" as const,
    cpu: {
      ...initial.cpu,
      health: 0,
    },
  };

  const updated = updateFightState(
    fightingState,
    { controls: createEmptyControls() },
    now,
    16,
    () => 1,
  );

  assert.equal(updated.status, "roundOver");
  assert.equal(updated.winner, "player");
  assert.equal(updated.roundMessage, "You win");
});

test("updateFightState resolves timer wins by remaining health", () => {
  const stage = getStageConfig(1);
  const now = ARENA.introMs + ARENA.roundTimeMs;
  const initial = createFightState(asset("player"), asset("cpu"), stage, 0);
  const fightingState = {
    ...initial,
    status: "fighting" as const,
    timeRemainingMs: 0,
    player: {
      ...initial.player,
      health: 80,
    },
    cpu: {
      ...initial.cpu,
      health: 20,
    },
  };

  const updated = updateFightState(
    fightingState,
    { controls: createEmptyControls() },
    now,
    16,
    () => 1,
  );

  assert.equal(updated.status, "roundOver");
  assert.equal(updated.winner, "player");
});

test("updateFightState prevents defeated fighters from trading after a KO", () => {
  const stage = getStageConfig(1);
  const attackStartedAt = 1_000;
  const impactNow = 1_180;
  const initial = createFightState(asset("player"), asset("cpu"), stage, 0);
  const player = startAttack(
    {
      ...initial.player,
      x: 300,
      facing: 1,
    },
    "heavy",
    attackStartedAt,
  );
  const cpu = startAttack(
    {
      ...initial.cpu,
      x: 360,
      facing: -1,
      health: 1,
    },
    "heavy",
    attackStartedAt,
  );
  const fightingState = {
    ...initial,
    status: "fighting" as const,
    player,
    cpu,
  };

  const updated = updateFightState(
    fightingState,
    { controls: createEmptyControls() },
    impactNow,
    16,
    () => 1,
  );

  assert.equal(updated.status, "roundOver");
  assert.equal(updated.winner, "player");
  assert.equal(updated.cpu.health, 0);
  assert.equal(updated.player.health, initial.player.health);
});

test("updateFightState starts normal attacks while combo cooldown is active", () => {
  const stage = getStageConfig(1);
  const now = ARENA.introMs + 100;
  const initial = createFightState(asset("player"), asset("cpu"), stage, 0);
  const fightingState = {
    ...initial,
    status: "fighting" as const,
    player: {
      ...initial.player,
      comboTracker: {
        ...initial.player.comboTracker,
        cooldownUntil: now + 10_000,
      },
    },
  };

  const updated = updateFightState(
    fightingState,
    { controls: createEmptyControls(), attack: "special" },
    now,
    16,
    () => 1,
  );

  assert.equal(updated.player.activeAttack?.kind, "special");
  assert.equal(updated.player.activeAttack?.comboId, undefined);
});

test("updateFightState applies combo cooldown only when combo attack starts", () => {
  const stage = getStageConfig(1);
  const combo = getComboDefinition("boxer");
  const now = 500;
  const initial = createFightState(asset("player"), asset("cpu"), stage, 0);
  const busyPlayer = startAttack(initial.player, "light", 400);
  const fightingState = {
    ...initial,
    status: "fighting" as const,
    player: {
      ...busyPlayer,
      comboTracker: {
        sequence: ["light", "light"] as AttackKind[],
        startedAt: 100,
        lastInputAt: 250,
        cooldownUntil: 0,
      },
    },
  };

  const updated = updateFightState(
    fightingState,
    { controls: createEmptyControls(), attack: combo.finalAttack },
    now,
    16,
    () => 1,
  );

  assert.equal(updated.player.activeAttack?.comboId, undefined);
  assert.equal(updated.player.comboTracker.cooldownUntil, 0);
  assert.deepEqual(updated.player.comboTracker.sequence, []);
  assert.equal(updated.player.comboTracker.startedAt, 0);
});

test("updateFightState commits combo cooldown when combo attack starts", () => {
  const stage = getStageConfig(1);
  const combo = getComboDefinition("boxer");
  const now = 500;
  const initial = createFightState(asset("player"), asset("cpu"), stage, 0);
  const fightingState = {
    ...initial,
    status: "fighting" as const,
    player: {
      ...initial.player,
      comboTracker: {
        sequence: ["light", "light"] as AttackKind[],
        startedAt: 100,
        lastInputAt: 250,
        cooldownUntil: 0,
      },
    },
  };

  const updated = updateFightState(
    fightingState,
    { controls: createEmptyControls(), attack: combo.finalAttack },
    now,
    16,
    () => 1,
  );

  assert.equal(updated.player.activeAttack?.comboId, combo.id);
  assert.equal(updated.player.comboTracker.cooldownUntil, now + combo.cooldownMs);
  assert.deepEqual(updated.player.comboTracker.sequence, []);
  assert.equal(updated.player.comboTracker.startedAt, 0);
});
