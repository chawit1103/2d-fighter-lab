import type {
  AttackKind,
  ComboDefinition,
  FighterStyleId,
} from "./types";

function combo(
  styleId: FighterStyleId,
  id: string,
  name: string,
  sequence: AttackKind[],
  damageMultiplier: number,
  stunBonusMs: number,
  windowMs: number,
  cooldownMs: number,
): ComboDefinition {
  return {
    id,
    styleId,
    name,
    sequence,
    finalAttack: sequence[sequence.length - 1] ?? "light",
    hitCount: sequence.length,
    damageMultiplier,
    stunBonusMs,
    windowMs,
    cooldownMs,
  };
}

export const COMBO_DEFINITIONS: Record<FighterStyleId, ComboDefinition[]> = {
  boxer: [
    combo("boxer", "boxer-rapid-cross", "Rapid Cross", ["light", "light", "heavy"], 1.45, 120, 720, 900),
    combo("boxer", "boxer-body-break", "Body Break", ["light", "heavy", "special"], 1.58, 145, 820, 1_050),
  ],
  kickboxer: [
    combo("kickboxer", "kickboxer-rising-kick", "Rising Kick", ["heavy", "heavy", "special"], 1.62, 150, 900, 1_100),
    combo("kickboxer", "kickboxer-roundhouse-chain", "Roundhouse Chain", ["light", "heavy", "heavy"], 1.5, 130, 880, 1_000),
  ],
  grappler: [
    combo("grappler", "grappler-power-grab", "Power Grab", ["heavy", "special"], 1.72, 210, 980, 1_250),
    combo("grappler", "grappler-heavy-slam", "Heavy Slam", ["light", "heavy", "special"], 1.9, 260, 1_120, 1_450),
  ],
  ninja: [
    combo("ninja", "ninja-shadow-rush", "Shadow Rush", ["light", "light", "light", "special"], 1.52, 145, 1_050, 900),
    combo("ninja", "ninja-air-cutter", "Air Cutter", ["light", "heavy", "light", "special"], 1.64, 165, 1_050, 1_050),
  ],
  balanced: [
    combo("balanced", "balanced-clean-combo", "Clean Combo", ["light", "light", "heavy"], 1.42, 125, 880, 950),
    combo("balanced", "balanced-focus-strike", "Focus Strike", ["light", "heavy", "special"], 1.55, 150, 920, 1_100),
  ],
  boss: [
    combo("boss", "boss-final-pattern", "Final Pattern", ["special", "heavy", "special"], 1.85, 260, 1_000, 900),
    combo("boss", "boss-crown-string", "Crown String", ["light", "heavy", "special"], 1.72, 220, 900, 850),
  ],
};

export function getComboDefinitions(styleId: FighterStyleId): ComboDefinition[] {
  return COMBO_DEFINITIONS[styleId];
}

export function getPrimaryComboDefinition(styleId: FighterStyleId): ComboDefinition {
  return getComboDefinitions(styleId)[0];
}
