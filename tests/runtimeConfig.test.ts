import assert from "node:assert/strict";
import test from "node:test";
import {
  createRuntimeConfig,
  parseBooleanFlag,
  sanitizeAppEnvironment,
} from "../src/config/runtimeConfig";

test("runtime config sanitizes public deployment values", () => {
  assert.deepEqual(
    createRuntimeConfig({
      NODE_ENV: "production",
      NEXT_PUBLIC_APP_ENV: "preview",
      NEXT_PUBLIC_BUILD_LABEL: "qa-2026-05-16",
      NEXT_PUBLIC_DEPLOY_TARGET: "vercel",
      NEXT_PUBLIC_ENABLE_DEBUG_TOOLS: "false",
      SECRET_TOKEN: "must-not-be-read",
    }),
    {
      appEnvironment: "preview",
      buildLabel: "qa-2026-05-16",
      deployTarget: "vercel",
      debugToolsEnabled: false,
    },
  );
});

test("runtime config uses safe defaults for malformed values", () => {
  assert.equal(sanitizeAppEnvironment("staging"), "local");
  assert.equal(parseBooleanFlag("wat", true), true);
  assert.deepEqual(
    createRuntimeConfig({
      NODE_ENV: "development",
      NEXT_PUBLIC_APP_ENV: "staging",
      NEXT_PUBLIC_BUILD_LABEL: "",
      NEXT_PUBLIC_DEPLOY_TARGET: "",
      NEXT_PUBLIC_ENABLE_DEBUG_TOOLS: "yes",
    }),
    {
      appEnvironment: "local",
      buildLabel: "local",
      deployTarget: "local",
      debugToolsEnabled: true,
    },
  );
});

test("runtime config disables debug tools by default in production", () => {
  assert.equal(createRuntimeConfig({ NODE_ENV: "production" }).debugToolsEnabled, false);
  assert.equal(
    createRuntimeConfig({
      NODE_ENV: "production",
      NEXT_PUBLIC_ENABLE_DEBUG_TOOLS: "true",
    }).debugToolsEnabled,
    true,
  );
});
