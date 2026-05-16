import {
  chooseCpuComboDefinition,
  getComboDefinitions,
} from "./comboSystem";
import { canStartAttack } from "./combatSystem";
import { createEmptyControls } from "./inputController";
import type {
  AiMemory,
  AttackKind,
  ControlState,
  CpuAiState,
  FighterRuntime,
  FighterStyleId,
  StageConfig,
} from "./types";

interface StyleAiConfig {
  idealRange: number;
  retreatRange: number;
  attackRange: number;
  pressureBias: number;
  comboBias: number;
  specialBias: number;
}

const STYLE_AI_CONFIG: Record<FighterStyleId, StyleAiConfig> = {
  boxer: {
    idealRange: 92,
    retreatRange: 44,
    attackRange: 128,
    pressureBias: 0.16,
    comboBias: 0.05,
    specialBias: -0.04,
  },
  kickboxer: {
    idealRange: 150,
    retreatRange: 82,
    attackRange: 178,
    pressureBias: 0,
    comboBias: 0.02,
    specialBias: 0.06,
  },
  grappler: {
    idealRange: 72,
    retreatRange: 28,
    attackRange: 104,
    pressureBias: 0.2,
    comboBias: -0.08,
    specialBias: 0.04,
  },
  ninja: {
    idealRange: 132,
    retreatRange: 58,
    attackRange: 164,
    pressureBias: 0.08,
    comboBias: 0.12,
    specialBias: 0.02,
  },
  balanced: {
    idealRange: 122,
    retreatRange: 56,
    attackRange: 150,
    pressureBias: 0.04,
    comboBias: 0,
    specialBias: 0,
  },
  boss: {
    idealRange: 136,
    retreatRange: 54,
    attackRange: 176,
    pressureBias: 0.14,
    comboBias: 0.08,
    specialBias: 0.08,
  },
};

export function createAiMemory(now = 0): AiMemory {
  return {
    nextDecisionAt: now,
    state: "idle",
    controls: createEmptyControls(),
    plannedCombo: [],
    comboIndex: 0,
  };
}

function clampChance(value: number): number {
  return Math.max(0, Math.min(0.92, value));
}

function getStyleAiConfig(styleId: FighterStyleId): StyleAiConfig {
  return STYLE_AI_CONFIG[styleId];
}

function moveToward(cpu: FighterRuntime, player: FighterRuntime, controls: ControlState) {
  if (player.x < cpu.x) {
    controls.left = true;
  } else {
    controls.right = true;
  }
}

function moveAway(cpu: FighterRuntime, player: FighterRuntime, controls: ControlState) {
  if (player.x < cpu.x) {
    controls.right = true;
  } else {
    controls.left = true;
  }
}

function pickBasicAttack(
  stage: StageConfig,
  style: StyleAiConfig,
  rng: () => number,
): AttackKind {
  const specialChance = clampChance(stage.specialChance + style.specialBias);
  const heavyChance = stage.isBoss ? 0.42 : 0.34;
  const roll = rng();

  if (roll < specialChance) {
    return "special";
  }

  if (roll < specialChance + heavyChance) {
    return "heavy";
  }

  return "light";
}

function pickAttack(
  cpu: FighterRuntime,
  stage: StageConfig,
  memory: AiMemory,
  rng: () => number,
  forceCombo = false,
): { attack?: AttackKind; memory: AiMemory; state: CpuAiState } {
  const style = getStyleAiConfig(cpu.styleId);
  let plannedCombo = memory.plannedCombo;
  let comboIndex = memory.comboIndex;

  if (plannedCombo.length === 0) {
    const combos = getComboDefinitions(cpu.styleId);
    const forcedCombo =
      forceCombo && combos[Math.min(combos.length - 1, Math.floor(rng() * combos.length))];
    const combo =
      forcedCombo ??
      chooseCpuComboDefinition(
        cpu.styleId,
        clampChance(stage.comboChance + style.comboBias),
        rng,
      );

    if (combo) {
      plannedCombo = combo.sequence;
      comboIndex = 0;
    }
  }

  if (plannedCombo.length > 0) {
    const attack = plannedCombo[comboIndex];
    const nextIndex = comboIndex + 1;

    return {
      attack,
      state: "comboAttempt",
      memory: {
        ...memory,
        plannedCombo: nextIndex >= plannedCombo.length ? [] : plannedCombo,
        comboIndex: nextIndex >= plannedCombo.length ? 0 : nextIndex,
      },
    };
  }

  return {
    attack: pickBasicAttack(stage, style, rng),
    state: "attack",
    memory,
  };
}

export function chooseCpuAiState(
  cpu: FighterRuntime,
  player: FighterRuntime,
  stage: StageConfig,
  memory: AiMemory,
  rng: () => number = Math.random,
): CpuAiState {
  const style = getStyleAiConfig(cpu.styleId);
  const distance = Math.abs(cpu.x - player.x);
  const playerIsAttacking = Boolean(player.activeAttack);
  const playerAttackIsRecovering =
    Boolean(player.activeAttack) &&
    player.activeAttack !== undefined &&
    player.activeAttack.hitResolved;
  const canAttack = canStartAttack(cpu, memory.nextDecisionAt);

  if (cpu.activeAttack || !canAttack) {
    return "recovery";
  }

  if (
    playerAttackIsRecovering &&
    distance <= style.attackRange + 34 &&
    rng() < clampChance(stage.aggression + 0.1)
  ) {
    return "punish";
  }

  if (
    playerIsAttacking &&
    distance <= style.attackRange + 20 &&
    rng() < stage.blockChance
  ) {
    return "block";
  }

  if (distance > style.idealRange + 28) {
    return "approach";
  }

  if (distance < style.retreatRange && rng() < 0.58 - style.pressureBias) {
    return "retreat";
  }

  if (distance <= style.attackRange && rng() < clampChance(stage.aggression + style.pressureBias)) {
    return rng() < clampChance(stage.comboChance + style.comboBias) ? "comboAttempt" : "attack";
  }

  return rng() < stage.movementPressure ? "approach" : "idle";
}

export function updateCpuControls(
  cpu: FighterRuntime,
  player: FighterRuntime,
  stage: StageConfig,
  memory: AiMemory,
  now: number,
  rng: () => number = Math.random,
): { controls: ControlState; memory: AiMemory; attack?: AttackKind } {
  if (now < memory.nextDecisionAt) {
    return {
      controls: memory.controls,
      memory,
    };
  }

  const controls = createEmptyControls();
  const state = chooseCpuAiState(cpu, player, stage, { ...memory, nextDecisionAt: now }, rng);
  let attack: AttackKind | undefined;
  let nextMemory = memory;

  if (state === "approach") {
    moveToward(cpu, player, controls);
  } else if (state === "retreat") {
    moveAway(cpu, player, controls);
  } else if (state === "block") {
    controls.crouch = true;
    controls.block = true;
  } else if (state === "attack" || state === "comboAttempt" || state === "punish") {
    if (state === "punish") {
      attack = pickBasicAttack(stage, getStyleAiConfig(cpu.styleId), rng);
    } else {
      const picked = pickAttack(cpu, stage, memory, rng, state === "comboAttempt");
      attack = picked.attack;
      nextMemory = picked.memory;
    }

    if (attack) {
      controls[attack] = true;
    }
  }

  const nextDecisionAt = now + Math.max(90, Math.round(stage.reactionMs));

  return {
    controls,
    attack,
    memory: {
      ...nextMemory,
      state,
      controls,
      nextDecisionAt,
    },
  };
}
