import { STYLE_DEFINITIONS } from "./fighterStyles";
import { MAX_FIGHTERS } from "./types";
import type {
  AttackKind,
  FighterAsset,
  FighterBaseStats,
  FighterComboProfile,
  FighterSource,
} from "./types";

export const FIGHTER_STORAGE_KEY = "2dfighter.roster.v1";
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 12_000_000;
export const MAX_STORED_IMAGE_DATA_URL_LENGTH = 650_000;
const SPRITE_SIZE = 384;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const ALLOWED_FIGHTER_SOURCES = new Set<FighterSource>([
  "upload",
  "demo",
  "generated",
]);

export interface StorageResult {
  ok: boolean;
  error?: string;
}

export interface FighterLoadResult {
  fighters: FighterAsset[];
  warning?: string;
}

export function validateFighterImageFile(
  file: Pick<File, "name" | "size" | "type">,
): string | undefined {
  if (!file.name || typeof file.name !== "string") {
    return "One selected file is missing a valid filename.";
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `${file.name} is not a supported image. Use PNG, JPEG, or WebP.`;
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return `${file.name} is too large. Maximum image size is ${Math.floor(
      MAX_UPLOAD_BYTES / 1024 / 1024,
    )} MB.`;
  }

  return undefined;
}

function isDataUrlSafe(dataUrl: string): boolean {
  return (
    dataUrl.length <= MAX_STORED_IMAGE_DATA_URL_LENGTH &&
    /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(dataUrl)
  );
}

function isAttackKind(value: unknown): value is AttackKind {
  return value === "light" || value === "heavy" || value === "special";
}

function isBaseStats(value: unknown): value is FighterBaseStats {
  if (!value || typeof value !== "object") {
    return false;
  }

  const maybeStats = value as Partial<FighterBaseStats>;

  return (
    typeof maybeStats.health === "number" &&
    typeof maybeStats.speed === "number" &&
    typeof maybeStats.attackPower === "number" &&
    typeof maybeStats.defense === "number" &&
    typeof maybeStats.comboSpeed === "number"
  );
}

function isComboProfile(value: unknown): value is FighterComboProfile {
  if (!value || typeof value !== "object") {
    return false;
  }

  const maybeCombo = value as Partial<FighterComboProfile>;

  return (
    isAttackKind(maybeCombo.preferredStarter) &&
    Array.isArray(maybeCombo.sequence) &&
    maybeCombo.sequence.every(isAttackKind) &&
    typeof maybeCombo.chainWindowMs === "number" &&
    typeof maybeCombo.notes === "string"
  );
}

function isStoredFighter(value: unknown): value is FighterAsset {
  if (!value || typeof value !== "object") {
    return false;
  }

  const maybeFighter = value as Partial<FighterAsset>;
  return (
    typeof maybeFighter.id === "string" &&
    typeof maybeFighter.displayName === "string" &&
    typeof maybeFighter.name === "string" &&
    maybeFighter.styleId !== undefined &&
    maybeFighter.styleId in STYLE_DEFINITIONS &&
    maybeFighter.fightingStyle === maybeFighter.styleId &&
    isBaseStats(maybeFighter.baseStats) &&
    isComboProfile(maybeFighter.comboProfile) &&
    typeof maybeFighter.accent === "string" &&
    typeof maybeFighter.createdAt === "number" &&
    maybeFighter.source !== undefined &&
    ALLOWED_FIGHTER_SOURCES.has(maybeFighter.source) &&
    (maybeFighter.imageDataUrl === undefined ||
      (typeof maybeFighter.imageDataUrl === "string" &&
        isDataUrlSafe(maybeFighter.imageDataUrl)))
  );
}

export function sanitizeStoredFighters(value: unknown): FighterAsset[] {
  return Array.isArray(value)
    ? value.filter(isStoredFighter).slice(0, MAX_FIGHTERS)
    : [];
}

export function loadStoredFightersWithResult(): FighterLoadResult {
  if (typeof window === "undefined") {
    return { fighters: [] };
  }

  try {
    const raw = window.localStorage.getItem(FIGHTER_STORAGE_KEY);
    if (!raw) {
      return { fighters: [] };
    }

    const parsed = JSON.parse(raw);
    const fighters = sanitizeStoredFighters(parsed);

    return {
      fighters,
      warning:
        Array.isArray(parsed) && parsed.length !== fighters.length
          ? "Some saved fighters were skipped because their stored data was invalid."
          : undefined,
    };
  } catch {
    return {
      fighters: [],
      warning:
        "Saved roster data could not be loaded. The roster was reset for this browser session.",
    };
  }
}

export function loadStoredFighters(): FighterAsset[] {
  return loadStoredFightersWithResult().fighters;
}

export function saveStoredFighters(fighters: FighterAsset[]): StorageResult {
  if (typeof window === "undefined") {
    return { ok: true };
  }

  try {
    window.localStorage.setItem(
      FIGHTER_STORAGE_KEY,
      JSON.stringify(fighters.slice(0, MAX_FIGHTERS)),
    );
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        "Roster could not be saved locally. You can keep playing this session, but reloads may lose unsaved fighters. Remove fighters or use smaller images.",
    };
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Image file could not be read."));
      }
    });
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", () => reject(new Error("Image could not load.")));
    image.src = dataUrl;
  });
}

export async function normalizeFighterImage(file: File): Promise<string> {
  const validationError = validateFighterImageFile(file);

  if (validationError) {
    throw new Error(validationError);
  }

  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);

  if (image.width * image.height > MAX_IMAGE_PIXELS) {
    throw new Error(
      `${file.name} has too many pixels. Use an image under ${MAX_IMAGE_PIXELS.toLocaleString()} pixels.`,
    );
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    if (!isDataUrlSafe(dataUrl)) {
      throw new Error(
        `${file.name} could not be normalized safely. Use a smaller image.`,
      );
    }

    return dataUrl;
  }

  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  context.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);

  const padding = 28;
  const drawWidth = SPRITE_SIZE - padding * 2;
  const drawHeight = SPRITE_SIZE - padding * 2;
  const imageRatio = image.width / image.height;
  const frameRatio = drawWidth / drawHeight;
  let width = drawWidth;
  let height = drawHeight;

  if (imageRatio > frameRatio) {
    height = width / imageRatio;
  } else {
    width = height * imageRatio;
  }

  const x = (SPRITE_SIZE - width) / 2;
  const y = SPRITE_SIZE - padding - height;

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, x, y, width, height);

  const normalizedDataUrl = canvas.toDataURL("image/webp", 0.82);

  if (!isDataUrlSafe(normalizedDataUrl)) {
    throw new Error(
      `${file.name} is still too large after normalization. Use a simpler or smaller image.`,
    );
  }

  return normalizedDataUrl;
}
