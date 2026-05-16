import type { StageConfig, StagePresentation } from "./types";

export type StageRenderMode = "standard" | "boss";

export interface StageRenderLayer {
  x: number;
  y: number;
  width: number;
  height: number;
  alpha: number;
}

export function getStageRenderMode(stage: StageConfig): StageRenderMode {
  return stage.isBoss ? "boss" : "standard";
}

export function getStageRenderLayers(
  stage: StageConfig,
  now: number,
): StageRenderLayer[] {
  const mode = getStageRenderMode(stage);
  const drift = Number.isFinite(now) ? Math.sin(now * 0.00035) * 10 : 0;
  const layerCount = mode === "boss" ? 9 : 7;

  return Array.from({ length: layerCount }, (_, index) => ({
    x: 68 + index * 122 + drift * (index % 2 === 0 ? 1 : -0.45),
    y: 0,
    width: mode === "boss" ? 44 + (index % 3) * 8 : 38,
    height: 150 + ((index * 41 + stage.stage * 17) % (mode === "boss" ? 132 : 96)),
    alpha: mode === "boss" ? 0.82 : 0.72,
  }));
}

export function drawStageBackground(
  context: CanvasRenderingContext2D,
  presentation: StagePresentation,
  stage: StageConfig,
  arena: { width: number; height: number; groundY: number },
  now: number,
) {
  const mode = getStageRenderMode(stage);
  context.fillStyle = presentation.sky;
  context.fillRect(0, 0, arena.width, arena.height);

  const skyGradient = context.createLinearGradient(0, 0, 0, arena.height);
  skyGradient.addColorStop(0, mode === "boss" ? "rgba(214,108,255,0.16)" : "rgba(255,255,255,0.08)");
  skyGradient.addColorStop(0.56, "rgba(255,255,255,0.01)");
  skyGradient.addColorStop(1, "rgba(0,0,0,0.24)");
  context.fillStyle = skyGradient;
  context.fillRect(0, 0, arena.width, arena.height);

  for (const layer of getStageRenderLayers(stage, now)) {
    context.globalAlpha = layer.alpha;
    context.fillStyle = presentation.skyline;
    context.fillRect(layer.x, arena.groundY - layer.height, layer.width, layer.height);
  }

  context.globalAlpha = 1;
  if (mode === "boss") {
    context.strokeStyle = "rgba(245,185,66,0.22)";
    context.lineWidth = 2;
    for (let index = 0; index < 5; index += 1) {
      const y = 92 + index * 36 + Math.sin(now * 0.001 + index) * 2;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(arena.width, y);
      context.stroke();
    }
  }

  context.fillStyle = presentation.floor;
  context.fillRect(0, arena.groundY, arena.width, arena.height - arena.groundY);
  context.strokeStyle = presentation.accent;
  context.lineWidth = mode === "boss" ? 4 : 2;
  context.beginPath();
  context.moveTo(0, arena.groundY);
  context.lineTo(arena.width, arena.groundY);
  context.stroke();

  context.fillStyle = mode === "boss" ? "rgba(245,185,66,0.12)" : "rgba(255,255,255,0.06)";
  for (let index = 0; index < 16; index += 1) {
    const x = ((index * 84 + now * 0.018) % (arena.width + 120)) - 60;
    context.fillRect(x, arena.groundY + 30 + (index % 3) * 28, 46, 2);
  }
}
