import {
  getComboDefinitions,
  getPrimaryComboDefinition,
} from "./comboDefinitions";
import type {
  AttackKind,
  ComboDefinition,
  ComboTracker,
  FighterStyleId,
} from "./types";

const INPUT_LABELS: Record<AttackKind, string> = {
  light: "J",
  heavy: "K",
  special: "L",
};

export interface ComboInputResult {
  tracker: ComboTracker;
  completedCombo?: ComboDefinition;
  blockedCombo?: ComboDefinition;
}

export function createComboTracker(): ComboTracker {
  return {
    sequence: [],
    startedAt: 0,
    lastInputAt: 0,
    cooldownUntil: 0,
  };
}

export function getComboDefinition(styleId: FighterStyleId): ComboDefinition {
  return getPrimaryComboDefinition(styleId);
}

export { getComboDefinitions, getPrimaryComboDefinition };

export function formatComboSequence(combo: ComboDefinition): string {
  return combo.sequence.map((input) => INPUT_LABELS[input]).join(" ");
}

function isPrefix(sequence: AttackKind[], target: AttackKind[]): boolean {
  return sequence.every((input, index) => target[index] === input);
}

function findMatchingPrefixes(
  combos: ComboDefinition[],
  sequence: AttackKind[],
  elapsedMs: number,
): ComboDefinition[] {
  return combos.filter(
    (combo) =>
      sequence.length <= combo.sequence.length &&
      elapsedMs <= combo.windowMs &&
      isPrefix(sequence, combo.sequence),
  );
}

function findCompletedCombo(
  combos: ComboDefinition[],
  sequence: AttackKind[],
): ComboDefinition | undefined {
  return combos.find(
    (combo) =>
      sequence.length === combo.sequence.length && isPrefix(sequence, combo.sequence),
  );
}

export function registerComboInput(
  styleId: FighterStyleId,
  tracker: ComboTracker,
  input: AttackKind,
  now: number,
): ComboInputResult {
  const combos = getComboDefinitions(styleId);
  const startedAt = tracker.sequence.length > 0 ? tracker.startedAt : now;
  const elapsedMs = now - startedAt;
  const candidate =
    tracker.sequence.length > 0
      ? [...tracker.sequence, input]
      : [input];
  const matchingCandidate = findMatchingPrefixes(combos, candidate, elapsedMs);
  const sequence =
    matchingCandidate.length > 0
      ? candidate
      : findMatchingPrefixes(combos, [input], 0).length > 0
        ? [input]
        : [];
  const completedCombo = findCompletedCombo(combos, sequence);

  if (completedCombo && now < tracker.cooldownUntil) {
    return {
      tracker: {
        sequence: [],
        startedAt: 0,
        lastInputAt: now,
        cooldownUntil: tracker.cooldownUntil,
      },
      blockedCombo: completedCombo,
    };
  }

  if (completedCombo) {
    return {
      tracker: {
        sequence: [],
        startedAt: 0,
        lastInputAt: now,
        cooldownUntil: tracker.cooldownUntil,
      },
      completedCombo,
    };
  }

  return {
    tracker: {
      sequence,
      startedAt: sequence.length > 0 ? (sequence === candidate ? startedAt : now) : 0,
      lastInputAt: now,
      cooldownUntil: tracker.cooldownUntil,
    },
  };
}

export function activateComboCooldown(
  tracker: ComboTracker,
  combo: ComboDefinition,
  now: number,
): ComboTracker {
  return {
    sequence: [],
    startedAt: 0,
    lastInputAt: now,
    cooldownUntil: now + combo.cooldownMs,
  };
}

export function chooseCpuComboDefinition(
  styleId: FighterStyleId,
  comboChance: number,
  rng: () => number,
): ComboDefinition | undefined {
  const cappedChance = Math.max(0, Math.min(0.82, comboChance));

  if (rng() >= cappedChance) {
    return undefined;
  }

  const combos = getComboDefinitions(styleId);
  const comboIndex = Math.min(combos.length - 1, Math.floor(rng() * combos.length));

  return combos[comboIndex];
}
