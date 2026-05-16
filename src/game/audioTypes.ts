export type AudioEffectEvent =
  | "lightHit"
  | "heavyHit"
  | "specialHit"
  | "combo"
  | "block"
  | "jump"
  | "ko"
  | "victory"
  | "defeat"
  | "menuSelect"
  | "bossIntro";

export type MusicTrackId = "menu" | "battle" | "boss" | "victory";

export interface AudioPreferences {
  muted: boolean;
  soundVolume: number;
  musicVolume: number;
}

export interface AudioPlaybackResult {
  played: boolean;
  reason?: "muted" | "cooldown" | "unsupported" | "blocked" | "volume";
}

export interface SoundSupportStatus {
  supported: boolean;
  message?: string;
}

export interface ToneDefinition {
  frequency: number;
  durationMs: number;
  type: OscillatorType;
  cooldownMs: number;
}

export interface MusicDefinition {
  frequencies: [number, number];
  type: OscillatorType;
}
