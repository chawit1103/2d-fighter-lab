import assert from "node:assert/strict";
import test from "node:test";
import { createRuntimeFighter } from "../src/game/fighterFactory";
import { getStageConfig } from "../src/game/stageProgression";
import type { FighterAsset } from "../src/game/types";
import { FINAL_STAGE } from "../src/game/types";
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

test("final boss runtime receives enhanced health, defense, damage, and boss style", () => {
  const opponent = asset("opponent");
  const normal = createRuntimeFighter(opponent, "cpu", getStageConfig(1));
  const boss = createRuntimeFighter(opponent, "cpu", getStageConfig(FINAL_STAGE));

  assert.equal(boss.styleId, "boss");
  assert.ok(boss.maxHealth > normal.maxHealth);
  assert.ok(boss.damageMultiplier > normal.damageMultiplier);
  assert.ok(boss.defenseMultiplier < normal.defenseMultiplier);
  assert.match(boss.name, /Prime/);
});
