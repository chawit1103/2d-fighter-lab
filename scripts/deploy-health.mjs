import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

const requiredFiles = [
  "package.json",
  "next.config.ts",
  "README.md",
  "docs/BROWSER_QA_CHECKLIST.md",
  "docs/DEPLOYMENT_READINESS.md",
  "docs/PRODUCTION_QA.md",
  "docs/BROWSER_COMPATIBILITY.md",
  "src/app/error.tsx",
  "src/app/loading.tsx",
  "src/config/runtimeConfig.ts",
];

const requiredScripts = ["build", "lint", "typecheck", "test", "qa:deploy"];
const failures = [];

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    failures.push(`Missing required deployment file: ${file}`);
  }
}

const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

for (const script of requiredScripts) {
  if (!packageJson.scripts?.[script]) {
    failures.push(`Missing package script: ${script}`);
  }
}

if (packageJson.private !== true) {
  failures.push("package.json should remain private until the GitHub/deployment plan is final.");
}

if (failures.length > 0) {
  console.error("Deploy health check failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("Deploy health check passed.");
