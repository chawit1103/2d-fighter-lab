# Browser QA Checklist

Use this checklist before sharing a build or opening a future GitHub PR. Test with original or licensed fighter images only.

## Setup

- Run `pnpm install` if dependencies are not installed.
- Run `pnpm dev`.
- Open `http://localhost:3000`.
- Open `http://localhost:3000/health` and confirm the health payload returns `ok: true`.
- Clear browser storage when testing first-run behavior.

## Fighter Upload And Roster

- Open the roster with no saved fighters and confirm the empty guidance is visible.
- Upload PNG, JPEG, and WebP images under 4 MB.
- Confirm unsupported files are rejected with a clear error.
- Confirm oversized files are rejected with a clear error.
- Upload or add demo fighters until at least two roster entries exist.
- Confirm Start Fight is disabled or hidden until a fighter is selected and at least two fighters exist.
- Replace a fighter image and confirm the roster card updates.
- Delete a selected fighter and confirm selection state clears safely.
- Refresh the page and confirm saved fighters reload from local storage.
- Corrupt or clear local storage and confirm the app recovers without crashing.

## Desktop Keyboard Gameplay

- Start Stage 1 with two or more fighters.
- Move left/right with `A` / `D` and arrow keys.
- Jump with `W`, `ArrowUp`, and `I`.
- Crouch/block with `S` or `ArrowDown`.
- Attack with `J`, `K`, and `L`.
- Trigger a listed combo route and confirm combo feedback appears.
- Confirm health bars, timer, stage label, difficulty label, and combo feedback continue updating.
- Confirm hit sparks, floating damage text, and screen shake appear on impacts.

## Mobile Touch Gameplay

- Resize to a mobile viewport or test on a phone.
- Confirm touch controls are visible.
- Hold Left/Right and confirm movement continues while held.
- Hold Block and confirm crouch/block stays active while held.
- Quickly tap Jump, J, K, and L and confirm taps are not dropped.
- Confirm quick tap attacks fire once rather than repeating.
- Drag or cancel a touch interaction and confirm controls do not get stuck.

## Pause, Restart, And Exit

- Press `P` and confirm the fight pauses.
- Hold `P` and confirm pause does not rapidly flicker.
- Resume with `P` or the Resume button.
- Restart the current fight and confirm health/timer reset.
- Exit to roster and confirm the current run can be started again.

## QA Utilities

- Toggle Debug On in a local or QA build and confirm the FPS overlay updates without covering critical UI.
- Toggle Perf Lite and confirm optional hit effects are reduced while movement, combat, audio, pause, and campaign flow still work.
- Toggle Debug Off before final screenshots unless the preview is explicitly for diagnostics.

## Campaign And Boss Flow

- Win Stage 1 and click Continue. Confirm the next fight is Stage 2, not Stage 3.
- Continue through multiple wins and confirm stages advance by exactly one.
- Win Stage 14 and confirm Stage 15 starts as the final boss.
- Confirm the boss intro/warning is visible on Stage 15.
- Beat Stage 15 and confirm the campaign complete screen appears.
- Start a New Run and confirm the roster returns to Stage 1.
- Lose or draw a round and confirm the run resets or presents restart behavior at Stage 1.

## Storage And Refresh Behavior

- Upload fighters, refresh, and confirm fighters persist.
- Clear site data and confirm the roster starts empty without errors.
- Fill the roster near the 16 fighter limit and confirm extra files are rejected.
- Test with browser storage disabled or quota-constrained if available. Confirm a warning appears and the app remains playable for the session.

## Sound Fallback

- Toggle Sound On and confirm placeholder tones play if the browser allows audio.
- Test in a browser or mode where audio is blocked/unavailable and confirm the UI remains playable with visual feedback.

## Final Smoke Pass

- Run `pnpm lint`.
- Run `pnpm typecheck`.
- Run `pnpm test`.
- Run `pnpm qa:deploy`.
- Run `pnpm build`.
