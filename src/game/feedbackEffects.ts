import type { AttackKind, VisualEffect } from "./types";

export const EVENT_BANNER_DURATION_MS = 1_650;

export function isFeedbackEffectActive(effect: VisualEffect, now: number): boolean {
  return now - effect.createdAt < effect.durationMs;
}

export function pruneFeedbackEffects(
  effects: VisualEffect[],
  now: number,
): VisualEffect[] {
  return effects.filter((effect) => isFeedbackEffectActive(effect, now));
}

export function getImpactShakeMagnitude(
  attackKind: AttackKind,
  blocked: boolean,
  isCombo: boolean,
): number {
  if (blocked) {
    return 2;
  }

  if (isCombo) {
    return 8;
  }

  if (attackKind === "special") {
    return 7;
  }

  if (attackKind === "heavy") {
    return 5;
  }

  return 1.5;
}

export function getScreenShakeOffset(
  effects: VisualEffect[],
  now: number,
): { x: number; y: number } {
  let strongestShake = 0;

  for (const effect of effects) {
    const magnitude = effect.shakeMagnitude ?? 0;

    if (magnitude <= 0 || !isFeedbackEffectActive(effect, now)) {
      continue;
    }

    const progress = Math.max(0, Math.min(1, (now - effect.createdAt) / effect.durationMs));
    strongestShake = Math.max(strongestShake, magnitude * (1 - progress));
  }

  if (strongestShake <= 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: Math.sin(now * 0.095) * strongestShake,
    y: Math.cos(now * 0.12) * strongestShake * 0.62,
  };
}
