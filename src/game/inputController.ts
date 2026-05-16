import type { AttackKind, ControlState } from "./types";

export function createEmptyControls(): ControlState {
  return {
    left: false,
    right: false,
    jump: false,
    crouch: false,
    block: false,
    light: false,
    heavy: false,
    special: false,
  };
}

export function getAttackFromControls(
  previous: ControlState,
  current: ControlState,
): AttackKind | undefined {
  if (current.light && !previous.light) {
    return "light";
  }

  if (current.heavy && !previous.heavy) {
    return "heavy";
  }

  if (current.special && !previous.special) {
    return "special";
  }

  return undefined;
}

export function updateControlByKey(
  controls: ControlState,
  key: string,
  isPressed: boolean,
): ControlState {
  const next = { ...controls };
  const normalizedKey = key.toLowerCase();
  let handled = false;

  if (normalizedKey === "arrowleft" || normalizedKey === "a") {
    next.left = isPressed;
    handled = true;
  }

  if (normalizedKey === "arrowright" || normalizedKey === "d") {
    next.right = isPressed;
    handled = true;
  }

  if (
    normalizedKey === "arrowup" ||
    normalizedKey === "w" ||
    normalizedKey === "i"
  ) {
    next.jump = isPressed;
    handled = true;
  }

  if (normalizedKey === "arrowdown" || normalizedKey === "s") {
    next.crouch = isPressed;
    next.block = isPressed;
    handled = true;
  }

  if (normalizedKey === "j") {
    next.light = isPressed;
    handled = true;
  }

  if (normalizedKey === "k") {
    next.heavy = isPressed;
    handled = true;
  }

  if (normalizedKey === "l") {
    next.special = isPressed;
    handled = true;
  }

  return handled ? next : controls;
}
