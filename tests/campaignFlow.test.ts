import assert from "node:assert/strict";
import test from "node:test";
import {
  getContinueFightStage,
  getNewRunTransition,
  getRestartFightStage,
  getRoundCompletionTransition,
} from "../src/game/campaignFlow";
import { FINAL_STAGE } from "../src/game/types";
import type { RoundResult } from "../src/game/types";

function roundResult(stage: number, winner: RoundResult["winner"]): RoundResult {
  return {
    winner,
    stage,
    playerHealth: winner === "cpu" ? 0 : 50,
    cpuHealth: winner === "player" ? 0 : 50,
  };
}

test("campaign UI flow starts stage two after a stage one win", () => {
  const result = roundResult(1, "player");
  const transition = getRoundCompletionTransition(1, result);

  assert.equal(transition.phase, "result");
  assert.equal(transition.stage, 2);
  assert.equal(getContinueFightStage(transition.stage, result), 2);
});

test("campaign UI flow starts final boss after a stage fourteen win", () => {
  const result = roundResult(FINAL_STAGE - 1, "player");
  const transition = getRoundCompletionTransition(FINAL_STAGE - 1, result);

  assert.equal(transition.phase, "result");
  assert.equal(transition.stage, FINAL_STAGE);
  assert.equal(getContinueFightStage(transition.stage, result), FINAL_STAGE);
});

test("campaign UI flow shows final victory after beating the final boss", () => {
  const result = roundResult(FINAL_STAGE, "player");
  const transition = getRoundCompletionTransition(FINAL_STAGE, result);

  assert.equal(transition.phase, "complete");
  assert.equal(transition.stage, FINAL_STAGE);
  assert.equal(getContinueFightStage(transition.stage, result), undefined);
});

test("campaign UI flow resets stage after a loss without enabling continue", () => {
  const result = roundResult(8, "cpu");
  const transition = getRoundCompletionTransition(8, result);

  assert.equal(transition.phase, "result");
  assert.equal(transition.stage, 1);
  assert.equal(getContinueFightStage(transition.stage, result), undefined);
  assert.equal(getRestartFightStage(transition.stage), 1);
});

test("new run transition returns to roster at stage one", () => {
  const transition = getNewRunTransition();

  assert.equal(transition.phase, "roster");
  assert.equal(transition.stage, 1);
});
