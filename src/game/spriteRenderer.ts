import {
  getFighterAnimationSnapshot,
  getPseudoSpriteTransform,
} from "./fighterAnimation";
import type { FightState, FighterRuntime } from "./types";

interface DrawFighterSpriteOptions {
  context: CanvasRenderingContext2D;
  fighter: FighterRuntime;
  fightState: FightState;
  image?: HTMLImageElement;
  groundY: number;
  now: number;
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

export function drawFighterSprite({
  context,
  fighter,
  fightState,
  image,
  groundY,
  now,
}: DrawFighterSpriteOptions) {
  const animation = getFighterAnimationSnapshot(fighter, fightState, now);
  const transform = getPseudoSpriteTransform(animation, fighter, now);
  const baseCrouchScale = fighter.isCrouching ? 0.72 : 1;
  const width = fighter.width;
  const height = fighter.height * baseCrouchScale;
  const drawHeight = height * transform.scaleY;
  const drawWidth = width * transform.scaleX;
  const centerX = fighter.x + transform.offsetX;
  const footY = fighter.y + transform.offsetY;
  const left = -drawWidth / 2;
  const top = -drawHeight;

  context.save();
  context.fillStyle = "rgba(0, 0, 0, 0.35)";
  context.beginPath();
  context.ellipse(
    fighter.x,
    groundY + 8,
    width * (animation.state === "jump" ? 0.48 : 0.7),
    animation.state === "jump" ? 8 : 13,
    0,
    0,
    Math.PI * 2,
  );
  context.fill();

  context.translate(centerX, footY);
  context.rotate(transform.rotation);
  context.globalAlpha = transform.alpha;

  context.strokeStyle = fighter.isBlocking ? "#f8fbff" : fighter.accent;
  context.lineWidth = fighter.isBlocking ? 5 : 3;
  context.fillStyle = "rgba(255, 255, 255, 0.08)";
  roundRect(context, left - 8, top - 8, drawWidth + 16, drawHeight + 16, 16);
  context.fill();
  context.stroke();

  if (image?.complete && image.naturalWidth > 0) {
    const frameRatio = drawWidth / drawHeight;
    const imageRatio = image.naturalWidth / image.naturalHeight;
    let imageWidth = drawWidth;
    let imageHeight = drawHeight;

    if (imageRatio > frameRatio) {
      imageHeight = imageWidth / imageRatio;
    } else {
      imageWidth = imageHeight * imageRatio;
    }

    context.save();
    context.scale(fighter.facing, 1);
    context.drawImage(image, -imageWidth / 2, -imageHeight, imageWidth, imageHeight);
    context.restore();
  } else {
    const gradient = context.createLinearGradient(left, top, left + drawWidth, top + drawHeight);
    gradient.addColorStop(0, fighter.accent);
    gradient.addColorStop(1, "#f8fbff");
    context.fillStyle = gradient;
    roundRect(context, left, top, drawWidth, drawHeight, 14);
    context.fill();
    context.fillStyle = "rgba(3, 7, 15, 0.55)";
    context.fillRect(left + drawWidth * 0.24, top + drawHeight * 0.24, drawWidth * 0.52, 9);
  }

  if (transform.flashAlpha > 0) {
    context.globalAlpha = transform.flashAlpha;
    context.fillStyle = "#ffffff";
    roundRect(context, left, top, drawWidth, drawHeight, 14);
    context.fill();
    context.globalAlpha = transform.alpha;
  }

  if (fighter.activeAttack) {
    const attack = fighter.activeAttack;
    const progress =
      (now - attack.startedAt) / Math.max(1, attack.endsAt - attack.startedAt);
    const alpha = progress < 0.55 ? 0.36 : 0.18;
    const hitboxX = fighter.facing * (fighter.width * 0.35 + attack.range * 0.5);
    context.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    roundRect(
      context,
      hitboxX - attack.range * 0.5,
      top + drawHeight * 0.32,
      attack.range,
      34,
      17,
    );
    context.fill();
  }

  context.restore();
}
