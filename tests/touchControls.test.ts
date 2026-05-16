import assert from "node:assert/strict";
import test from "node:test";
import { createEmptyControls } from "../src/game/inputController";
import {
  applyTouchControl,
  consumeQueuedTapControls,
  createEmptyQueuedTapControls,
  getAttackFromQueuedTapControls,
  isTapControlAction,
  queueTapControl,
  releaseTouchControls,
} from "../src/game/touchControls";

test("touch control mapping sets movement and attack inputs", () => {
  const controls = createEmptyControls();
  const moving = applyTouchControl(controls, "left", true);
  const attacking = applyTouchControl(moving, "heavy", true);

  assert.equal(attacking.left, true);
  assert.equal(attacking.heavy, true);
  assert.equal(attacking.right, false);
});

test("touch block maps to crouch and block together", () => {
  const controls = applyTouchControl(createEmptyControls(), "block", true);
  const released = applyTouchControl(controls, "block", false);

  assert.equal(controls.block, true);
  assert.equal(controls.crouch, true);
  assert.equal(released.block, false);
  assert.equal(released.crouch, false);
});

test("releaseTouchControls clears all active touch inputs", () => {
  const controls = applyTouchControl(
    applyTouchControl(createEmptyControls(), "right", true),
    "special",
    true,
  );

  assert.deepEqual(releaseTouchControls(controls), createEmptyControls());
});

test("quick tap actions are latched for one frame after pointer down and up", () => {
  let controls = createEmptyControls();
  let queuedControls = createEmptyQueuedTapControls();

  controls = applyTouchControl(controls, "heavy", true);
  if (isTapControlAction("heavy")) {
    queuedControls = queueTapControl(queuedControls, "heavy");
  }
  controls = applyTouchControl(controls, "heavy", false);

  const frameControls = consumeQueuedTapControls(controls, queuedControls);

  assert.equal(frameControls.heavy, true);
  assert.equal(getAttackFromQueuedTapControls(queuedControls), "heavy");
});

test("quick jump taps are latched without creating an attack", () => {
  let controls = createEmptyControls();
  let queuedControls = createEmptyQueuedTapControls();

  controls = applyTouchControl(controls, "jump", true);
  if (isTapControlAction("jump")) {
    queuedControls = queueTapControl(queuedControls, "jump");
  }
  controls = applyTouchControl(controls, "jump", false);

  const frameControls = consumeQueuedTapControls(controls, queuedControls);

  assert.equal(frameControls.jump, true);
  assert.equal(getAttackFromQueuedTapControls(queuedControls), undefined);
});
