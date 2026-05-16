import { FINAL_STAGE } from "./types";
import type { RoundWinner, StageConfig } from "./types";

export function clampStage(stage: number): number {
  return Math.max(1, Math.min(FINAL_STAGE, Math.trunc(stage)));
}

export function getStageConfig(stageInput: number): StageConfig {
  const stage = clampStage(stageInput);
  const isBoss = stage === FINAL_STAGE;
  const progress = (stage - 1) / (FINAL_STAGE - 1);
  const difficultyScore = Math.round(1 + progress * 9);
  const difficultyLabel =
    stage <= 4 ? "Rookie" : stage <= 8 ? "Rival" : stage < FINAL_STAGE ? "Contender" : "Final Boss";

  return {
    stage,
    isBoss,
    difficultyLabel,
    difficultyScore,
    reactionMs: isBoss ? 135 : Math.round(640 - progress * 360),
    blockChance: isBoss ? 0.64 : Number((0.1 + progress * 0.38).toFixed(2)),
    aggression: isBoss ? 0.86 : Number((0.32 + progress * 0.4).toFixed(2)),
    comboChance: isBoss ? 0.72 : Number((0.08 + progress * 0.42).toFixed(2)),
    specialChance: isBoss ? 0.38 : Number((0.08 + progress * 0.24).toFixed(2)),
    movementPressure: isBoss ? 0.82 : Number((0.26 + progress * 0.44).toFixed(2)),
    healthMultiplier: isBoss ? 1.7 : Number((1 + progress * 0.24).toFixed(2)),
    damageMultiplier: isBoss ? 1.2 : Number((1 + progress * 0.14).toFixed(2)),
    defenseMultiplier: isBoss ? 0.82 : Number((1 - progress * 0.08).toFixed(2)),
    bossIntro: isBoss
      ? "Final stage: the champion reveals a mixed boss style. Win here to clear the run."
      : undefined,
  };
}

export function getNextStage(stage: number): number {
  return clampStage(stage + 1);
}

export function isCampaignComplete(stage: number): boolean {
  return stage >= FINAL_STAGE;
}

export function getStageAfterRound(currentStage: number, winner: RoundWinner): number {
  if (winner !== "player") {
    return 1;
  }

  return clampStage(getNextStage(currentStage));
}
