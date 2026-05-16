import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_QA_SETTINGS,
  formatFps,
  getPerformanceRenderOptions,
  loadQaSettings,
  QA_SETTINGS_KEY,
  sanitizeQaSettings,
  saveQaSettings,
  updateQaSettings,
} from "../src/game/qaSettings";

test("QA settings sanitize unsafe values and keep production defaults off", () => {
  assert.deepEqual(sanitizeQaSettings(undefined), DEFAULT_QA_SETTINGS);
  assert.deepEqual(
    sanitizeQaSettings({ debugOverlay: true, mobilePerformanceMode: "yes" }),
    { debugOverlay: true, mobilePerformanceMode: false },
  );
});

test("QA settings persistence falls back safely when localStorage fails", () => {
  const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem() {
          throw new Error("blocked");
        },
        setItem() {
          throw new Error("blocked");
        },
      },
    },
  });

  try {
    assert.deepEqual(loadQaSettings(), DEFAULT_QA_SETTINGS);
    assert.equal(saveQaSettings({ debugOverlay: true, mobilePerformanceMode: true }), false);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});

test("QA settings persistence round-trips through localStorage", () => {
  const originalWindow = (globalThis as typeof globalThis & { window?: unknown }).window;
  const storage = new Map<string, string>();

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem(key: string) {
          return storage.get(key) ?? null;
        },
        setItem(key: string, value: string) {
          storage.set(key, value);
        },
      },
    },
  });

  try {
    const settings = updateQaSettings(DEFAULT_QA_SETTINGS, {
      debugOverlay: true,
      mobilePerformanceMode: true,
    });

    assert.equal(saveQaSettings(settings), true);
    assert.equal(storage.has(QA_SETTINGS_KEY), true);
    assert.deepEqual(loadQaSettings(), settings);
  } finally {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: originalWindow,
    });
  }
});

test("mobile performance mode reduces optional render work only", () => {
  assert.deepEqual(getPerformanceRenderOptions(DEFAULT_QA_SETTINGS), {
    reducedEffects: false,
    snapshotIntervalFrames: 10,
  });
  assert.deepEqual(
    getPerformanceRenderOptions({ debugOverlay: false, mobilePerformanceMode: true }),
    {
      reducedEffects: true,
      snapshotIntervalFrames: 20,
    },
  );
});

test("FPS formatting remains finite and readable", () => {
  assert.equal(formatFps(60, 1_000), "60 FPS");
  assert.equal(formatFps(0, 1_000), "0 FPS");
  assert.equal(formatFps(60, 0), "0 FPS");
  assert.equal(formatFps(Number.NaN, 1_000), "0 FPS");
});
