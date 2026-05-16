"use client";

import { useEffect, useMemo, useState } from "react";
import {
  loadStoredFightersWithResult,
  normalizeFighterImage,
  saveStoredFighters,
  validateFighterImageFile,
} from "@/fighters/fighter-storage";
import {
  createDemoFighters,
  createFallbackOpponent,
  promoteToBoss,
} from "@/game/fighterFactory";
import {
  canStartFight,
  chooseCpuOpponent,
  generateFighterProfile,
  replaceFighterAt,
  selectFilesForAvailableSlots,
} from "@/fighters/fighter-generator";
import {
  getStageConfig,
} from "@/game/stageProgression";
import { runtimeConfig } from "@/config/runtimeConfig";
import {
  getContinueFightStage,
  getNewRunTransition,
  getRestartFightStage,
  getRoundCompletionTransition,
} from "@/game/campaignFlow";
import { FINAL_STAGE, MAX_FIGHTERS } from "@/game/types";
import type { FighterAsset, RoundResult } from "@/game/types";
import { FighterSelectionPage } from "@/fighters/fighter-selection-page";
import { FightCanvas } from "./FightCanvas";
import type { CampaignPhase } from "@/game/campaignFlow";

type AppPhase = CampaignPhase;

interface FightSetup {
  player: FighterAsset;
  opponent: FighterAsset;
  stage: number;
  key: string;
}

function pickOpponent(
  fighters: FighterAsset[],
  playerId: string,
  stage: number,
): FighterAsset {
  const opponent = chooseCpuOpponent(fighters, playerId) ?? createFallbackOpponent(stage);

  return stage === FINAL_STAGE ? promoteToBoss(opponent) : opponent;
}

export function FightingGameApp() {
  const [fighters, setFighters] = useState<FighterAsset[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>();
  const [phase, setPhase] = useState<AppPhase>("roster");
  const [stage, setStage] = useState(1);
  const [fightSetup, setFightSetup] = useState<FightSetup>();
  const [roundResult, setRoundResult] = useState<RoundResult>();
  const [uploadError, setUploadError] = useState<string>();
  const [isUploading, setIsUploading] = useState(false);
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      const result = loadStoredFightersWithResult();

      setFighters(result.fighters);
      setUploadError(result.warning);
      setStorageReady(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (storageReady) {
      const timeoutId = window.setTimeout(() => {
        const result = saveStoredFighters(fighters);

        if (!result.ok) {
          setUploadError(result.error);
        }
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [fighters, storageReady]);

  const selectedPlayer = useMemo(
    () => fighters.find((fighter) => fighter.id === selectedPlayerId),
    [fighters, selectedPlayerId],
  );
  const currentStageConfig = useMemo(() => getStageConfig(stage), [stage]);

  const canStart = canStartFight(fighters, selectedPlayerId);

  async function handleUploadFiles(files: File[]) {
    const { acceptedFiles, rejectedCount } = selectFilesForAvailableSlots(
      files,
      fighters.length,
    );

    if (rejectedCount > 0) {
      setUploadError(
        `Only ${MAX_FIGHTERS - fighters.length} roster slot(s) are open. ${rejectedCount} file(s) were skipped.`,
      );
    } else {
      setUploadError(undefined);
    }

    if (acceptedFiles.length === 0) {
      return;
    }

    const validationError = acceptedFiles
      .map((file) => validateFighterImageFile(file))
      .find((error): error is string => Boolean(error));

    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setIsUploading(true);

    try {
      const newFighters: FighterAsset[] = [];

      for (const [index, file] of acceptedFiles.entries()) {
        const imageDataUrl = await normalizeFighterImage(file);
        newFighters.push(
          generateFighterProfile({
            imageDataUrl,
            index: fighters.length + index,
            source: "upload",
          }),
        );
      }

      setFighters((current) => [...current, ...newFighters].slice(0, MAX_FIGHTERS));
      setSelectedPlayerId((current) => current ?? newFighters[0]?.id);
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "One or more images could not be uploaded. Use PNG, JPEG, or WebP images under the documented limits.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleReplaceFighter(fighterId: string, files: File[]) {
    const file = files[0];
    const fighterIndex = fighters.findIndex((fighter) => fighter.id === fighterId);
    const currentFighter = fighters[fighterIndex];

    if (!file || fighterIndex < 0 || !currentFighter) {
      return;
    }

    setUploadError(undefined);
    const validationError = validateFighterImageFile(file);

    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setIsUploading(true);

    try {
      const imageDataUrl = await normalizeFighterImage(file);
      const replacement = generateFighterProfile({
        displayName: currentFighter.displayName,
        imageDataUrl,
        index: fighterIndex,
        source: "upload",
      });

      setFighters((current) => replaceFighterAt(current, fighterId, replacement));
      setSelectedPlayerId((current) => current ?? fighterId);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "The replacement image could not be uploaded.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  function handleDeleteFighter(fighterId: string) {
    setFighters((current) => current.filter((fighter) => fighter.id !== fighterId));
    setSelectedPlayerId((current) => (current === fighterId ? undefined : current));
  }

  function addDemoRoster() {
    const demoFighters = createDemoFighters().slice(0, MAX_FIGHTERS - fighters.length);
    setFighters((current) => [...current, ...demoFighters].slice(0, MAX_FIGHTERS));
    setSelectedPlayerId((current) => current ?? demoFighters[0]?.id);
  }

  function clearRoster() {
    setFighters([]);
    setSelectedPlayerId(undefined);
    setFightSetup(undefined);
    setRoundResult(undefined);
    setStage(1);
    setPhase("roster");
  }

  function startFight(stageToStart: number) {
    if (!selectedPlayer) {
      return;
    }

    const opponent = pickOpponent(fighters, selectedPlayer.id, stageToStart);
    setFightSetup({
      player: selectedPlayer,
      opponent,
      stage: stageToStart,
      key: `${selectedPlayer.id}-${opponent.id}-${stageToStart}-${Date.now()}`,
    });
    setRoundResult(undefined);
    setPhase("fight");
  }

  function handleRoundComplete(result: RoundResult) {
    const transition = getRoundCompletionTransition(result.stage, result);

    setRoundResult(result);
    setStage(transition.stage);
    setPhase(transition.phase);
  }

  function continueCampaign() {
    const stageToStart = getContinueFightStage(stage, roundResult);

    if (!stageToStart) {
      return;
    }

    startFight(stageToStart);
  }

  function retryStage() {
    startFight(getRestartFightStage(stage));
  }

  return (
    <main className="appShell">
      <section className="topBar" aria-label="Game status">
        <div>
          <p className="kicker">Original browser fighting MVP</p>
          <h1>2D Fighter Lab</h1>
        </div>
        <div className={`stagePill ${currentStageConfig.isBoss ? "bossWarning" : ""}`}>
          <span>Stage {stage} / {FINAL_STAGE}</span>
          <small>{currentStageConfig.difficultyLabel} {currentStageConfig.difficultyScore}/10</small>
          {currentStageConfig.isBoss ? <strong>Boss battle</strong> : null}
          <small>
            {runtimeConfig.appEnvironment} / {runtimeConfig.deployTarget} /{" "}
            {runtimeConfig.buildLabel}
          </small>
        </div>
      </section>

      {phase === "fight" && fightSetup ? (
        <FightCanvas
          key={fightSetup.key}
          player={fightSetup.player}
          opponent={fightSetup.opponent}
          stage={fightSetup.stage}
          onRoundComplete={handleRoundComplete}
          onExit={() => setPhase("roster")}
        />
      ) : (
        <div>
          <FighterSelectionPage
            fighters={fighters}
            selectedFighterId={selectedPlayerId}
            uploadError={uploadError}
            isUploading={isUploading}
            canStart={canStart}
            onUploadFiles={handleUploadFiles}
            onAddDemoRoster={addDemoRoster}
            onClearRoster={clearRoster}
            onSelectFighter={setSelectedPlayerId}
            onDeleteFighter={handleDeleteFighter}
            onReplaceFighter={handleReplaceFighter}
            onStartFight={() => startFight(1)}
          />

          {phase === "result" && roundResult ? (
            <section className="resultPanel" aria-label="Round result">
              <h2>
                {roundResult.winner === "player"
                  ? "Stage cleared"
                  : roundResult.winner === "draw"
                    ? "Draw round"
                    : "Game over"}
              </h2>
              <p>
                Stage {roundResult.stage} result. Player health{" "}
                {roundResult.playerHealth} / CPU health {roundResult.cpuHealth}
              </p>
              <div className="buttonRow">
                {roundResult.winner === "player" ? (
                  <button type="button" className="primaryButton" onClick={continueCampaign}>
                    Continue
                  </button>
                ) : (
                  <button type="button" className="primaryButton" onClick={retryStage}>
                    Restart run
                  </button>
                )}
                <button
                  type="button"
                  className="secondaryButton"
                  onClick={() => setPhase("roster")}
                >
                  Roster
                </button>
              </div>
            </section>
          ) : null}

          {phase === "complete" && roundResult ? (
            <section className="resultPanel victory" aria-label="Campaign complete">
              <h2>Campaign complete</h2>
              <p>The final boss is defeated. Choose another fighter to run it again.</p>
              <div className="buttonRow">
                <button
                  type="button"
                  className="primaryButton"
                  onClick={() => {
                    const transition = getNewRunTransition();

                    setStage(transition.stage);
                    setPhase(transition.phase);
                    setRoundResult(undefined);
                  }}
                >
                  New run
                </button>
              </div>
            </section>
          ) : null}
        </div>
      )}
    </main>
  );
}
