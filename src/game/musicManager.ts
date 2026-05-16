import { FINAL_STAGE } from "./types";
import type { MusicDefinition, MusicTrackId } from "./audioTypes";
import type { FightStatus, RoundWinner, StageConfig } from "./types";

export const MUSIC_DEFINITIONS: Record<MusicTrackId, MusicDefinition> = {
  menu: { frequencies: [196, 247], type: "sine" },
  battle: { frequencies: [146, 220], type: "triangle" },
  boss: { frequencies: [110, 185], type: "sawtooth" },
  victory: { frequencies: [262, 392], type: "sine" },
};

export function getBattleMusicTrack(stage: StageConfig): MusicTrackId {
  return stage.stage >= FINAL_STAGE || stage.isBoss ? "boss" : "battle";
}

export function getRestartMusicTrack(stage: StageConfig): MusicTrackId {
  return getBattleMusicTrack(stage);
}

export function getMusicTrackForFight(
  stage: StageConfig,
  status: FightStatus,
  winner?: RoundWinner,
): MusicTrackId {
  if (status === "roundOver" && winner === "player") {
    return "victory";
  }

  return getBattleMusicTrack(stage);
}
