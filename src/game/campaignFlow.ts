import type { RoundResult } from "./types";
import { getStageAfterRound, isCampaignComplete } from "./stageProgression";

export type CampaignPhase = "roster" | "fight" | "result" | "complete";

export interface CampaignTransition {
  stage: number;
  phase: CampaignPhase;
}

export function getRoundCompletionTransition(
  currentStage: number,
  result: RoundResult,
): CampaignTransition {
  return {
    stage: getStageAfterRound(currentStage, result.winner),
    phase:
      result.winner === "player" && isCampaignComplete(result.stage)
        ? "complete"
        : "result",
  };
}

export function getContinueFightStage(
  currentStage: number,
  result?: RoundResult,
): number | undefined {
  if (!result || result.winner !== "player" || isCampaignComplete(result.stage)) {
    return undefined;
  }

  return currentStage;
}

export function getRestartFightStage(currentStage: number): number {
  return currentStage;
}

export function getNewRunTransition(): CampaignTransition {
  return {
    stage: 1,
    phase: "roster",
  };
}
