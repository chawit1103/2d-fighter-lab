import assert from "node:assert/strict";
import test from "node:test";
import { FINAL_STAGE } from "../src/game/types";
import {
  clampStage,
  getNextStage,
  getStageAfterRound,
  getStageConfig,
} from "../src/game/stageProgression";

test("stage difficulty scales from early stage to late stage", () => {
  const first = getStageConfig(1);
  const late = getStageConfig(12);

  assert.equal(first.isBoss, false);
  assert.equal(late.isBoss, false);
  assert.ok(late.reactionMs < first.reactionMs);
  assert.ok(late.blockChance > first.blockChance);
  assert.ok(late.aggression > first.aggression);
  assert.ok(late.comboChance > first.comboChance);
  assert.ok(late.specialChance > first.specialChance);
  assert.ok(late.movementPressure > first.movementPressure);
  assert.ok(late.defenseMultiplier <= first.defenseMultiplier);
});

test("final stage is configured as an enhanced boss battle", () => {
  const boss = getStageConfig(FINAL_STAGE);

  assert.equal(boss.isBoss, true);
  assert.ok(boss.healthMultiplier > 1.5);
  assert.ok(boss.damageMultiplier >= 1.2);
  assert.ok(boss.defenseMultiplier < 0.9);
  assert.ok(boss.comboChance >= 0.7);
  assert.match(boss.bossIntro ?? "", /Final stage/);
});

test("stage progression advances wins and clamps to the final stage", () => {
  assert.equal(getNextStage(1), 2);
  assert.equal(getNextStage(FINAL_STAGE), FINAL_STAGE);
  assert.equal(clampStage(-10), 1);
  assert.equal(clampStage(99), FINAL_STAGE);
});

test("game over stage reset returns campaign to stage one", () => {
  assert.equal(getStageAfterRound(7, "cpu"), 1);
  assert.equal(getStageAfterRound(7, "draw"), 1);
  assert.equal(getStageAfterRound(7, "player"), 8);
});

test("difficulty values remain inside safe bounds", () => {
  for (let stage = 1; stage <= FINAL_STAGE; stage += 1) {
    const config = getStageConfig(stage);

    assert.ok(config.reactionMs >= 90);
    assert.ok(config.blockChance >= 0 && config.blockChance <= 0.75);
    assert.ok(config.comboChance >= 0 && config.comboChance <= 0.78);
    assert.ok(config.specialChance >= 0 && config.specialChance <= 0.45);
    assert.ok(config.aggression >= 0 && config.aggression <= 0.9);
    assert.ok(config.movementPressure >= 0 && config.movementPressure <= 0.85);
    assert.ok(config.defenseMultiplier >= 0.8 && config.defenseMultiplier <= 1);
  }
});
