import type {
  FighterAnimationSnapshot,
  FighterAnimationState,
  PseudoSpriteTransform,
} from "./animationTypes";
import type { FighterRuntime, FightState } from "./types";

export const ANIMATION_DURATIONS_MS: Record<FighterAnimationState, number> = {
  idle: 1_100,
  walk: 460,
  jump: 620,
  crouch: 240,
  block: 260,
  lightAttack: 260,
  heavyAttack: 420,
  specialAttack: 520,
  comboAttack: 640,
  hitStun: 260,
  knockdown: 520,
  victory: 900,
  defeat: 900,
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(0, Math.min(1, value));
}

function safeNumber(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

function createSnapshot(
  state: FighterAnimationState,
  startedAt: number,
  now: number,
  durationMs = ANIMATION_DURATIONS_MS[state],
  persistent = false,
): FighterAnimationSnapshot {
  const safeNow = safeNumber(now, 0);
  const safeDuration = Math.max(1, safeNumber(durationMs, ANIMATION_DURATIONS_MS[state]));
  const safeStartedAt = safeNumber(startedAt, safeNow);
  const elapsed = safeNow - safeStartedAt;

  return {
    state,
    startedAt: safeStartedAt,
    durationMs: safeDuration,
    progress: persistent ? clamp01(elapsed / safeDuration) : clamp01(elapsed / safeDuration),
    persistent,
  };
}

function getMovementState(fighter: FighterRuntime): FighterAnimationState {
  if (fighter.isBlocking) {
    return "block";
  }

  if (fighter.isCrouching) {
    return "crouch";
  }

  if (!fighter.isGrounded) {
    return "jump";
  }

  if (Math.abs(fighter.vx) > 8) {
    return "walk";
  }

  return "idle";
}

function getAttackState(fighter: FighterRuntime): FighterAnimationState | undefined {
  const attack = fighter.activeAttack;

  if (!attack) {
    return undefined;
  }

  if (attack.comboId) {
    return "comboAttack";
  }

  if (attack.kind === "light") {
    return "lightAttack";
  }

  if (attack.kind === "heavy") {
    return "heavyAttack";
  }

  return "specialAttack";
}

export function getFighterAnimationSnapshot(
  fighter: FighterRuntime,
  fightState: FightState,
  now: number,
): FighterAnimationSnapshot {
  if (fightState.status === "roundOver") {
    if (fightState.winner === fighter.side) {
      return createSnapshot(
        "victory",
        fightState.lastEventAt ?? now,
        now,
        ANIMATION_DURATIONS_MS.victory,
        true,
      );
    }

    if (fightState.winner && fightState.winner !== "draw") {
      return createSnapshot(
        "defeat",
        fightState.lastEventAt ?? now,
        now,
        ANIMATION_DURATIONS_MS.defeat,
        true,
      );
    }
  }

  if (fighter.health <= 0) {
    return createSnapshot(
      "knockdown",
      now - ANIMATION_DURATIONS_MS.knockdown,
      now,
      ANIMATION_DURATIONS_MS.knockdown,
      true,
    );
  }

  if (now < fighter.stunUntil) {
    return createSnapshot(
      "hitStun",
      fighter.stunUntil - ANIMATION_DURATIONS_MS.hitStun,
      now,
    );
  }

  const attackState = getAttackState(fighter);
  const attack = fighter.activeAttack;

  if (attackState && attack && now <= attack.endsAt) {
    return createSnapshot(
      attackState,
      attack.startedAt,
      now,
      Math.max(1, attack.endsAt - attack.startedAt),
    );
  }

  const movementState = getMovementState(fighter);
  return createSnapshot(
    movementState,
    now - (now % ANIMATION_DURATIONS_MS[movementState]),
    now,
  );
}

function pulse(progress: number): number {
  return Math.sin(progress * Math.PI * 2);
}

function lunge(progress: number): number {
  if (progress < 0.45) {
    return Math.sin((progress / 0.45) * Math.PI * 0.5);
  }

  return Math.max(0, 1 - (progress - 0.45) / 0.55);
}

export function getPseudoSpriteTransform(
  snapshot: FighterAnimationSnapshot,
  fighter: FighterRuntime,
  now: number,
): PseudoSpriteTransform {
  const progress = clamp01(snapshot.progress);
  const safeNow = safeNumber(now, 0);
  const loop = pulse((safeNow % Math.max(1, snapshot.durationMs)) / snapshot.durationMs);
  let offsetX = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rotation = 0;
  let alpha = 1;
  let flashAlpha = 0;

  if (snapshot.state === "idle") {
    offsetY = loop * 3;
    scaleY = 1 + loop * 0.015;
  }

  if (snapshot.state === "walk") {
    offsetX = loop * 5;
    offsetY = Math.abs(loop) * -3;
    rotation = loop * 0.035;
  }

  if (snapshot.state === "jump") {
    offsetY = Math.min(0, fighter.vy * 0.012);
    rotation = fighter.vx * 0.00018;
  }

  if (snapshot.state === "crouch") {
    scaleY = 0.74;
    scaleX = 1.08;
    offsetY = fighter.height * 0.18;
  }

  if (snapshot.state === "block") {
    scaleX = 0.94;
    scaleY = 0.96;
    offsetX = -fighter.facing * 8;
    rotation = -fighter.facing * 0.055;
    flashAlpha = 0.18;
  }

  if (
    snapshot.state === "lightAttack" ||
    snapshot.state === "heavyAttack" ||
    snapshot.state === "specialAttack" ||
    snapshot.state === "comboAttack"
  ) {
    const amount =
      snapshot.state === "lightAttack"
        ? 14
        : snapshot.state === "heavyAttack"
          ? 23
          : snapshot.state === "specialAttack"
            ? 28
            : 34;
    offsetX = fighter.facing * lunge(progress) * amount;
    scaleX = 1 + lunge(progress) * 0.08;
    rotation = fighter.facing * lunge(progress) * 0.045;
    flashAlpha = snapshot.state === "comboAttack" ? 0.28 : 0.12;
  }

  if (snapshot.state === "hitStun") {
    offsetX = -fighter.facing * (10 + (1 - progress) * 10);
    rotation = -fighter.facing * 0.11;
    flashAlpha = Math.max(0.12, 1 - progress) * 0.46;
  }

  if (snapshot.state === "knockdown" || snapshot.state === "defeat") {
    rotation = fighter.facing * -0.42 * progress;
    offsetY = fighter.height * 0.18 * progress;
    scaleY = 1 - 0.22 * progress;
    alpha = snapshot.state === "defeat" ? 0.88 : 1;
  }

  if (snapshot.state === "victory") {
    offsetY = -8 - Math.abs(loop) * 5;
    rotation = fighter.facing * 0.055 * loop;
    scaleY = 1.04;
  }

  return {
    offsetX: safeNumber(offsetX),
    offsetY: safeNumber(offsetY),
    scaleX: Math.max(0.35, safeNumber(scaleX, 1)),
    scaleY: Math.max(0.35, safeNumber(scaleY, 1)),
    rotation: safeNumber(rotation),
    alpha: clamp01(alpha),
    flashAlpha: clamp01(flashAlpha),
  };
}
