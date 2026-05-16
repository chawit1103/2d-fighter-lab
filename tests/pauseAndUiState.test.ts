import assert from "node:assert/strict";
import test from "node:test";
import { createFightState } from "../src/game/gameEngine";
import { getFightStatusText, getRoundResultTitle } from "../src/game/fightUiState";
import {
  getNextPausedState,
  shouldAdvanceFightFrame,
  shouldTogglePauseFromKey,
} from "../src/game/pauseState";
import { getStageConfig } from "../src/game/stageProgression";
import type { FighterAsset } from "../src/game/types";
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
  };
}

test("pause helpers toggle state and stop fight advancement", () => {
  assert.equal(getNextPausedState(false), true);
  assert.equal(getNextPausedState(true), false);
  assert.equal(shouldAdvanceFightFrame(false), true);
  assert.equal(shouldAdvanceFightFrame(true), false);
});

test("pause key helper ignores repeated P keydown events", () => {
  assert.equal(shouldTogglePauseFromKey("p", false), true);
  assert.equal(shouldTogglePauseFromKey("P", false), true);
  assert.equal(shouldTogglePauseFromKey("p", true), false);
  assert.equal(shouldTogglePauseFromKey("j", false), false);
});

test("fight UI status helper reports paused, intro, and round messages", () => {
  const state = createFightState(asset("player"), asset("cpu"), getStageConfig(1), 0);

  assert.equal(getFightStatusText(state, true), "Paused");
  assert.equal(getFightStatusText(state, false), "Stage intro");
  assert.equal(
    getFightStatusText({ ...state, status: "fighting", roundMessage: "Fight" }, false),
    "Fight",
  );
});

test("round result title helper presents victory and defeat states", () => {
  assert.equal(getRoundResultTitle("player"), "Victory");
  assert.equal(getRoundResultTitle("cpu"), "Defeat");
  assert.equal(getRoundResultTitle("draw"), "Draw");
});
