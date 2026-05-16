import assert from "node:assert/strict";
import test from "node:test";
import {
  getBattleMusicTrack,
  getMusicTrackForFight,
  getRestartMusicTrack,
} from "../src/game/musicManager";
import { FINAL_STAGE } from "../src/game/types";
import { getStageConfig } from "../src/game/stageProgression";

test("music selection uses boss music only for the final stage", () => {
  assert.equal(getBattleMusicTrack(getStageConfig(1)), "battle");
  assert.equal(getBattleMusicTrack(getStageConfig(FINAL_STAGE - 1)), "battle");
  assert.equal(getBattleMusicTrack(getStageConfig(FINAL_STAGE)), "boss");
});

test("victory music selection only applies after player round win", () => {
  const stage = getStageConfig(3);

  assert.equal(getMusicTrackForFight(stage, "fighting"), "battle");
  assert.equal(getMusicTrackForFight(stage, "roundOver", "player"), "victory");
  assert.equal(getMusicTrackForFight(stage, "roundOver", "cpu"), "battle");
});

test("restart music selection restores battle or boss music after round-over states", () => {
  assert.equal(getRestartMusicTrack(getStageConfig(2)), "battle");
  assert.equal(getRestartMusicTrack(getStageConfig(FINAL_STAGE)), "boss");
});
