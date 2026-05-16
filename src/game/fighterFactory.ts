import { createComboTracker } from "./comboSystem";
import { generateFighterProfile } from "../fighters/fighter-generator";
import {
  getStyleDefinition,
  STYLE_ACCENTS,
} from "./fighterStyles";
import type {
  FighterAsset,
  FighterRuntime,
  FighterStyleId,
  StageConfig,
} from "./types";

const DEMO_NAMES = [
  "Ari Flux",
  "Mika Vale",
  "Ren Sol",
  "Tao Drift",
  "Nova Hart",
  "Iko Stone",
];

export function createFighterAsset(
  name: string,
  imageDataUrl: string | undefined,
  index: number,
  source: FighterAsset["source"] = "upload",
): FighterAsset {
  return generateFighterProfile({
    displayName: name,
    imageDataUrl,
    index,
    source,
  });
}

export function createDemoFighters(): FighterAsset[] {
  return DEMO_NAMES.map((name, index) =>
    createFighterAsset(name, undefined, index, "demo"),
  );
}

export function createFallbackOpponent(index = 0): FighterAsset {
  return createFighterAsset("Circuit Rival", undefined, index, "generated");
}

export function promoteToBoss(asset: FighterAsset): FighterAsset {
  return {
    ...asset,
    id: `${asset.id}-boss`,
    displayName: `${asset.displayName} Prime`,
    name: `${asset.name} Prime`,
    styleId: "boss",
    fightingStyle: "boss",
    accent: STYLE_ACCENTS.boss,
    source: asset.source,
  };
}

export function createRuntimeFighter(
  asset: FighterAsset,
  side: "player" | "cpu",
  stageConfig: StageConfig,
): FighterRuntime {
  const styleId: FighterStyleId =
    side === "cpu" && stageConfig.isBoss ? "boss" : asset.styleId;
  const style = getStyleDefinition(styleId);
  const healthMultiplier = side === "cpu" ? stageConfig.healthMultiplier : 1;
  const damageMultiplier = side === "cpu" ? stageConfig.damageMultiplier : 1;
  const defenseMultiplier = side === "cpu" ? stageConfig.defenseMultiplier : 1;
  const maxHealth = Math.round(style.stats.maxHealth * healthMultiplier);

  return {
    assetId: asset.id,
    name: side === "cpu" && stageConfig.isBoss ? `${asset.name} Prime` : asset.name,
    imageDataUrl: asset.imageDataUrl,
    styleId,
    accent: side === "cpu" && stageConfig.isBoss ? STYLE_ACCENTS.boss : asset.accent,
    side,
    x: side === "player" ? 230 : 730,
    y: 424,
    vx: 0,
    vy: 0,
    facing: side === "player" ? 1 : -1,
    width: style.stats.bodyWidth,
    height: style.stats.bodyHeight,
    maxHealth,
    health: maxHealth,
    defenseMultiplier,
    moveSpeed: style.stats.moveSpeed,
    jumpVelocity: style.stats.jumpVelocity,
    isGrounded: true,
    isCrouching: false,
    isBlocking: false,
    attackHeld: false,
    activeAttack: undefined,
    comboTracker: createComboTracker(),
    stunUntil: 0,
    cooldownUntil: 0,
    damageMultiplier,
  };
}
