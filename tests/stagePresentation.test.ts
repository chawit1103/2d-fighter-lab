import assert from "node:assert/strict";
import test from "node:test";
import { FINAL_STAGE } from "../src/game/types";
import { getStagePresentation } from "../src/game/stagePresentation";

test("getStagePresentation cycles normal stages through named arenas", () => {
  const first = getStagePresentation(1);
  const fifth = getStagePresentation(5);

  assert.equal(first.id, fifth.id);
  assert.equal(first.name, "Neon Rooftop");
  assert.match(first.accent, /^#/);
});

test("getStagePresentation uses a distinct final boss arena", () => {
  const boss = getStagePresentation(FINAL_STAGE);

  assert.equal(boss.id, "final-circuit");
  assert.equal(boss.name, "Final Circuit");
  assert.notEqual(boss.id, getStagePresentation(1).id);
});
