export type AppEnvironment = "local" | "preview" | "production";

export interface RuntimeConfig {
  appEnvironment: AppEnvironment;
  buildLabel: string;
  deployTarget: string;
  debugToolsEnabled: boolean;
}

export function parseBooleanFlag(value: unknown, fallback = false): boolean {
  if (typeof value !== "string") {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();

  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }

  return fallback;
}

export function sanitizeAppEnvironment(value: unknown): AppEnvironment {
  return value === "preview" || value === "production" ? value : "local";
}

function sanitizeLabel(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }

  const label = value.trim().slice(0, 48);
  return label.length > 0 ? label : fallback;
}

export function createRuntimeConfig(
  env: Record<string, string | undefined>,
): RuntimeConfig {
  const nodeEnv = env.NODE_ENV === "production" ? "production" : "local";
  const defaultDebugTools = nodeEnv !== "production";

  return {
    appEnvironment: sanitizeAppEnvironment(env.NEXT_PUBLIC_APP_ENV ?? nodeEnv),
    buildLabel: sanitizeLabel(env.NEXT_PUBLIC_BUILD_LABEL, "local"),
    deployTarget: sanitizeLabel(env.NEXT_PUBLIC_DEPLOY_TARGET, "local"),
    debugToolsEnabled: parseBooleanFlag(
      env.NEXT_PUBLIC_ENABLE_DEBUG_TOOLS,
      defaultDebugTools,
    ),
  };
}

export const runtimeConfig = createRuntimeConfig(process.env);
