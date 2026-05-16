import { FINAL_STAGE } from "./types";
import type { StagePresentation } from "./types";

const STAGE_PRESENTATIONS: StagePresentation[] = [
  {
    id: "neon-rooftop",
    name: "Neon Rooftop",
    sky: "#17202f",
    skyline: "#26364a",
    floor: "#10151e",
    accent: "#5ab8ff",
  },
  {
    id: "harbor-yard",
    name: "Harbor Yard",
    sky: "#203338",
    skyline: "#365057",
    floor: "#142026",
    accent: "#42b883",
  },
  {
    id: "foundry-night",
    name: "Foundry Night",
    sky: "#2b2028",
    skyline: "#4a2f36",
    floor: "#1c151a",
    accent: "#f5b942",
  },
  {
    id: "storm-terminal",
    name: "Storm Terminal",
    sky: "#1d2234",
    skyline: "#303853",
    floor: "#121723",
    accent: "#d66cff",
  },
];

export const BOSS_PRESENTATION: StagePresentation = {
  id: "final-circuit",
  name: "Final Circuit",
  sky: "#180f24",
  skyline: "#3a2053",
  floor: "#120c18",
  accent: "#d66cff",
};

export function getStagePresentation(stage: number): StagePresentation {
  if (stage >= FINAL_STAGE) {
    return BOSS_PRESENTATION;
  }

  const index = Math.max(0, stage - 1) % STAGE_PRESENTATIONS.length;
  return STAGE_PRESENTATIONS[index];
}
