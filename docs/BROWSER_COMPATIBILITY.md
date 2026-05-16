# Browser Compatibility

2D Fighter Lab uses Canvas 2D, file input, localStorage, pointer events, keyboard events, and optional Web Audio.

## Recommended QA Matrix

- Chrome or Edge desktop: primary keyboard, upload, storage, audio, and build smoke test.
- Firefox desktop: upload, canvas rendering, keyboard controls, localStorage persistence.
- Safari desktop: Web Audio unlock, localStorage persistence, upload normalization.
- Chrome Android: touch controls, quick taps, audio toggle, pause/restart.
- Safari iOS: touch controls, Web Audio unlock after user gesture, storage quota behavior.

## Feature Notes

- Canvas 2D is required for gameplay rendering.
- Web Audio is optional. If unavailable or blocked, the game remains playable with visual feedback.
- Audio starts from explicit user interaction and defaults muted.
- localStorage is required for MVP fighter persistence. If blocked or full, the current session may remain playable but saved rosters are not guaranteed after refresh.
- Pointer events are used for mobile controls. Older browsers without pointer events are not a target for the MVP.
- The app does not depend on remote Google Fonts or external game assets.

## Known Browser Risks

- Safari and iOS can require a direct tap before audio playback resumes.
- Mobile browsers may evict localStorage under storage pressure.
- Large uploaded images can be memory-heavy before normalization, even with size and pixel limits.
- Low-end mobile devices may need Perf Lite mode to reduce optional visual effects.
