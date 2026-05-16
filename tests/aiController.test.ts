import assert from "node:assert/strict";
import test from "node:test";
import {
  chooseCpuAiState,
  createAiMemory,
  updateCpuControls,
} from "../src/game/aiController";
import { startAttack } from "../src/game/combatSystem";
import { createRuntimeFighter } from "../src/game/fighterFactory";
import { getStageConfig } from "../src/game/stageProgression";
import type { FighterAsset, FighterStyleId } from "../src/game/types";
import { generateFighterProfile } from "../src/fighters/fighter-generator";

function asset(id: string, styleId: FighterStyleId): FighterAsset {
  return {
    ...generateFighterProfile({
      displayName: id,
      index: 0,
      source: "demo",
      rng: () => 0,
    }),
    id,
    styleId,
    fightingStyle: styleId,
    accent: "#ffffff",
  };
}

function runtime(styleId: FighterStyleId, side: "player" | "cpu") {
  return createRuntimeFighter(asset(`${side}-${styleId}`, styleId), side, getStageConfig(1));
}

test("chooseCpuAiState approaches when outside style pressure range", () => {
  const cpu = { ...runtime("boxer", "cpu"), x: 760 };
  const player = { ...runtime("balanced", "player"), x: 220 };

  assert.equal(
    chooseCpuAiState(cpu, player, getStageConfig(1), createAiMemory(100), () => 1),
    "approach",
  );
});

test("chooseCpuAiState retreats when a ranged style is too close", () => {
  const cpu = { ...runtime("kickboxer", "cpu"), x: 260 };
  const player = { ...runtime("balanced", "player"), x: 220 };

  assert.equal(
    chooseCpuAiState(cpu, player, getStageConfig(1), createAiMemory(100), () => 0),
    "retreat",
  );
});

test("chooseCpuAiState blocks nearby active attacks", () => {
  const cpu = { ...runtime("balanced", "cpu"), x: 330 };
  const player = startAttack(
    { ...runtime("boxer", "player"), x: 240 },
    "heavy",
    100,
  );

  assert.equal(
    chooseCpuAiState(cpu, player, getStageConfig(10), createAiMemory(200), () => 0),
    "block",
  );
});

test("chooseCpuAiState punishes recovering attacks", () => {
  const cpu = { ...runtime("balanced", "cpu"), x: 330 };
  const player = startAttack(
    { ...runtime("boxer", "player"), x: 240 },
    "heavy",
    100,
  );
  const recoveringPlayer = {
    ...player,
    activeAttack: player.activeAttack
      ? { ...player.activeAttack, hitResolved: true }
      : undefined,
  };

  assert.equal(
    chooseCpuAiState(cpu, recoveringPlayer, getStageConfig(10), createAiMemory(200), () => 0),
    "punish",
  );
});

test("updateCpuControls can produce imperfect combo attempts on high stages", () => {
  const cpu = { ...runtime("ninja", "cpu"), x: 340 };
  const player = { ...runtime("balanced", "player"), x: 220 };
  const rolls = [0, 0, 0];

  const update = updateCpuControls(
    cpu,
    player,
    getStageConfig(14),
    createAiMemory(100),
    200,
    () => rolls.shift() ?? 0,
  );

  assert.equal(update.memory.state, "comboAttempt");
  assert.equal(update.attack, "light");
  assert.equal(update.controls.light, true);
  assert.ok(update.memory.plannedCombo.length > 0);
});

test("chooseCpuAiState enters recovery while attack cooldown is active", () => {
  const cpu = { ...runtime("boxer", "cpu"), cooldownUntil: 500 };
  const player = { ...runtime("balanced", "player"), x: cpu.x - 80 };

  assert.equal(
    chooseCpuAiState(cpu, player, getStageConfig(5), createAiMemory(200), () => 0),
    "recovery",
  );
});
