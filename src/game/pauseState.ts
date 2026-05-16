export function getNextPausedState(isPaused: boolean): boolean {
  return !isPaused;
}

export function shouldAdvanceFightFrame(isPaused: boolean): boolean {
  return !isPaused;
}

export function shouldTogglePauseFromKey(key: string, isRepeat: boolean): boolean {
  return key.toLowerCase() === "p" && !isRepeat;
}
