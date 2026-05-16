import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, rmSync } from "node:fs";

if (existsSync(".test-build")) {
  rmSync(".test-build", { recursive: true, force: true });
}

execFileSync("npx", ["tsc", "-p", "tsconfig.tests.json"], {
  stdio: "inherit",
});

const testFiles = readdirSync(".test-build/tests")
  .filter((file) => file.endsWith(".test.js"))
  .map((file) => `.test-build/tests/${file}`);

execFileSync("node", ["--test", ...testFiles], {
  stdio: "inherit",
});
