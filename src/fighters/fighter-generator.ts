import { getComboDefinition } from "../game/comboSystem";
import { MAX_FIGHTERS } from "../game/types";
import {
  getStyleDefinition,
  STYLE_ACCENTS,
  STYLE_ORDER,
} from "../game/fighterStyles";
import type {
  AttackKind,
  FighterAsset,
  FighterBaseStats,
  FighterComboProfile,
  FighterStyleId,
} from "../game/types";
import type { FighterProfileInput } from "./fighter-types";

const STYLE_STAT_PROFILES: Record<Exclude<FighterStyleId, "boss">, FighterBaseStats> = {
  boxer: {
    health: 108,
    speed: 78,
    attackPower: 72,
    defense: 64,
    comboSpeed: 88,
  },
  kickboxer: {
    health: 112,
    speed: 72,
    attackPower: 78,
    defense: 68,
    comboSpeed: 74,
  },
  grappler: {
    health: 132,
    speed: 54,
    attackPower: 88,
    defense: 82,
    comboSpeed: 48,
  },
  ninja: {
    health: 92,
    speed: 94,
    attackPower: 68,
    defense: 52,
    comboSpeed: 96,
  },
  balanced: {
    health: 116,
    speed: 74,
    attackPower: 74,
    defense: 74,
    comboSpeed: 74,
  },
};

function createId(prefix: string): string {
  const randomPart =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return `${prefix}-${randomPart}`;
}

export function formatDefaultFighterName(index: number): string {
  return `Fighter ${String(index + 1).padStart(2, "0")}`;
}

export function pickRandomFightingStyle(
  rng: () => number = Math.random,
): Exclude<FighterStyleId, "boss"> {
  const index = Math.min(
    STYLE_ORDER.length - 1,
    Math.floor(rng() * STYLE_ORDER.length),
  );

  return STYLE_ORDER[index] as Exclude<FighterStyleId, "boss">;
}

function createComboProfile(styleId: Exclude<FighterStyleId, "boss">): FighterComboProfile {
  const combo = getComboDefinition(styleId);
  const preferredStarter: AttackKind = combo.sequence[0] ?? "light";

  return {
    preferredStarter,
    sequence: combo.sequence,
    chainWindowMs: combo.windowMs,
    notes: `${getStyleDefinition(styleId).label} combo route for PR4 combat tuning.`,
  };
}

export function generateFighterProfile({
  displayName,
  imageDataUrl,
  index,
  source = "upload",
  rng = Math.random,
}: FighterProfileInput): FighterAsset {
  const styleId = pickRandomFightingStyle(rng);
  const resolvedName = displayName?.trim() || formatDefaultFighterName(index);

  return {
    id: createId(source),
    displayName: resolvedName,
    name: resolvedName,
    imageDataUrl,
    styleId,
    fightingStyle: styleId,
    baseStats: STYLE_STAT_PROFILES[styleId],
    comboProfile: createComboProfile(styleId),
    accent: STYLE_ACCENTS[styleId],
    createdAt: Date.now(),
    source,
  };
}

export function chooseCpuOpponent(
  fighters: FighterAsset[],
  selectedFighterId: string,
  rng: () => number = Math.random,
): FighterAsset | undefined {
  const candidates = fighters.filter((fighter) => fighter.id !== selectedFighterId);

  if (candidates.length === 0) {
    return undefined;
  }

  return candidates[Math.floor(rng() * candidates.length)];
}

export function canStartFight(
  fighters: FighterAsset[],
  selectedFighterId?: string,
): boolean {
  return Boolean(selectedFighterId) && fighters.length >= 2;
}

export function getRemainingFighterSlots(currentCount: number): number {
  return Math.max(0, MAX_FIGHTERS - currentCount);
}

export function selectFilesForAvailableSlots<T>(
  files: T[],
  currentFighterCount: number,
): { acceptedFiles: T[]; rejectedCount: number } {
  const remainingSlots = getRemainingFighterSlots(currentFighterCount);

  return {
    acceptedFiles: files.slice(0, remainingSlots),
    rejectedCount: Math.max(0, files.length - remainingSlots),
  };
}

export function replaceFighterAt(
  fighters: FighterAsset[],
  fighterId: string,
  replacement: FighterAsset,
): FighterAsset[] {
  return fighters.map((fighter) =>
    fighter.id === fighterId ? { ...replacement, id: fighterId } : fighter,
  );
}
