import assert from "node:assert/strict";
import test from "node:test";
import {
  FIGHTER_STORAGE_KEY,
  loadStoredFighters,
  loadStoredFightersWithResult,
  MAX_UPLOAD_BYTES,
  sanitizeStoredFighters,
  saveStoredFighters,
  validateFighterImageFile,
} from "../src/game/assetPersistence";
import type { FighterAsset } from "../src/game/types";
import { generateFighterProfile } from "../src/fighters/fighter-generator";

function fileLike(name: string, type: string, size: number) {
  return { name, type, size } as Pick<File, "name" | "size" | "type">;
}

function fighter(overrides: Partial<FighterAsset> = {}): FighterAsset {
  return {
    ...generateFighterProfile({
      displayName: "Original Fighter",
      imageDataUrl: "data:image/webp;base64,aaaa",
      index: 0,
      source: "upload",
      rng: () => 0,
    }),
    id: "fighter-1",
    accent: "#ffffff",
    createdAt: 1,
    ...overrides,
  };
}

test("validateFighterImageFile rejects unsupported and oversized files", () => {
  assert.equal(
    validateFighterImageFile(fileLike("", "image/png", 100)),
    "One selected file is missing a valid filename.",
  );

  assert.equal(
    validateFighterImageFile(fileLike("sprite.svg", "image/svg+xml", 100)),
    "sprite.svg is not a supported image. Use PNG, JPEG, or WebP.",
  );

  assert.match(
    validateFighterImageFile(
      fileLike("large.png", "image/png", MAX_UPLOAD_BYTES + 1),
    ) ?? "",
    /too large/,
  );

  assert.equal(
    validateFighterImageFile(fileLike("ok.webp", "image/webp", 10_000)),
    undefined,
  );
});

test("loadStoredFightersWithResult handles malformed storage without crashing", () => {
  const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem() {
          return "{not-json";
        },
      },
    },
  });

  try {
    const result = loadStoredFightersWithResult();

    assert.deepEqual(result.fighters, []);
    assert.match(result.warning ?? "", /could not be loaded/);
    assert.deepEqual(loadStoredFighters(), []);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});

test("loadStoredFightersWithResult skips invalid saved fighters with a warning", () => {
  const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;
  const savedFighter = fighter();

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem(key: string) {
          return key === FIGHTER_STORAGE_KEY
            ? JSON.stringify([savedFighter, { id: "bad-record" }])
            : null;
        },
      },
    },
  });

  try {
    const result = loadStoredFightersWithResult();

    assert.equal(result.fighters.length, 1);
    assert.equal(result.fighters[0]?.id, savedFighter.id);
    assert.match(result.warning ?? "", /skipped/);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});

test("sanitizeStoredFighters drops corrupted style ids and unsafe data urls", () => {
  const sanitized = sanitizeStoredFighters([
    fighter(),
    fighter({
      id: "bad-style",
      styleId: "street-fighter" as FighterAsset["styleId"],
      fightingStyle: "street-fighter" as FighterAsset["fightingStyle"],
    }),
    fighter({ id: "bad-url", imageDataUrl: "javascript:alert(1)" }),
    { id: "missing-fields" },
  ]);

  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0]?.id, "fighter-1");
});

test("saveStoredFighters reports storage failures without throwing", () => {
  const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        setItem() {
          throw new Error("quota exceeded");
        },
      },
    },
  });

  try {
    const result = saveStoredFighters([fighter()]);

    assert.equal(result.ok, false);
    assert.match(result.error ?? "", /could not be saved/);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});

test("saveStoredFighters and loadStoredFighters round-trip persisted fighters", () => {
  const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;
  let storedValue = "";

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem(key: string) {
          return key === FIGHTER_STORAGE_KEY ? storedValue : null;
        },
        setItem(key: string, value: string) {
          if (key === FIGHTER_STORAGE_KEY) {
            storedValue = value;
          }
        },
      },
    },
  });

  try {
    const savedFighter = fighter();
    const result = saveStoredFighters([savedFighter]);
    const loadedFighters = loadStoredFighters();

    assert.equal(result.ok, true);
    assert.equal(loadedFighters.length, 1);
    assert.equal(loadedFighters[0]?.id, savedFighter.id);
    assert.equal(loadedFighters[0]?.displayName, savedFighter.displayName);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});
