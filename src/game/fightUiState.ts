import type { FightState } from "./types";

export function getFightStatusText(state: FightState, isPaused: boolean): string {
  if (isPaused) {
    return "Paused";
  }

  if (state.status === "intro") {
    return state.stage.isBoss ? "Boss intro" : "Stage intro";
  }

  return state.roundMessage;
}

export function getRoundResultTitle(winner: FightState["winner"]): string {
  if (winner === "player") {
    return "Victory";
  }

  if (winner === "cpu") {
    return "Defeat";
  }

  return "Draw";
}
