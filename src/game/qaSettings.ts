export const QA_SETTINGS_KEY = "2dfighter.qa.v1";

export interface QaSettings {
  debugOverlay: boolean;
  mobilePerformanceMode: boolean;
}

export interface PerformanceRenderOptions {
  reducedEffects: boolean;
  snapshotIntervalFrames: number;
}

export const DEFAULT_QA_SETTINGS: QaSettings = {
  debugOverlay: false,
  mobilePerformanceMode: false,
};

export function sanitizeQaSettings(value: unknown): QaSettings {
  if (!value || typeof value !== "object") {
    return DEFAULT_QA_SETTINGS;
  }

  const maybeSettings = value as Partial<QaSettings>;

  return {
    debugOverlay:
      typeof maybeSettings.debugOverlay === "boolean"
        ? maybeSettings.debugOverlay
        : DEFAULT_QA_SETTINGS.debugOverlay,
    mobilePerformanceMode:
      typeof maybeSettings.mobilePerformanceMode === "boolean"
        ? maybeSettings.mobilePerformanceMode
        : DEFAULT_QA_SETTINGS.mobilePerformanceMode,
  };
}

export function loadQaSettings(): QaSettings {
  if (typeof window === "undefined") {
    return DEFAULT_QA_SETTINGS;
  }

  try {
    const raw = window.localStorage.getItem(QA_SETTINGS_KEY);
    return raw ? sanitizeQaSettings(JSON.parse(raw)) : DEFAULT_QA_SETTINGS;
  } catch {
    return DEFAULT_QA_SETTINGS;
  }
}

export function saveQaSettings(settings: QaSettings): boolean {
  if (typeof window === "undefined") {
    return true;
  }

  try {
    window.localStorage.setItem(QA_SETTINGS_KEY, JSON.stringify(sanitizeQaSettings(settings)));
    return true;
  } catch {
    return false;
  }
}

export function updateQaSettings(
  current: QaSettings,
  patch: Partial<QaSettings>,
): QaSettings {
  return sanitizeQaSettings({
    ...current,
    ...patch,
  });
}

export function getPerformanceRenderOptions(
  settings: QaSettings,
): PerformanceRenderOptions {
  if (settings.mobilePerformanceMode) {
    return {
      reducedEffects: true,
      snapshotIntervalFrames: 20,
    };
  }

  return {
    reducedEffects: false,
    snapshotIntervalFrames: 10,
  };
}

export function formatFps(frameCount: number, elapsedMs: number): string {
  if (!Number.isFinite(frameCount) || !Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return "0 FPS";
  }

  return `${Math.max(0, Math.round((frameCount * 1000) / elapsedMs))} FPS`;
}
