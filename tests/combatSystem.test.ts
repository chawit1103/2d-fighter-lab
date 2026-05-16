import assert from "node:assert/strict";
import test from "node:test";
import { createRuntimeFighter } from "../src/game/fighterFactory";
import {
  canStartAttack,
  cleanupAttack,
  resolveAttackImpact,
  startAttack,
} from "../src/game/combatSystem";
import { getComboDefinition } from "../src/game/comboSystem";
import { getStageConfig } from "../src/game/stageProgression";
import type { FighterAsset } from "../src/game/types";
import { generateFighterProfile } from "../src/fighters/fighter-generator";

function asset(id: string, styleId: FighterAsset["styleId"]): FighterAsset {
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

test("resolveAttackImpact applies full damage when the defender is not blocking", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const attacker = startAttack(
    createRuntimeFighter(asset("attacker", "boxer"), "player", stage),
    "heavy",
    now,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x + 70,
    facing: -1 as const,
  };

  const result = resolveAttackImpact(attacker, defender, now + 500);

  assert.equal(result.resolution?.hit, true);
  assert.equal(result.resolution?.blocked, false);
  assert.equal(result.resolution?.damage, 13);
  assert.equal(result.resolution?.defender.health, defender.maxHealth - 13);
});

test("resolveAttackImpact reduces damage when the defender blocks while facing attacker", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const attacker = startAttack(
    createRuntimeFighter(asset("attacker", "boxer"), "player", stage),
    "heavy",
    now,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x + 70,
    facing: -1 as const,
    isBlocking: true,
  };

  const result = resolveAttackImpact(attacker, defender, now + 500);

  assert.equal(result.resolution?.hit, true);
  assert.equal(result.resolution?.blocked, true);
  assert.equal(result.resolution?.damage, 3);
  assert.equal(result.resolution?.defender.health, defender.maxHealth - 3);
});

test("resolveAttackImpact applies combo damage through the combat system", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const combo = getComboDefinition("boxer");
  const attacker = startAttack(
    createRuntimeFighter(asset("attacker", "boxer"), "player", stage),
    combo.finalAttack,
    now,
    combo,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x + 70,
    facing: -1 as const,
  };

  const result = resolveAttackImpact(attacker, defender, now + 500);

  assert.equal(result.resolution?.hit, true);
  assert.equal(result.resolution?.damage, 19);
  assert.equal(result.resolution?.eventText, "3 Hit Combo: Rapid Cross");
  assert.equal(result.resolution?.defender.health, defender.maxHealth - 19);
});

test("resolveAttackImpact reduces combo damage when blocked", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const combo = getComboDefinition("boxer");
  const attacker = startAttack(
    createRuntimeFighter(asset("attacker", "boxer"), "player", stage),
    combo.finalAttack,
    now,
    combo,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x + 70,
    facing: -1 as const,
    isBlocking: true,
  };

  const result = resolveAttackImpact(attacker, defender, now + 500);

  assert.equal(result.resolution?.hit, true);
  assert.equal(result.resolution?.blocked, true);
  assert.equal(result.resolution?.damage, 5);
  assert.equal(result.resolution?.defender.health, defender.maxHealth - 5);
});

test("resolveAttackImpact does not damage defenders outside attack range", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const attacker = startAttack(
    createRuntimeFighter(asset("attacker", "boxer"), "player", stage),
    "light",
    now,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x + 400,
  };

  const result = resolveAttackImpact(attacker, defender, now + 500);

  assert.equal(result.resolution?.hit, false);
  assert.equal(result.resolution?.damage, 0);
  assert.equal(result.resolution?.defender.health, defender.health);
});

test("resolveAttackImpact does not damage defenders behind the attacker", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const attacker = startAttack(
    createRuntimeFighter(asset("attacker", "boxer"), "player", stage),
    "heavy",
    now,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x - 50,
    facing: 1 as const,
  };

  const result = resolveAttackImpact(attacker, defender, now + 500);

  assert.equal(result.resolution?.hit, false);
  assert.equal(result.resolution?.damage, 0);
  assert.equal(result.resolution?.defender.health, defender.health);
});

test("resolveAttackImpact does not resolve damage from defeated attackers", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const attacker = startAttack(
    {
      ...createRuntimeFighter(asset("attacker", "boxer"), "player", stage),
      health: 0,
    },
    "heavy",
    now,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x + 70,
    facing: -1 as const,
  };

  const result = resolveAttackImpact(attacker, defender, now + 500);

  assert.equal(result.resolution, undefined);
  assert.equal(defender.health, defender.maxHealth);
});

test("resolveAttackImpact keeps health at zero and marks defeated", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const attacker = startAttack(
    createRuntimeFighter(asset("attacker", "grappler"), "player", stage),
    "special",
    now,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x + 60,
    health: 2,
    facing: -1 as const,
  };

  const result = resolveAttackImpact(attacker, defender, now + 600);

  assert.equal(result.resolution?.hit, true);
  assert.equal(result.resolution?.defeated, true);
  assert.equal(result.resolution?.defender.health, 0);
});

test("resolveAttackImpact prevents repeated damage from the same active attack", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const attacker = startAttack(
    createRuntimeFighter(asset("attacker", "boxer"), "player", stage),
    "heavy",
    now,
  );
  const defender = {
    ...createRuntimeFighter(asset("defender", "ninja"), "cpu", stage),
    x: attacker.x + 70,
    facing: -1 as const,
  };

  const first = resolveAttackImpact(attacker, defender, now + 500);
  const second = resolveAttackImpact(
    first.attacker,
    first.resolution?.defender ?? defender,
    now + 520,
  );

  assert.equal(first.resolution?.hit, true);
  assert.equal(second.resolution, undefined);
  assert.equal(first.resolution?.defender.health, defender.maxHealth - 13);
});

test("attack cooldown prevents attack spam until recovery and cooldown finish", () => {
  const stage = getStageConfig(1);
  const now = 1_000;
  const fighter = createRuntimeFighter(asset("attacker", "boxer"), "player", stage);
  const attacking = startAttack(fighter, "heavy", now);
  const afterRecovery = cleanupAttack(attacking, attacking.activeAttack?.endsAt ?? now);

  assert.equal(canStartAttack(attacking, now + 10), false);
  assert.equal(canStartAttack(afterRecovery, attacking.cooldownUntil - 1), false);
  assert.equal(canStartAttack(afterRecovery, attacking.cooldownUntil), true);
});
