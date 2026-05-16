export type FighterAnimationState =
  | "idle"
  | "walk"
  | "jump"
  | "crouch"
  | "block"
  | "lightAttack"
  | "heavyAttack"
  | "specialAttack"
  | "comboAttack"
  | "hitStun"
  | "knockdown"
  | "victory"
  | "defeat";

export interface FighterAnimationSnapshot {
  state: FighterAnimationState;
  startedAt: number;
  durationMs: number;
  progress: number;
  persistent: boolean;
}

export interface PseudoSpriteTransform {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  alpha: number;
  flashAlpha: number;
}
