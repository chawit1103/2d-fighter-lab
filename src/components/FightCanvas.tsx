"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ARENA,
  createFightState,
  updateFightState,
} from "@/game/gameEngine";
import {
  createEmptyControls,
  getAttackFromControls,
  updateControlByKey,
} from "@/game/inputController";
import { getFightStatusText, getRoundResultTitle } from "@/game/fightUiState";
import { getComboDefinition, formatComboSequence } from "@/game/comboSystem";
import {
  EVENT_BANNER_DURATION_MS,
  getScreenShakeOffset,
} from "@/game/feedbackEffects";
import { getStyleDefinition } from "@/game/fighterStyles";
import { getStagePresentation } from "@/game/stagePresentation";
import { getStageConfig } from "@/game/stageProgression";
import { drawFighterSprite } from "@/game/spriteRenderer";
import { drawStageBackground } from "@/game/stageRenderer";
import { createAudioManager } from "@/game/audioManager";
import { runtimeConfig } from "@/config/runtimeConfig";
import {
  loadAudioPreferences,
  saveAudioPreferences,
  updateAudioPreferences,
} from "@/game/audioPreferences";
import { getMusicTrackForFight, getRestartMusicTrack } from "@/game/musicManager";
import {
  formatFps,
  getPerformanceRenderOptions,
  loadQaSettings,
  saveQaSettings,
  updateQaSettings,
} from "@/game/qaSettings";
import {
  getNextPausedState,
  shouldAdvanceFightFrame,
  shouldTogglePauseFromKey,
} from "@/game/pauseState";
import {
  getSoundSupportStatus,
  getSoundEventForEffect,
} from "@/game/soundEffects";
import {
  applyTouchControl,
  consumeQueuedTapControls,
  createEmptyQueuedTapControls,
  getAttackFromQueuedTapControls,
  isTapControlAction,
  queueTapControl,
  releaseTouchControls,
} from "@/game/touchControls";
import type {
  ControlState,
  FightState,
  FighterAsset,
  RoundResult,
  StagePresentation,
  VisualEffect,
} from "@/game/types";
import type { AudioManager } from "@/game/audioManager";
import type { AudioPreferences } from "@/game/audioTypes";
import type { QaSettings } from "@/game/qaSettings";
import type { TouchControlAction } from "@/game/touchControls";

interface FightCanvasProps {
  player: FighterAsset;
  opponent: FighterAsset;
  stage: number;
  onRoundComplete: (result: RoundResult) => void;
  onExit: () => void;
}

interface RenderFightOptions {
  reducedEffects: boolean;
}

function loadCanvasImage(
  cache: Map<string, HTMLImageElement>,
  id: string,
  src?: string,
): HTMLImageElement | undefined {
  if (!src || typeof Image === "undefined") {
    return undefined;
  }

  const cached = cache.get(id);

  if (cached) {
    return cached;
  }

  const image = new Image();
  image.src = src;
  cache.set(id, image);
  return image;
}

function drawHealthBar(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  label: string,
  health: number,
  maxHealth: number,
  accent: string,
  align: "left" | "right",
) {
  const ratio = Math.max(0, health / maxHealth);
  const lowHealth = ratio <= 0.25;
  const barAccent = lowHealth ? "#ff6b5f" : accent;
  context.fillStyle = "rgba(4, 8, 16, 0.82)";
  roundRect(context, x, y, width, 30, 6);
  context.fill();
  context.strokeStyle = "rgba(255, 255, 255, 0.28)";
  context.stroke();
  context.fillStyle = "rgba(255, 255, 255, 0.08)";
  const innerWidth = width - 8;
  context.fillRect(x + 4, y + 4, innerWidth, 22);
  context.fillStyle = barAccent;
  const fillWidth = Math.round(innerWidth * ratio);
  context.fillRect(
    align === "left" ? x + 4 : x + width - 4 - fillWidth,
    y + 4,
    fillWidth,
    22,
  );
  context.fillStyle = "#f8fbff";
  context.font = "700 13px Arial";
  context.textAlign = align;
  context.fillText(label, align === "left" ? x : x + width, y - 8);
  context.font = "800 12px Arial";
  context.fillText(
    `${health}/${maxHealth}`,
    align === "left" ? x + 10 : x + width - 10,
    y + 21,
  );
}

function roundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function renderFight(
  context: CanvasRenderingContext2D,
  state: FightState,
  imageCache: Map<string, HTMLImageElement>,
  presentation: StagePresentation,
  paused: boolean,
  now: number,
  options: RenderFightOptions,
) {
  context.clearRect(0, 0, ARENA.width, ARENA.height);

  const shake = options.reducedEffects ? { x: 0, y: 0 } : getScreenShakeOffset(state.effects, now);

  context.save();
  context.translate(shake.x, shake.y);

  drawStageBackground(context, presentation, state.stage, ARENA, now);

  drawHealthBar(
    context,
    46,
    42,
    330,
    state.player.name,
    state.player.health,
    state.player.maxHealth,
    state.player.accent,
    "left",
  );
  drawHealthBar(
    context,
    ARENA.width - 376,
    42,
    330,
    state.cpu.name,
    state.cpu.health,
    state.cpu.maxHealth,
    state.cpu.accent,
    "right",
  );

  context.fillStyle = "rgba(4, 8, 16, 0.86)";
  roundRect(context, ARENA.width / 2 - 54, 26, 108, 54, 10);
  context.fill();
  context.fillStyle = "#f8fbff";
  context.font = "800 28px Arial";
  context.textAlign = "center";
  context.fillText(String(Math.ceil(state.timeRemainingMs / 1000)), ARENA.width / 2, 61);

  context.font = "700 14px Arial";
  context.fillStyle = "rgba(248, 251, 255, 0.82)";
  context.fillText(
    `Stage ${state.stage.stage}: ${presentation.name} / ${state.stage.difficultyLabel} ${state.stage.difficultyScore}/10`,
    ARENA.width / 2,
    100,
  );

  if (state.stage.isBoss) {
    context.fillStyle = "rgba(245, 185, 66, 0.95)";
    context.font = "900 14px Arial";
    context.fillText("FINAL BOSS", ARENA.width / 2, 122);
  }

  const playerImage = loadCanvasImage(
    imageCache,
    state.player.assetId,
    state.player.imageDataUrl,
  );
  const cpuImage = loadCanvasImage(imageCache, state.cpu.assetId, state.cpu.imageDataUrl);

  const fighters = [state.player, state.cpu].sort((a, b) => a.y - b.y);
  fighters.forEach((fighter) => {
    drawFighterSprite({
      context,
      fighter,
      fightState: state,
      image: fighter.side === "player" ? playerImage : cpuImage,
      groundY: ARENA.groundY,
      now,
    });
  });

  if (!options.reducedEffects) {
    state.effects.forEach((effect) => drawVisualEffect(context, effect, now));
  }

  if (
    state.lastEventText &&
    state.lastEventAt &&
    now - state.lastEventAt < EVENT_BANNER_DURATION_MS
  ) {
    context.fillStyle = "rgba(4, 8, 16, 0.72)";
    roundRect(context, ARENA.width / 2 - 210, 124, 420, 48, 12);
    context.fill();
    context.fillStyle = "#f8fbff";
    context.font = "800 18px Arial";
    context.textAlign = "center";
    context.fillText(state.lastEventText, ARENA.width / 2, 155);
  }

  if (state.status !== "fighting") {
    context.fillStyle = "rgba(3, 6, 12, 0.55)";
    context.fillRect(0, 0, ARENA.width, ARENA.height);
    context.fillStyle = "#f8fbff";
    context.font = "900 42px Arial";
    context.textAlign = "center";
    context.fillText(state.roundMessage, ARENA.width / 2, 238);
    context.font = "700 18px Arial";
    const message =
      state.status === "roundOver"
        ? getRoundResultTitle(state.winner)
        : state.stage.isBoss
          ? "Boss intro: stronger health, defense, and combo pressure"
          : "Ready up. First to empty the opponent health bar wins.";
    context.fillText(message, ARENA.width / 2, 278);
  }

  if (paused) {
    context.fillStyle = "rgba(3, 6, 12, 0.58)";
    context.fillRect(0, 0, ARENA.width, ARENA.height);
    context.fillStyle = "#f8fbff";
    context.font = "900 40px Arial";
    context.textAlign = "center";
    context.fillText("Paused", ARENA.width / 2, 250);
    context.font = "700 16px Arial";
    context.fillText("Press P to resume", ARENA.width / 2, 286);
  }

  context.restore();
}

function drawVisualEffect(
  context: CanvasRenderingContext2D,
  effect: VisualEffect,
  now: number = getCurrentTime(),
) {
  const age = now - effect.createdAt;
  const progress = Math.max(0, Math.min(1, age / effect.durationMs));
  const alpha = 1 - progress;
  const radius = effect.kind === "ko" ? 44 + progress * 22 : 16 + progress * 26;
  const floatY = effect.kind === "ko" ? 0 : progress * 34;

  context.save();
  context.globalAlpha = alpha;
  context.strokeStyle = effect.accent;
  context.lineWidth = effect.kind === "block" ? 4 : 5;
  context.beginPath();
  context.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
  context.stroke();

  if (effect.kind !== "block") {
    context.fillStyle = effect.accent;
    for (let index = 0; index < 8; index += 1) {
      const angle = (Math.PI * 2 * index) / 8;
      const distance = radius * 0.8;
      context.fillRect(
        effect.x + Math.cos(angle) * distance - 3,
        effect.y + Math.sin(angle) * distance - 3,
        6,
        6,
      );
    }
  }

  if (effect.label) {
    context.fillStyle = effect.kind === "block" ? "#f8fbff" : effect.accent;
    context.font = effect.kind === "ko" ? "900 28px Arial" : "900 18px Arial";
    context.textAlign = "center";
    context.fillText(effect.label, effect.x, effect.y - radius - 10 - floatY);
  }

  if (effect.comboName) {
    context.fillStyle = "#f8fbff";
    context.font = "800 13px Arial";
    context.textAlign = "center";
    context.fillText(effect.comboName, effect.x, effect.y - radius + 10 - floatY);
  }

  context.restore();
}

function getCurrentTime(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

function playNewEffectSounds(
  effects: VisualEffect[],
  playedEffectIds: Set<string>,
  audioManager: AudioManager | undefined,
) {
  if (!audioManager) {
    return;
  }

  for (const effect of effects) {
    if (playedEffectIds.has(effect.id)) {
      continue;
    }

    playedEffectIds.add(effect.id);
    const soundEvent = getSoundEventForEffect(effect);

    if (soundEvent) {
      audioManager.playEffect(soundEvent);
    }
  }
}

export function FightCanvas({
  player,
  opponent,
  stage,
  onRoundComplete,
  onExit,
}: FightCanvasProps) {
  const stageConfig = useMemo(() => getStageConfig(stage), [stage]);
  const stagePresentation = useMemo(() => getStagePresentation(stage), [stage]);
  const [snapshot, setSnapshot] = useState<FightState>(() =>
    createFightState(player, opponent, stageConfig, getCurrentTime()),
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<FightState>(snapshot);
  const controlsRef = useRef<ControlState>(createEmptyControls());
  const previousControlsRef = useRef<ControlState>(createEmptyControls());
  const queuedTapControlsRef = useRef(createEmptyQueuedTapControls());
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const frameRef = useRef<number | undefined>(undefined);
  const snapshotFrameRef = useRef(0);
  const completedRef = useRef(false);
  const completionTimeoutRef = useRef<number | undefined>(undefined);
  const playedEffectIdsRef = useRef<Set<string>>(new Set());
  const audioManagerRef = useRef<AudioManager | undefined>(undefined);
  const [isPaused, setIsPaused] = useState(false);
  const [audioPreferences, setAudioPreferences] = useState<AudioPreferences>(() =>
    loadAudioPreferences(),
  );
  const audioPreferencesRef = useRef(audioPreferences);
  const [soundWarning, setSoundWarning] = useState<string>();
  const [qaSettings, setQaSettings] = useState<QaSettings>(() => loadQaSettings());
  const [fpsLabel, setFpsLabel] = useState("0 FPS");
  const bossIntroPlayedStageRef = useRef<number | undefined>(undefined);
  const fpsFrameCountRef = useRef(0);
  const fpsWindowStartRef = useRef<number | undefined>(undefined);
  const playerStyle = getStyleDefinition(player.styleId);
  const playerCombo = getComboDefinition(player.styleId);
  const performanceOptions = useMemo(
    () => getPerformanceRenderOptions(qaSettings),
    [qaSettings],
  );

  const syncMusicForFightState = useCallback((state: FightState) => {
    audioManagerRef.current?.setMusicTrack(
      getMusicTrackForFight(stageConfig, state.status, state.winner),
    );
  }, [stageConfig]);

  const clearRoundCompletionTimeout = useCallback(() => {
    if (completionTimeoutRef.current !== undefined) {
      window.clearTimeout(completionTimeoutRef.current);
      completionTimeoutRef.current = undefined;
    }
  }, []);

  const resetRound = useCallback(() => {
    const now = getCurrentTime();
    const initialState = createFightState(player, opponent, stageConfig, now);
    clearRoundCompletionTimeout();
    controlsRef.current = createEmptyControls();
    previousControlsRef.current = createEmptyControls();
    queuedTapControlsRef.current = createEmptyQueuedTapControls();
    completedRef.current = false;
    playedEffectIdsRef.current = new Set();
    snapshotFrameRef.current = 0;
    stateRef.current = initialState;
    audioManagerRef.current?.setMusicTrack(getRestartMusicTrack(stageConfig));
    setIsPaused(false);
    setSnapshot(initialState);
  }, [clearRoundCompletionTimeout, opponent, player, stageConfig]);

  const handleExit = useCallback(() => {
    clearRoundCompletionTimeout();
    onExit();
  }, [clearRoundCompletionTimeout, onExit]);

  const togglePause = useCallback(() => {
    audioManagerRef.current?.playEffect("menuSelect");
    setIsPaused((current) => getNextPausedState(current));
  }, []);

  const toggleAudio = useCallback(() => {
    const support = getSoundSupportStatus();

    if (!support.supported) {
      const nextPreferences = updateAudioPreferences(audioPreferencesRef.current, {
        muted: true,
      });

      audioPreferencesRef.current = nextPreferences;
      setAudioPreferences(nextPreferences);
      setSoundWarning(support.message);
      return;
    }

    setSoundWarning(undefined);

    const nextPreferences = updateAudioPreferences(audioPreferencesRef.current, {
      muted: !audioPreferencesRef.current.muted,
    });

    if (nextPreferences.muted) {
      audioManagerRef.current?.playEffect("menuSelect");
      audioPreferencesRef.current = nextPreferences;
      audioManagerRef.current?.setMusicTrack(
        getMusicTrackForFight(stageConfig, stateRef.current.status, stateRef.current.winner),
      );
    } else {
      audioPreferencesRef.current = nextPreferences;
      audioManagerRef.current?.unlock();
      audioManagerRef.current?.playEffect("menuSelect");
      syncMusicForFightState(stateRef.current);
    }

    setAudioPreferences(nextPreferences);
  }, [stageConfig, syncMusicForFightState]);

  const toggleDebugOverlay = useCallback(() => {
    setQaSettings((current) =>
      updateQaSettings(current, { debugOverlay: !current.debugOverlay }),
    );
  }, []);

  const togglePerformanceMode = useCallback(() => {
    setQaSettings((current) =>
      updateQaSettings(current, {
        mobilePerformanceMode: !current.mobilePerformanceMode,
      }),
    );
  }, []);

  const setTouchControl = useCallback((action: TouchControlAction, pressed: boolean) => {
    controlsRef.current = applyTouchControl(controlsRef.current, action, pressed);

    if (pressed && isTapControlAction(action)) {
      queuedTapControlsRef.current = queueTapControl(
        queuedTapControlsRef.current,
        action,
      );
    }
  }, []);

  const releaseTouchInput = useCallback(() => {
    controlsRef.current = releaseTouchControls(controlsRef.current);
    previousControlsRef.current = createEmptyControls();
    queuedTapControlsRef.current = createEmptyQueuedTapControls();
  }, []);

  useEffect(() => {
    audioPreferencesRef.current = audioPreferences;
    saveAudioPreferences(audioPreferences);
    audioManagerRef.current?.setMusicTrack(
      getMusicTrackForFight(stageConfig, stateRef.current.status, stateRef.current.winner),
    );
  }, [audioPreferences, stageConfig]);

  useEffect(() => {
    saveQaSettings(qaSettings);
  }, [qaSettings]);

  useEffect(() => {
    const audioManager = createAudioManager({
      getPreferences: () => audioPreferencesRef.current,
      getSupportStatus: getSoundSupportStatus,
      onWarning: setSoundWarning,
    });

    audioManagerRef.current = audioManager;
    audioManager.setMusicTrack(
      getMusicTrackForFight(stageConfig, stateRef.current.status, stateRef.current.winner),
    );

    return () => {
      audioManager.dispose();
      audioManagerRef.current = undefined;
    };
  }, [stageConfig]);

  useEffect(() => {
    if (bossIntroPlayedStageRef.current !== stage) {
      bossIntroPlayedStageRef.current = undefined;
    }

    if (
      stageConfig.isBoss &&
      !audioPreferences.muted &&
      bossIntroPlayedStageRef.current !== stage
    ) {
      audioManagerRef.current?.playEffect("bossIntro");
      bossIntroPlayedStageRef.current = stage;
    }
  }, [audioPreferences.muted, stage, stageConfig.isBoss]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "p") {
        event.preventDefault();

        if (shouldTogglePauseFromKey(event.key, event.repeat)) {
          togglePause();
        }

        return;
      }

      const next = updateControlByKey(controlsRef.current, event.key, true);

      if (next !== controlsRef.current) {
        event.preventDefault();
      }

      controlsRef.current = next;
    }

    function handleKeyUp(event: KeyboardEvent) {
      controlsRef.current = updateControlByKey(controlsRef.current, event.key, false);
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [togglePause]);

  useEffect(() => {
    return () => clearRoundCompletionTimeout();
  }, [clearRoundCompletionTimeout]);

  useEffect(() => {
    let lastFrame = performance.now();

    function frame(now: number) {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context) {
        frameRef.current = requestAnimationFrame(frame);
        return;
      }

      const currentState = stateRef.current;

      if (!shouldAdvanceFightFrame(isPaused)) {
        lastFrame = now;
        queuedTapControlsRef.current = createEmptyQueuedTapControls();
        renderFight(
          context,
          currentState,
          imageCacheRef.current,
          stagePresentation,
          true,
          now,
          performanceOptions,
        );
        frameRef.current = requestAnimationFrame(frame);
        return;
      }

      const queuedTapControls = queuedTapControlsRef.current;
      queuedTapControlsRef.current = createEmptyQueuedTapControls();
      const controls = consumeQueuedTapControls(controlsRef.current, queuedTapControls);
      const attack =
        getAttackFromQueuedTapControls(queuedTapControls) ??
        getAttackFromControls(previousControlsRef.current, controls);
      previousControlsRef.current = { ...controls };
      const nextState = updateFightState(
        currentState,
        { controls, attack },
        now,
        now - lastFrame,
      );

      if (currentState.player.isGrounded && !nextState.player.isGrounded) {
        audioManagerRef.current?.playEffect("jump");
      }

      stateRef.current = nextState;
      lastFrame = now;
      renderFight(
        context,
        nextState,
        imageCacheRef.current,
        stagePresentation,
        false,
        now,
        performanceOptions,
      );
      playNewEffectSounds(
        nextState.effects,
        playedEffectIdsRef.current,
        audioManagerRef.current,
      );

      snapshotFrameRef.current += 1;
      fpsFrameCountRef.current += 1;

      if (runtimeConfig.debugToolsEnabled && qaSettings.debugOverlay) {
        const windowStart = fpsWindowStartRef.current ?? now;
        fpsWindowStartRef.current = windowStart;

        if (now - windowStart >= 1_000) {
          setFpsLabel(formatFps(fpsFrameCountRef.current, now - windowStart));
          fpsFrameCountRef.current = 0;
          fpsWindowStartRef.current = now;
        }
      } else {
        fpsFrameCountRef.current = 0;
        fpsWindowStartRef.current = undefined;
      }

      if (snapshotFrameRef.current % performanceOptions.snapshotIntervalFrames === 0) {
        setSnapshot(nextState);
      }

      if (nextState.status === "roundOver" && nextState.winner && !completedRef.current) {
        completedRef.current = true;
        audioManagerRef.current?.playEffect("ko");
        audioManagerRef.current?.playEffect(
          nextState.winner === "player" ? "victory" : "defeat",
        );
        if (nextState.winner === "player") {
          audioManagerRef.current?.setMusicTrack("victory");
        } else {
          audioManagerRef.current?.stopMusic();
        }
        setSnapshot(nextState);
        completionTimeoutRef.current = window.setTimeout(() => {
          completionTimeoutRef.current = undefined;
          onRoundComplete({
            winner: nextState.winner ?? "draw",
            playerHealth: nextState.player.health,
            cpuHealth: nextState.cpu.health,
            stage,
          });
        }, 700);
      }

      frameRef.current = requestAnimationFrame(frame);
    }

    frameRef.current = requestAnimationFrame(frame);

    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [isPaused, onRoundComplete, performanceOptions, qaSettings.debugOverlay, stage, stagePresentation]);

  return (
    <section className="fightShell" aria-label="Fight screen">
      <div className="fightHeader">
        <div>
          <h2>{stageConfig.isBoss ? "Final Boss Battle" : `Stage ${stage}`}</h2>
          <p>
            {stagePresentation.name} / {stageConfig.difficultyLabel}{" "}
            {stageConfig.difficultyScore}/10 / {playerStyle.label} combo:{" "}
            {formatComboSequence(playerCombo)}
          </p>
          {stageConfig.isBoss ? (
            <p className="bossText">Final boss: higher health, stronger defense, and sharper combo pressure.</p>
          ) : null}
        </div>
        <div className="fightActions">
          <button type="button" className="secondaryButton" onClick={togglePause}>
            {isPaused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            className="secondaryButton"
            onClick={toggleAudio}
            aria-pressed={!audioPreferences.muted}
          >
            Audio {audioPreferences.muted ? "Off" : "On"}
          </button>
          {runtimeConfig.debugToolsEnabled ? (
            <>
              <button
                type="button"
                className="secondaryButton"
                onClick={toggleDebugOverlay}
                aria-pressed={qaSettings.debugOverlay}
              >
                Debug {qaSettings.debugOverlay ? "On" : "Off"}
              </button>
              <button
                type="button"
                className="secondaryButton"
                onClick={togglePerformanceMode}
                aria-pressed={qaSettings.mobilePerformanceMode}
              >
                Perf {qaSettings.mobilePerformanceMode ? "Lite" : "Full"}
              </button>
            </>
          ) : null}
          <label className="audioSlider">
            SFX
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audioPreferences.soundVolume}
              onChange={(event) => {
                const soundVolume = Number(event.target.value);
                setAudioPreferences((current) =>
                  updateAudioPreferences(current, { soundVolume }),
                );
              }}
            />
          </label>
          <label className="audioSlider">
            Music
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={audioPreferences.musicVolume}
              onChange={(event) => {
                const musicVolume = Number(event.target.value);
                setAudioPreferences((current) =>
                  updateAudioPreferences(current, { musicVolume }),
                );
              }}
            />
          </label>
          <button type="button" className="secondaryButton" onClick={() => {
            audioManagerRef.current?.playEffect("menuSelect");
            resetRound();
          }}>
            Restart
          </button>
          <button type="button" className="secondaryButton" onClick={() => {
            audioManagerRef.current?.playEffect("menuSelect");
            handleExit();
          }}>
            Exit
          </button>
        </div>
      </div>

      <div className="canvasWrap">
        <canvas
          ref={canvasRef}
          width={ARENA.width}
          height={ARENA.height}
          aria-label="2D fighting game canvas"
        />
        {runtimeConfig.debugToolsEnabled && qaSettings.debugOverlay ? (
          <div className="debugOverlay" aria-label="Debug overlay">
            <span>{fpsLabel}</span>
            <span>{qaSettings.mobilePerformanceMode ? "Mobile performance" : "Full effects"}</span>
            <span>
              Stage {stage} / {stageConfig.difficultyScore}/10
            </span>
          </div>
        ) : null}
      </div>

      <div className="fightStatus" aria-live="polite">
        <span>{getFightStatusText(snapshot, isPaused)}</span>
        <span>
          Player {snapshot.player.health} / CPU {snapshot.cpu.health}
        </span>
        <span>{soundWarning ?? "Move A/D, jump W, block S, attacks J/K/L, pause P"}</span>
      </div>

      <div className="touchControls" aria-label="Touch controls">
        <div className="touchCluster">
          <button
            type="button"
            onPointerDown={() => setTouchControl("left", true)}
            onPointerUp={() => setTouchControl("left", false)}
            onPointerLeave={() => setTouchControl("left", false)}
            onPointerCancel={releaseTouchInput}
          >
            Left
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchControl("right", true)}
            onPointerUp={() => setTouchControl("right", false)}
            onPointerLeave={() => setTouchControl("right", false)}
            onPointerCancel={releaseTouchInput}
          >
            Right
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchControl("jump", true)}
            onPointerUp={() => setTouchControl("jump", false)}
            onPointerLeave={() => setTouchControl("jump", false)}
            onPointerCancel={releaseTouchInput}
          >
            Jump
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchControl("block", true)}
            onPointerUp={() => setTouchControl("block", false)}
            onPointerLeave={() => setTouchControl("block", false)}
            onPointerCancel={releaseTouchInput}
          >
            Block
          </button>
        </div>
        <div className="touchCluster attackCluster">
          <button
            type="button"
            onPointerDown={() => setTouchControl("light", true)}
            onPointerUp={() => setTouchControl("light", false)}
            onPointerLeave={() => setTouchControl("light", false)}
            onPointerCancel={releaseTouchInput}
          >
            J
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchControl("heavy", true)}
            onPointerUp={() => setTouchControl("heavy", false)}
            onPointerLeave={() => setTouchControl("heavy", false)}
            onPointerCancel={releaseTouchInput}
          >
            K
          </button>
          <button
            type="button"
            onPointerDown={() => setTouchControl("special", true)}
            onPointerUp={() => setTouchControl("special", false)}
            onPointerLeave={() => setTouchControl("special", false)}
            onPointerCancel={releaseTouchInput}
          >
            L
          </button>
        </div>
      </div>
    </section>
  );
}
