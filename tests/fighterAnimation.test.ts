import assert from "node:assert/strict";
import test from "node:test";
import { startAttack } from "../src/game/combatSystem";
import {
  ANIMATION_DURATIONS_MS,
  getFighterAnimationSnapshot,
  getPseudoSpriteTransform,
} from "../src/game/fighterAnimation";
import { createFightState } from "../src/game/gameEngine";
import { getStageConfig } from "../src/game/stageProgression";
import type { FighterAsset, FighterRuntime, FightState } from "../src/game/types";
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

function state(now = 1_000): FightState {
  return {
    ...createFightState(asset("player"), asset("cpu"), getStageConfig(1), 0),
    status: "fighting",
    startedAt: 0,
    introEndsAt: 0,
    lastEventAt: now,
  };
}

function assertFiniteTransform(fighter: FighterRuntime, fightState: FightState) {
  const snapshot = getFighterAnimationSnapshot(fighter, fightState, Number.NaN);
  const transform = getPseudoSpriteTransform(snapshot, fighter, Number.NaN);

  for (const value of Object.values(transform)) {
    assert.equal(Number.isFinite(value), true);
  }
}

test("combat movement state maps to idle, walk, jump, crouch, and block animation", () => {
  const fightState = state();
  const fighter = fightState.player;

  assert.equal(getFighterAnimationSnapshot(fighter, fightState, 1_000).state, "idle");
  assert.equal(
    getFighterAnimationSnapshot({ ...fighter, vx: 80 }, fightState, 1_000).state,
    "walk",
  );
  assert.equal(
    getFighterAnimationSnapshot({ ...fighter, isGrounded: false }, fightState, 1_000).state,
    "jump",
  );
  assert.equal(
    getFighterAnimationSnapshot({ ...fighter, isCrouching: true }, fightState, 1_000).state,
    "crouch",
  );
  assert.equal(
    getFighterAnimationSnapshot({ ...fighter, isBlocking: true }, fightState, 1_000).state,
    "block",
  );
});

test("attack animation state follows active attack and expires after action duration", () => {
  const fightState = state();
  const attacking = startAttack(fightState.player, "heavy", 1_000);
  const activeSnapshot = getFighterAnimationSnapshot(attacking, fightState, 1_120);
  const expiredSnapshot = getFighterAnimationSnapshot(attacking, fightState, 2_000);

  assert.equal(activeSnapshot.state, "heavyAttack");
  assert.ok(activeSnapshot.durationMs > 0);
  assert.equal(expiredSnapshot.state, "idle");
});

test("combo attacks map to comboAttack animation state", () => {
  const fightState = state();
  const attacking = {
    ...startAttack(fightState.player, "special", 1_000),
    activeAttack: {
      ...startAttack(fightState.player, "special", 1_000).activeAttack!,
      comboId: "combo-1",
      comboName: "Clean Combo",
    },
  };

  assert.equal(getFighterAnimationSnapshot(attacking, fightState, 1_120).state, "comboAttack");
});

test("hit stun overrides idle and walk animation", () => {
  const fightState = state();
  const stunned = {
    ...fightState.player,
    vx: 120,
    stunUntil: 1_300,
  };

  assert.equal(getFighterAnimationSnapshot(stunned, fightState, 1_100).state, "hitStun");
});

test("defeat animation persists after KO round over", () => {
  const fightState = {
    ...state(1_000),
    status: "roundOver" as const,
    winner: "cpu" as const,
  };
  const defeated = {
    ...fightState.player,
    health: 0,
  };
  const snapshot = getFighterAnimationSnapshot(defeated, fightState, 5_000);

  assert.equal(snapshot.state, "defeat");
  assert.equal(snapshot.persistent, true);
});

test("pseudo-sprite transform values stay finite and bounded", () => {
  const fightState = state();
  const fighter = fightState.player;

  for (const animationState of Object.keys(ANIMATION_DURATIONS_MS)) {
    const transform = getPseudoSpriteTransform(
      {
        state: animationState as keyof typeof ANIMATION_DURATIONS_MS,
        startedAt: 0,
        durationMs: ANIMATION_DURATIONS_MS[animationState as keyof typeof ANIMATION_DURATIONS_MS],
        progress: 0.5,
        persistent: false,
      },
      fighter,
      Number.NaN,
    );

    for (const value of Object.values(transform)) {
      assert.equal(Number.isFinite(value), true);
    }
    assert.ok(transform.scaleX >= 0.35);
    assert.ok(transform.scaleY >= 0.35);
    assert.ok(transform.alpha >= 0 && transform.alpha <= 1);
    assert.ok(transform.flashAlpha >= 0 && transform.flashAlpha <= 1);
  }

  assertFiniteTransform(fighter, fightState);
});
