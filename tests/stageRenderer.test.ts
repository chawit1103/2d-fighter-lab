import assert from "node:assert/strict";
import test from "node:test";
import {
  getStageRenderLayers,
  getStageRenderMode,
} from "../src/game/stageRenderer";
import { FINAL_STAGE } from "../src/game/types";
import { getStageConfig } from "../src/game/stageProgression";

test("stage renderer selects boss mode for final stage only", () => {
  assert.equal(getStageRenderMode(getStageConfig(1)), "standard");
  assert.equal(getStageRenderMode(getStageConfig(FINAL_STAGE)), "boss");
});

test("stage render layers remain finite for normal and boss stages", () => {
  for (const stage of [getStageConfig(3), getStageConfig(FINAL_STAGE)]) {
    const layers = getStageRenderLayers(stage, Number.NaN);

    assert.ok(layers.length > 0);

    for (const layer of layers) {
      assert.equal(Number.isFinite(layer.x), true);
      assert.equal(Number.isFinite(layer.y), true);
      assert.equal(Number.isFinite(layer.width), true);
      assert.equal(Number.isFinite(layer.height), true);
      assert.equal(Number.isFinite(layer.alpha), true);
      assert.ok(layer.width > 0);
      assert.ok(layer.height > 0);
      assert.ok(layer.alpha >= 0 && layer.alpha <= 1);
    }
  }
});
