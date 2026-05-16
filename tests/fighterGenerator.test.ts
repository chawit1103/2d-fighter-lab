import assert from "node:assert/strict";
import test from "node:test";
import { MAX_FIGHTERS } from "../src/game/types";
import {
  canStartFight,
  chooseCpuOpponent,
  formatDefaultFighterName,
  generateFighterProfile,
  getRemainingFighterSlots,
  replaceFighterAt,
  selectFilesForAvailableSlots,
} from "../src/fighters/fighter-generator";

test("generateFighterProfile creates required PR2 fighter metadata", () => {
  const fighter = generateFighterProfile({
    imageDataUrl: "data:image/webp;base64,aaaa",
    index: 0,
    rng: () => 0.99,
  });

  assert.equal(fighter.displayName, "Fighter 01");
  assert.equal(fighter.name, "Fighter 01");
  assert.equal(fighter.fightingStyle, "balanced");
  assert.equal(fighter.styleId, "balanced");
  assert.ok(fighter.baseStats.health > 0);
  assert.ok(fighter.baseStats.comboSpeed > 0);
  assert.deepEqual(fighter.comboProfile.sequence, ["light", "light", "heavy"]);
});

test("formatDefaultFighterName uses two-digit roster numbering", () => {
  assert.equal(formatDefaultFighterName(0), "Fighter 01");
  assert.equal(formatDefaultFighterName(12), "Fighter 13");
});

test("selectFilesForAvailableSlots enforces the max 16 fighter limit", () => {
  const files = Array.from({ length: 4 }, (_, index) => `file-${index}`);
  const result = selectFilesForAvailableSlots(files, MAX_FIGHTERS - 1);

  assert.deepEqual(result.acceptedFiles, ["file-0"]);
  assert.equal(result.rejectedCount, 3);
  assert.equal(getRemainingFighterSlots(MAX_FIGHTERS), 0);
});

test("chooseCpuOpponent excludes selected fighter", () => {
  const player = generateFighterProfile({ displayName: "P1", index: 0, rng: () => 0 });
  const cpu = generateFighterProfile({ displayName: "CPU", index: 1, rng: () => 0.5 });

  assert.equal(chooseCpuOpponent([player, cpu], player.id, () => 0)?.id, cpu.id);
  assert.equal(chooseCpuOpponent([player], player.id), undefined);
});

test("canStartFight requires a selected fighter and at least two fighters", () => {
  const player = generateFighterProfile({ displayName: "P1", index: 0, rng: () => 0 });
  const cpu = generateFighterProfile({ displayName: "CPU", index: 1, rng: () => 0.5 });

  assert.equal(canStartFight([], undefined), false);
  assert.equal(canStartFight([player], player.id), false);
  assert.equal(canStartFight([player, cpu], undefined), false);
  assert.equal(canStartFight([player, cpu], player.id), true);
});

test("replaceFighterAt preserves roster slot identity", () => {
  const original = generateFighterProfile({ displayName: "Original", index: 0, rng: () => 0 });
  const replacement = generateFighterProfile({
    displayName: "Replacement",
    index: 0,
    rng: () => 0.5,
  });

  const updated = replaceFighterAt([original], original.id, replacement);

  assert.equal(updated[0]?.id, original.id);
  assert.equal(updated[0]?.displayName, "Replacement");
});
