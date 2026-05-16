import type {
  AttackKind,
  FighterStyleId,
  MoveDefinition,
  StyleDefinition,
} from "./types";

const move = (
  kind: AttackKind,
  label: string,
  damage: number,
  range: number,
  startupMs: number,
  recoveryMs: number,
  hitStunMs: number,
  knockback: number,
  cooldownMs: number,
): MoveDefinition => ({
  kind,
  label,
  damage,
  range,
  startupMs,
  recoveryMs,
  hitStunMs,
  knockback,
  cooldownMs,
});

export const STYLE_DEFINITIONS: Record<FighterStyleId, StyleDefinition> = {
  boxer: {
    id: "boxer",
    label: "Boxer",
    shortDescription: "Fast punches, short range, quick combo tempo.",
    stats: {
      maxHealth: 108,
      moveSpeed: 235,
      jumpVelocity: 690,
      bodyWidth: 76,
      bodyHeight: 166,
    },
    moves: {
      light: move("light", "Snap Jab", 7, 76, 80, 150, 150, 110, 160),
      heavy: move("heavy", "Cross Break", 13, 86, 140, 270, 230, 210, 320),
      special: move("special", "Rush Hook", 16, 104, 190, 390, 290, 260, 560),
    },
  },
  kickboxer: {
    id: "kickboxer",
    label: "Kickboxer",
    shortDescription: "Medium range kicks with strong counter pressure.",
    stats: {
      maxHealth: 112,
      moveSpeed: 220,
      jumpVelocity: 670,
      bodyWidth: 80,
      bodyHeight: 170,
    },
    moves: {
      light: move("light", "Teep Tap", 8, 92, 100, 180, 160, 130, 190),
      heavy: move("heavy", "Round Arc", 14, 118, 170, 320, 250, 245, 370),
      special: move("special", "Counter Wheel", 17, 126, 210, 420, 320, 280, 600),
    },
  },
  grappler: {
    id: "grappler",
    label: "Grappler",
    shortDescription: "Slow, durable, and high damage at close range.",
    stats: {
      maxHealth: 132,
      moveSpeed: 180,
      jumpVelocity: 620,
      bodyWidth: 92,
      bodyHeight: 176,
    },
    moves: {
      light: move("light", "Palm Check", 8, 74, 120, 210, 180, 140, 220),
      heavy: move("heavy", "Breaker Slam", 18, 82, 220, 430, 340, 330, 510),
      special: move("special", "Crush Lift", 24, 74, 260, 560, 430, 390, 780),
    },
  },
  ninja: {
    id: "ninja",
    label: "Ninja",
    shortDescription: "Fast movement, lower health, longer chain routes.",
    stats: {
      maxHealth: 92,
      moveSpeed: 285,
      jumpVelocity: 760,
      bodyWidth: 70,
      bodyHeight: 162,
    },
    moves: {
      light: move("light", "Needle Strike", 6, 84, 70, 130, 140, 90, 140),
      heavy: move("heavy", "Shadow Heel", 12, 104, 130, 260, 220, 210, 300),
      special: move("special", "Blink Cut", 15, 132, 160, 350, 300, 270, 520),
    },
  },
  balanced: {
    id: "balanced",
    label: "Balanced",
    shortDescription: "Reliable all-around stats with steady combo timing.",
    stats: {
      maxHealth: 116,
      moveSpeed: 230,
      jumpVelocity: 680,
      bodyWidth: 78,
      bodyHeight: 168,
    },
    moves: {
      light: move("light", "Quick Check", 8, 84, 90, 160, 160, 120, 170),
      heavy: move("heavy", "Center Strike", 15, 98, 155, 300, 260, 240, 350),
      special: move("special", "Flow Burst", 18, 118, 190, 400, 330, 300, 580),
    },
  },
  boss: {
    id: "boss",
    label: "Boss",
    shortDescription: "Mixed pressure, higher damage, and punishing specials.",
    stats: {
      maxHealth: 150,
      moveSpeed: 245,
      jumpVelocity: 710,
      bodyWidth: 92,
      bodyHeight: 186,
    },
    moves: {
      light: move("light", "Royal Feint", 9, 92, 80, 150, 180, 130, 150),
      heavy: move("heavy", "Crown Breaker", 17, 118, 150, 300, 310, 310, 340),
      special: move("special", "Final Pattern", 23, 142, 190, 430, 390, 380, 560),
    },
  },
};

export const STYLE_ORDER: FighterStyleId[] = [
  "boxer",
  "kickboxer",
  "grappler",
  "ninja",
  "balanced",
];

export const STYLE_ACCENTS: Record<FighterStyleId, string> = {
  boxer: "#e84d3d",
  kickboxer: "#f5b942",
  grappler: "#42b883",
  ninja: "#5ab8ff",
  balanced: "#8fd45f",
  boss: "#d66cff",
};

export function getStyleDefinition(styleId: FighterStyleId): StyleDefinition {
  return STYLE_DEFINITIONS[styleId];
}

export function getMoveDefinition(
  styleId: FighterStyleId,
  kind: AttackKind,
): MoveDefinition {
  return STYLE_DEFINITIONS[styleId].moves[kind];
}

export function generateStyleForIndex(index: number): FighterStyleId {
  return STYLE_ORDER[index % STYLE_ORDER.length];
}
