export const MAX_FIGHTERS = 16;
export const FINAL_STAGE = 15;

export type FighterStyleId =
  | "boxer"
  | "kickboxer"
  | "grappler"
  | "ninja"
  | "balanced"
  | "boss";

export type AttackKind = "light" | "heavy" | "special";
export type CpuAiState =
  | "idle"
  | "approach"
  | "retreat"
  | "attack"
  | "block"
  | "comboAttempt"
  | "punish"
  | "recovery";

export type FighterSource = "upload" | "demo" | "generated";

export interface FighterBaseStats {
  health: number;
  speed: number;
  attackPower: number;
  defense: number;
  comboSpeed: number;
}

export interface FighterComboProfile {
  preferredStarter: AttackKind;
  sequence: AttackKind[];
  chainWindowMs: number;
  notes: string;
}

export interface FighterAsset {
  id: string;
  displayName: string;
  name: string;
  imageDataUrl?: string;
  styleId: FighterStyleId;
  fightingStyle: FighterStyleId;
  baseStats: FighterBaseStats;
  comboProfile: FighterComboProfile;
  accent: string;
  createdAt: number;
  source: FighterSource;
}

export interface FighterStats {
  maxHealth: number;
  moveSpeed: number;
  jumpVelocity: number;
  bodyWidth: number;
  bodyHeight: number;
}

export interface MoveDefinition {
  kind: AttackKind;
  label: string;
  damage: number;
  range: number;
  startupMs: number;
  recoveryMs: number;
  hitStunMs: number;
  knockback: number;
  cooldownMs: number;
}

export interface StyleDefinition {
  id: FighterStyleId;
  label: string;
  shortDescription: string;
  stats: FighterStats;
  moves: Record<AttackKind, MoveDefinition>;
}

export interface ComboDefinition {
  id: string;
  styleId: FighterStyleId;
  name: string;
  sequence: AttackKind[];
  finalAttack: AttackKind;
  hitCount: number;
  windowMs: number;
  cooldownMs: number;
  damageMultiplier: number;
  stunBonusMs: number;
}

export interface StageConfig {
  stage: number;
  isBoss: boolean;
  difficultyLabel: string;
  difficultyScore: number;
  reactionMs: number;
  blockChance: number;
  aggression: number;
  comboChance: number;
  specialChance: number;
  movementPressure: number;
  healthMultiplier: number;
  damageMultiplier: number;
  defenseMultiplier: number;
  bossIntro?: string;
}

export interface StagePresentation {
  id: string;
  name: string;
  sky: string;
  skyline: string;
  floor: string;
  accent: string;
}

export interface ControlState {
  left: boolean;
  right: boolean;
  jump: boolean;
  crouch: boolean;
  block: boolean;
  light: boolean;
  heavy: boolean;
  special: boolean;
}

export interface ComboTracker {
  sequence: AttackKind[];
  startedAt: number;
  lastInputAt: number;
  cooldownUntil: number;
}

export interface ActiveAttack {
  id: string;
  kind: AttackKind;
  label: string;
  startedAt: number;
  impactAt: number;
  endsAt: number;
  range: number;
  damage: number;
  hitStunMs: number;
  knockback: number;
  comboId?: string;
  comboName?: string;
  comboHitCount?: number;
  hitResolved: boolean;
}

export type VisualEffectKind = "hit" | "block" | "ko";

export interface VisualEffect {
  id: string;
  kind: VisualEffectKind;
  x: number;
  y: number;
  accent: string;
  createdAt: number;
  durationMs: number;
  label?: string;
  damage?: number;
  attackKind?: AttackKind;
  comboName?: string;
  shakeMagnitude?: number;
}

export interface FighterRuntime {
  assetId: string;
  name: string;
  imageDataUrl?: string;
  styleId: FighterStyleId;
  accent: string;
  side: "player" | "cpu";
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  width: number;
  height: number;
  maxHealth: number;
  health: number;
  defenseMultiplier: number;
  moveSpeed: number;
  jumpVelocity: number;
  isGrounded: boolean;
  isCrouching: boolean;
  isBlocking: boolean;
  attackHeld: boolean;
  activeAttack?: ActiveAttack;
  comboTracker: ComboTracker;
  stunUntil: number;
  cooldownUntil: number;
  damageMultiplier: number;
}

export type RoundWinner = "player" | "cpu" | "draw";

export type FightStatus = "intro" | "fighting" | "roundOver";

export interface AiMemory {
  nextDecisionAt: number;
  state: CpuAiState;
  controls: ControlState;
  plannedCombo: AttackKind[];
  comboIndex: number;
}

export interface FightState {
  player: FighterRuntime;
  cpu: FighterRuntime;
  stage: StageConfig;
  status: FightStatus;
  startedAt: number;
  introEndsAt: number;
  timeRemainingMs: number;
  winner?: RoundWinner;
  roundMessage: string;
  lastEventText?: string;
  lastEventAt?: number;
  effects: VisualEffect[];
  ai: AiMemory;
}

export interface RoundResult {
  winner: RoundWinner;
  playerHealth: number;
  cpuHealth: number;
  stage: number;
}
