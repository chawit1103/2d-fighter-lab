import type { AttackKind, ControlState } from "./types";

export type TouchControlAction =
  | "left"
  | "right"
  | "jump"
  | "block"
  | "light"
  | "heavy"
  | "special";

export type TapControlAction = Extract<
  TouchControlAction,
  "jump" | "light" | "heavy" | "special"
>;

export interface QueuedTapControls {
  jump: boolean;
  light: boolean;
  heavy: boolean;
  special: boolean;
}

export function createEmptyQueuedTapControls(): QueuedTapControls {
  return {
    jump: false,
    light: false,
    heavy: false,
    special: false,
  };
}

export function isTapControlAction(action: TouchControlAction): action is TapControlAction {
  return (
    action === "jump" ||
    action === "light" ||
    action === "heavy" ||
    action === "special"
  );
}

export function queueTapControl(
  queuedControls: QueuedTapControls,
  action: TapControlAction,
): QueuedTapControls {
  return {
    ...queuedControls,
    [action]: true,
  };
}

export function consumeQueuedTapControls(
  controls: ControlState,
  queuedControls: QueuedTapControls,
): ControlState {
  return {
    ...controls,
    jump: controls.jump || queuedControls.jump,
    light: controls.light || queuedControls.light,
    heavy: controls.heavy || queuedControls.heavy,
    special: controls.special || queuedControls.special,
  };
}

export function getAttackFromQueuedTapControls(
  queuedControls: QueuedTapControls,
): AttackKind | undefined {
  if (queuedControls.light) {
    return "light";
  }

  if (queuedControls.heavy) {
    return "heavy";
  }

  if (queuedControls.special) {
    return "special";
  }

  return undefined;
}

export function applyTouchControl(
  controls: ControlState,
  action: TouchControlAction,
  pressed: boolean,
): ControlState {
  const next = { ...controls };

  if (action === "block") {
    next.block = pressed;
    next.crouch = pressed;
    return next;
  }

  next[action] = pressed;
  return next;
}

export function releaseTouchControls(controls: ControlState): ControlState {
  return {
    ...controls,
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
