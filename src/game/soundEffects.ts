import { createAudioManager } from "./audioManager";
import {
  DEFAULT_AUDIO_PREFERENCES,
} from "./audioPreferences";
import type { AudioEffectEvent, SoundSupportStatus } from "./audioTypes";
import type { VisualEffect } from "./types";

export type SoundEffectEvent = AudioEffectEvent;

export interface SoundEffectPlayer {
  play: (event: SoundEffectEvent) => void;
  dispose: () => void;
}

export function getSoundEventForEffect(
  effect: VisualEffect,
): SoundEffectEvent | undefined {
  if (effect.kind === "block") {
    return "block";
  }

  if (effect.kind !== "hit") {
    return undefined;
  }

  if (effect.comboName) {
    return "combo";
  }

  if (effect.attackKind === "special") {
    return "specialHit";
  }

  if (effect.attackKind === "heavy") {
    return "heavyHit";
  }

  return "lightHit";
}

export function createSilentSoundEffects(
  onPlay?: (event: SoundEffectEvent) => void,
): SoundEffectPlayer {
  return {
    play(event) {
      onPlay?.(event);
    },
    dispose() {},
  };
}

export function getSoundSupportStatus(): SoundSupportStatus {
  if (typeof window === "undefined") {
    return { supported: false, message: "Sound is unavailable during server rendering." };
  }

  if (typeof AudioContext === "undefined") {
    return {
      supported: false,
      message: "Sound is unavailable in this browser. Visual feedback still works.",
    };
  }

  return { supported: true };
}

export function createBrowserSoundEffects(
  isEnabled: () => boolean,
): SoundEffectPlayer {
  if (!getSoundSupportStatus().supported) {
    return createSilentSoundEffects();
  }

  const manager = createAudioManager({
    getPreferences: () => ({
      ...DEFAULT_AUDIO_PREFERENCES,
      muted: !isEnabled(),
    }),
    getSupportStatus: getSoundSupportStatus,
  });

  return {
    play(event) {
      manager.playEffect(event);
    },
    dispose() {
      manager.dispose();
    },
  };
}
