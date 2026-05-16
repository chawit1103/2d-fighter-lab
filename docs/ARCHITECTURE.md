# Architecture

This MVP is a browser-only 2D fighting game built with Next.js, TypeScript, React, and Canvas. Uploaded fighter images are normalized into square billboard sprites and stored in local browser storage. There is no backend in the MVP.

## Modules

- `src/game/assetPersistence.ts`: localStorage persistence and uploaded-image normalization.
- `src/fighters/fighter-types.ts`: PR2 fighter profile type exports.
- `src/fighters/fighter-storage.ts`: storage abstraction facade over MVP localStorage helpers.
- `src/fighters/fighter-generator.ts`: fighter profile generation, CPU opponent selection, roster limits, replacement helpers.
- `src/fighters/fighter-upload.tsx`: upload UI.
- `src/fighters/fighter-roster.tsx`: roster cards, delete/replace actions, selection state, start gate.
- `src/fighters/fighter-selection-page.tsx`: PR2 upload + roster composition.
- `src/game/fighterFactory.ts`: demo/fallback fighter creation and runtime fighter setup.
- `src/game/fighterStyles.ts`: shared style definitions, stats, and move tuning.
- `src/game/inputController.ts`: keyboard/touch control state helpers.
- `src/game/comboDefinitions.ts`: style-specific combo route data.
- `src/game/comboEngine.ts`: combo input sequence matching, timing windows, cooldowns, and CPU combo selection.
- `src/game/comboSystem.ts`: compatibility exports for combo helpers.
- `src/game/combatSystem.ts`: attack startup, range checks, block/chip damage, stun, and knockback.
- `src/game/aiController.ts`: modular CPU AI states, style preferences, and stage-scaled decisions.
- `src/game/stageProgression.ts`: stages 1-15, final boss scaling, and difficulty curve.
- `src/game/stagePresentation.ts`: stage names and Canvas palette data.
- `src/game/animationTypes.ts`: fighter animation state and pseudo-sprite transform types.
- `src/game/fighterAnimation.ts`: combat-to-animation state mapping and lightweight transform math.
- `src/game/spriteRenderer.ts`: uploaded-image pseudo-sprite rendering for fighters.
- `src/game/stageRenderer.ts`: Canvas stage/background rendering and boss-stage visual mode.
- `src/game/audioTypes.ts`: audio event, music track, and preference types.
- `src/game/audioPreferences.ts`: persisted mute, SFX volume, and music volume preferences.
- `src/game/audioManager.ts`: browser-safe generated sound/music playback with cooldowns and silent fallback.
- `src/game/musicManager.ts`: menu/battle/boss/victory music track selection.
- `src/game/qaSettings.ts`: persisted local QA toggles for FPS overlay and mobile performance mode.
- `src/config/runtimeConfig.ts`: public-safe runtime deployment labels and debug-tool gating.
- `src/game/gameEngine.ts`: deterministic-ish fight loop state updates.
- `src/components/FightingGameApp.tsx`: roster, upload, fighter select, stage/result flow.
- `src/components/FightCanvas.tsx`: Canvas rendering, browser input capture, and round completion.
- `src/components/CrashFallback.tsx`: shared crash-safe fallback UI for runtime errors.
- `src/app/error.tsx` and `src/app/loading.tsx`: Next.js error/loading fallback screens.
- `src/app/health/route.ts`: public deployment health smoke endpoint.

## MVP Boundaries

- Single local player versus CPU only.
- Uploaded images are drawn with pseudo-sprite transforms rather than authored frame sprites.
- Uploads are limited to PNG, JPEG, and WebP files under 4 MB, then normalized before storage.
- Each uploaded fighter receives a generated display name, fighting style, base stats, and combo metadata.
- CPU opponent selection excludes the selected player fighter.
- Local browser storage is the only persistence layer.
- Stage 15 promotes the selected CPU opponent into a boss-style runtime fighter with enhanced health, defense, AI pressure, and intro text.
- Touch controls are included as a basic overlay, but keyboard remains the primary input.
- Hit/block/KO effects are stored as transient game state so Canvas rendering stays presentation-only.
- Pause and restart are local fight controls; they do not modify roster or campaign progress.
- Audio is generated with Web Audio oscillators, persists user preferences locally, and falls back silently if unsupported or blocked by browser autoplay rules.
- Debug and mobile performance controls are optional QA tools. Production builds disable debug tools by default unless explicitly enabled with a public environment flag.

## Extension Points

- Replace pseudo-sprite rendering with per-fighter sprite sheets while keeping `FighterAsset` and the animation-state API.
- Add movement-input combos, cancel windows, juggle limits, and air-only routes by expanding `ComboDefinition` and `registerComboInput`.
- Add stage backgrounds by extending `StageConfig`.
- Add richer arena visuals by extending `StagePresentation`.
- Add round settings, assists, supers, and animation states without changing upload/storage.
- Replace generated placeholder audio with original authored sound assets while keeping the audio event API.
