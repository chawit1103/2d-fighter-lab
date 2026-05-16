import type {
  AttackKind,
  FighterAsset,
  FighterBaseStats,
  FighterComboProfile,
  FighterSource,
  FighterStyleId,
} from "@/game/types";

export type {
  AttackKind,
  FighterAsset,
  FighterBaseStats,
  FighterComboProfile,
  FighterSource,
  FighterStyleId,
};

export interface FighterProfileInput {
  displayName?: string;
  imageDataUrl?: string;
  index: number;
  source?: FighterSource;
  rng?: () => number;
}

export interface FighterUploadResult {
  fighters: FighterAsset[];
  errors: string[];
}
