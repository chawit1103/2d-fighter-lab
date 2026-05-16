import { updateCpuControls } from "./aiController";
import {
  canStartAttack,
  cleanupAttack,
  resolveAttackImpact,
  startAttack,
} from "./combatSystem";
import {
  activateComboCooldown,
  registerComboInput,
} from "./comboSystem";
import {
  getImpactShakeMagnitude,
  pruneFeedbackEffects,
} from "./feedbackEffects";
import { createRuntimeFighter } from "./fighterFactory";
import { createEmptyControls } from "./inputController";
import type { CombatResolution } from "./combatSystem";
import type {
  AttackKind,
  ControlState,
  FightState,
  FighterAsset,
  FighterRuntime,
  RoundWinner,
  StageConfig,
  VisualEffect,
} from "./types";

export const ARENA = {
  width: 960,
  height: 540,
  groundY: 424,
  leftWall: 72,
  rightWall: 888,
  gravity: 1900,
  roundTimeMs: 99_000,
  introMs: 1850,
};

export const MAX_FRAME_DELTA_MS = 50;

export interface FrameInput {
  controls: ControlState;
  attack?: AttackKind;
}

export function clampFrameDeltaMs(deltaMs: number): number {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    return 0;
  }

  return Math.min(MAX_FRAME_DELTA_MS, deltaMs);
}

export function createFightState(
  playerAsset: FighterAsset,
  cpuAsset: FighterAsset,
  stage: StageConfig,
  now: number,
): FightState {
  return {
    player: createRuntimeFighter(playerAsset, "player", stage),
    cpu: createRuntimeFighter(cpuAsset, "cpu", stage),
    stage,
    status: "intro",
    startedAt: now,
    introEndsAt: now + ARENA.introMs,
    timeRemainingMs: ARENA.roundTimeMs,
    roundMessage: stage.isBoss ? "Final Boss" : `Stage ${stage.stage}`,
    lastEventText:
      stage.bossIntro ?? `Stage ${stage.stage}: ${stage.difficultyLabel} ${stage.difficultyScore}/10`,
    lastEventAt: now,
    effects: [],
    ai: {
      nextDecisionAt: now + 420,
      state: "idle",
      controls: createEmptyControls(),
      plannedCombo: [],
      comboIndex: 0,
    },
  };
}

function createImpactEffect(
  attacker: FighterRuntime,
  defender: FighterRuntime,
  resolution: CombatResolution,
  now: number,
): VisualEffect {
  const attack = attacker.activeAttack;
  const attackKind = attack?.kind ?? "light";

  return {
    id: `${attacker.assetId}-${defender.assetId}-${now}-${resolution.blocked ? "block" : "hit"}`,
    kind: resolution.blocked ? "block" : "hit",
    x: (attacker.x + defender.x) / 2,
    y: Math.min(attacker.y, defender.y) - defender.height * 0.58,
    accent: resolution.blocked ? "#f8fbff" : attacker.accent,
    createdAt: now,
    durationMs: resolution.blocked ? 340 : attack?.comboName ? 620 : 460,
    label: resolution.blocked ? "Block" : `-${resolution.damage}`,
    damage: resolution.damage,
    attackKind,
    comboName: attack?.comboName,
    shakeMagnitude: getImpactShakeMagnitude(
      attackKind,
      resolution.blocked,
      Boolean(attack?.comboId),
    ),
  };
}

function createKoEffect(defender: FighterRuntime, now: number): VisualEffect {
  return {
    id: `${defender.assetId}-ko-${now}`,
    kind: "ko",
    x: defender.x,
    y: defender.y - defender.height * 0.72,
    accent: defender.accent,
    createdAt: now,
    durationMs: 780,
    label: "KO",
  };
}

function applyMovement(
  fighter: FighterRuntime,
  controls: ControlState,
  now: number,
  deltaSeconds: number,
): FighterRuntime {
  const stunned = now < fighter.stunUntil;
  const lockedInAttack = Boolean(fighter.activeAttack);
  const isCrouching = controls.crouch || controls.block;
  let vx = fighter.vx;
  let vy = fighter.vy;

  if (!stunned && !lockedInAttack) {
    const direction = Number(controls.right) - Number(controls.left);
    vx = direction * fighter.moveSpeed;
  } else {
    vx *= 0.82;
  }

  if (!stunned && !lockedInAttack && controls.jump && fighter.isGrounded && !isCrouching) {
    vy = -fighter.jumpVelocity;
  }

  vy += ARENA.gravity * deltaSeconds;

  let x = fighter.x + vx * deltaSeconds;
  let y = fighter.y + vy * deltaSeconds;
  let isGrounded = false;

  if (y >= ARENA.groundY) {
    y = ARENA.groundY;
    vy = 0;
    isGrounded = true;
  }

  x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, x));

  return {
    ...fighter,
    x,
    y,
    vx,
    vy,
    isGrounded,
    isCrouching,
    isBlocking: isCrouching,
  };
}

function applyAttackInput(
  fighter: FighterRuntime,
  attack: AttackKind | undefined,
  now: number,
): FighterRuntime {
  if (!attack) {
    return fighter;
  }

  const comboResult = registerComboInput(
    fighter.styleId,
    fighter.comboTracker,
    attack,
    now,
  );
  const fighterWithComboTracker = {
    ...fighter,
    comboTracker: comboResult.tracker,
  };

  if (comboResult.completedCombo && canStartAttack(fighterWithComboTracker, now)) {
    const comboReadyFighter = {
      ...fighterWithComboTracker,
      comboTracker: activateComboCooldown(
        fighterWithComboTracker.comboTracker,
        comboResult.completedCombo,
        now,
      ),
    };

    return startAttack(
      comboReadyFighter,
      comboResult.completedCombo.finalAttack,
      now,
      comboResult.completedCombo,
    );
  }

  if (!canStartAttack(fighterWithComboTracker, now)) {
    return fighterWithComboTracker;
  }

  return startAttack(fighterWithComboTracker, attack, now);
}

function separateFighters(
  player: FighterRuntime,
  cpu: FighterRuntime,
): { player: FighterRuntime; cpu: FighterRuntime } {
  const minimumDistance = (player.width + cpu.width) * 0.45;
  const distance = cpu.x - player.x;

  if (Math.abs(distance) >= minimumDistance) {
    return { player, cpu };
  }

  const overlap = minimumDistance - Math.abs(distance);
  const direction = distance >= 0 ? 1 : -1;
  const nextPlayerX = Math.max(
    ARENA.leftWall,
    Math.min(ARENA.rightWall, player.x - direction * overlap * 0.5),
  );
  const nextCpuX = Math.max(
    ARENA.leftWall,
    Math.min(ARENA.rightWall, cpu.x + direction * overlap * 0.5),
  );

  return {
    player: { ...player, x: nextPlayerX },
    cpu: { ...cpu, x: nextCpuX },
  };
}

function resolveWinner(state: FightState): RoundWinner | undefined {
  if (state.player.health <= 0 && state.cpu.health <= 0) {
    return "draw";
  }

  if (state.cpu.health <= 0) {
    return "player";
  }

  if (state.player.health <= 0) {
    return "cpu";
  }

  if (state.timeRemainingMs <= 0) {
    if (state.player.health === state.cpu.health) {
      return "draw";
    }

    return state.player.health > state.cpu.health ? "player" : "cpu";
  }

  return undefined;
}

function getWinnerMessage(winner: RoundWinner): string {
  if (winner === "player") {
    return "You win";
  }

  if (winner === "cpu") {
    return "CPU wins";
  }

  return "Draw";
}

export function updateFightState(
  state: FightState,
  playerInput: FrameInput,
  now: number,
  deltaMs: number,
  rng: () => number = Math.random,
): FightState {
  if (state.status === "roundOver") {
    return state;
  }

  if (state.status === "intro" && now < state.introEndsAt) {
    return state;
  }

  const frameDeltaMs = clampFrameDeltaMs(deltaMs);
  const deltaSeconds = frameDeltaMs / 1000;
  const activeState: FightState =
    state.status === "intro"
      ? {
          ...state,
          status: "fighting",
          roundMessage: "Fight",
        }
      : state;

  let player = cleanupAttack(activeState.player, now);
  let cpu = cleanupAttack(activeState.cpu, now);

  const aiUpdate = updateCpuControls(
    cpu,
    player,
    activeState.stage,
    activeState.ai,
    now,
    rng,
  );
  player = applyAttackInput(player, playerInput.attack, now);
  cpu = applyAttackInput(cpu, aiUpdate.attack, now);

  player = applyMovement(player, playerInput.controls, now, deltaSeconds);
  cpu = applyMovement(cpu, aiUpdate.controls, now, deltaSeconds);

  player.facing = player.x <= cpu.x ? 1 : -1;
  cpu.facing = cpu.x < player.x ? 1 : -1;

  const separated = separateFighters(player, cpu);
  player = separated.player;
  cpu = separated.cpu;

  let lastEventText = activeState.lastEventText;
  let lastEventAt = activeState.lastEventAt;
  const effects = pruneFeedbackEffects(activeState.effects, now);

  const playerImpact = resolveAttackImpact(player, cpu, now);
  player = playerImpact.attacker;

  if (playerImpact.resolution) {
    cpu = playerImpact.resolution.defender;
    lastEventText = playerImpact.resolution.eventText;
    lastEventAt = now;

    if (playerImpact.resolution.hit) {
      effects.push(
        createImpactEffect(
          player,
          cpu,
          playerImpact.resolution,
          now,
        ),
      );
    }
  }

  const cpuImpact = resolveAttackImpact(cpu, player, now);
  cpu = cpuImpact.attacker;

  if (cpuImpact.resolution) {
    player = cpuImpact.resolution.defender;
    lastEventText = cpuImpact.resolution.eventText;
    lastEventAt = now;

    if (cpuImpact.resolution.hit) {
      effects.push(
        createImpactEffect(
          cpu,
          player,
          cpuImpact.resolution,
          now,
        ),
      );
    }
  }

  const nextState: FightState = {
    ...activeState,
    player,
    cpu,
    ai: aiUpdate.memory,
    timeRemainingMs: Math.max(0, activeState.timeRemainingMs - frameDeltaMs),
    lastEventText,
    lastEventAt,
    effects,
  };

  const winner = resolveWinner(nextState);

  if (!winner) {
    return nextState;
  }

  return {
    ...nextState,
    status: "roundOver",
    winner,
    roundMessage: getWinnerMessage(winner),
    effects:
      winner === "player"
        ? [...nextState.effects, createKoEffect(nextState.cpu, now)]
        : winner === "cpu"
          ? [...nextState.effects, createKoEffect(nextState.player, now)]
          : nextState.effects,
  };
}
