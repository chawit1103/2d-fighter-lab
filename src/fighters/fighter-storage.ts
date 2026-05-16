export {
  FIGHTER_STORAGE_KEY,
  MAX_IMAGE_PIXELS,
  MAX_STORED_IMAGE_DATA_URL_LENGTH,
  MAX_UPLOAD_BYTES,
  loadStoredFighters,
  loadStoredFightersWithResult,
  normalizeFighterImage,
  sanitizeStoredFighters,
  saveStoredFighters,
  validateFighterImageFile,
} from "../game/assetPersistence";
export type { FighterLoadResult, StorageResult } from "../game/assetPersistence";
