# 2D Fighter Lab

A browser-based 2D fighting game MVP inspired by classic arcade fighting structure, using original mechanics and user-uploaded fighter images. It does not include Street Fighter characters, names, moves, UI, audio, or assets.

## What Is Implemented

- Upload and locally store up to 16 fighter images.
- Normalize uploaded images into square billboard sprites for Canvas rendering.
- Reject unsupported, oversized, or unsafe image uploads before persistence.
- Generate a fighter profile for each upload with display name, fighting style, base stats, and combo metadata.
- Delete or replace uploaded fighters from the roster.
- Select one player fighter from the roster.
- CPU randomly selects opponents from the remaining fighters.
- Stage progression from stage 1 through stage 15.
- Stage 15 boss battle with enhanced health, stronger defense, stronger AI, unique intro text, and boss-style move tuning.
- Canvas fight screen with health bars, timer, movement, jump, crouch/block, light/heavy/special attacks, hit detection, block damage reduction, knockback, and win/loss results.
- Style-specific combo engine with timing windows, combo cooldowns, enhanced damage, and combo feedback text.
- Stage-scaled CPU difficulty for reaction time, blocking, aggression, special usage, movement pressure, attack selection, and imperfect combo attempts.
- Named arena palettes plus hit flash, block sparks, floating damage text, KO effects, and screen shake on heavier impacts.
- Pseudo-sprite animation for uploaded single-image fighters, including idle bob, walk sway, attack lunge, hit flash, block pose, victory pose, and defeat/KO pose.
- Stage transition banners, boss intro presentation, and clearer victory/defeat overlays.
- Pause, restart, exit, mute, SFX volume, music volume, and optional placeholder audio controls on the fight screen.
- Basic mobile touch controls for movement, block, jump, and attacks.
- Production-safe runtime config, `/health` deploy smoke endpoint, runtime error fallback UI, loading screen, and optional QA debug controls.

## Local Development

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

## Testing And Build

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm qa:deploy
pnpm build
```

## Playing

1. Upload up to 16 PNG, JPEG, or WebP fighter images under 4 MB each, or use the demo roster.
2. Delete or replace roster entries as needed.
3. Select your player fighter.
4. Start stage 1. At least 2 fighters are required because the CPU opponent is chosen from the remaining roster.
5. Defeat each CPU opponent and continue through stage 15.
6. Beat the final boss to complete the run. Losing or drawing resets the run to stage 1.

## Upload Rules

- Supported formats: PNG, JPEG, and WebP.
- Maximum file size: 4 MB per image.
- Maximum decoded image size: 12,000,000 pixels.
- Uploaded images are normalized to 384 x 384 WebP billboard sprites.
- Saved image data is capped before local persistence.
- Unsafe or malformed saved fighter records are skipped on reload.
- Only upload images you own or have permission to use.

## Controls

- Move left/right: `ArrowLeft` / `ArrowRight` or `A` / `D`
- Jump: `ArrowUp`, `W`, or `I`
- Crouch/block: `ArrowDown` or `S`
- Light attack: `J`
- Heavy attack: `K`
- Special attack: `L`
- Pause/resume: `P`

Each fighting style has a primary combo route shown on its roster card. Combos use the same attack buttons and must be entered inside the style timing window.

## Mobile Controls

On smaller screens, the fight screen shows touch controls:

- Left / Right: move
- Jump: jump
- Block: crouch and block
- J / K / L: light, heavy, and special attacks

Keyboard controls remain active on desktop.

## Fighter Styles And Example Combos

- Boxer: fast short-range chains. `J J K` = Rapid Cross, `J K L` = Body Break.
- Kickboxer: medium-range heavy links. `K K L` = Rising Kick, `J K K` = Roundhouse Chain.
- Grappler: slower but stronger routes. `K L` = Power Grab, `J K L` = Heavy Slam.
- Ninja: fast movement and longer chains. `J J J L` = Shadow Rush, `J K J L` = Air Cutter.
- Balanced: reliable all-around routes. `J J K` = Clean Combo, `J K L` = Focus Strike.

## Combat Rules

- Light attacks start quickly, deal lower damage, and have shorter reach.
- Heavy attacks recover slower, but hit harder and knock the opponent back farther.
- Special attacks have the longest cooldown and the strongest basic damage profile.
- Combo finishers use the final attack button in the sequence, add damage/stun tuning, and then enter a combo cooldown.
- Hold crouch/block while facing the attacker to reduce incoming damage.
- A round ends when either fighter reaches 0 health or when the timer reaches 0.
- If the timer expires, the fighter with more remaining health wins; equal health is a draw.
- Attack damage is resolved once per active attack, so holding an attack key does not repeatedly damage the same opponent.
- CPU fighters can attempt combos, but combo probability is capped so it is not perfect.
- Heavy, special, and combo impacts add short screen shake and floating damage text. Blocked hits show block feedback and reduced shake.

## Animation System

Uploaded fighters are still single images, so the game uses a pseudo-sprite animation layer instead of authored sprite sheets. The renderer keeps the original image visible while applying lightweight canvas transforms for idle, walk, jump, crouch, block, light/heavy/special attack, combo attack, hit stun, knockdown, victory, and defeat states.

Current limitations:

- There are no frame-by-frame character sprite sheets yet.
- The same uploaded image is transformed for every state.
- Attack timing is synced to the existing combat startup/recovery windows, but there are no per-limb animation frames.
- Future sprite-sheet support should preserve the current animation-state API and swap the renderer implementation per fighter asset.

## CPU And Stage Scaling

- CPU state choices include idle, approach, retreat, attack, block, combo attempt, punish, and recovery.
- Boxer opponents press into close range.
- Kickboxer opponents prefer medium range and heavier links.
- Grappler opponents close distance and threaten stronger hits.
- Ninja opponents move more and attempt longer combo routes.
- Balanced opponents mix pressure, blocking, and basic attacks.
- Higher stages react faster and increase blocking, aggression, movement pressure, special usage, and combo attempts.
- Stage 15 uses the boss style with higher health, reduced incoming damage, a unique warning, and strong but capped combo pressure.

## Campaign Rules

- The run starts at Stage 1.
- A player win advances exactly one stage.
- Stage 15 is the final boss battle.
- Clearing Stage 15 shows the campaign complete screen.
- Losing or drawing resets the run to Stage 1.

## Sound Hooks

The fight screen includes an optional generated-audio system with:

- Sound effects for light hit, heavy hit, special hit, combo, block, jump, KO, victory, defeat, menu/select, and boss intro.
- Generated placeholder music for normal battle, boss battle, and victory states.
- Persisted mute, SFX volume, and music volume preferences in browser localStorage.
- Cooldowns to prevent repeated sound spam.

No copyrighted audio files are included. Browser autoplay rules still apply, so audio starts only after browser-approved interaction and falls back silently if Web Audio is unavailable or blocked. Mobile browsers may require an explicit tap before audio can play; the game remains playable with visual feedback.

## QA And Performance Utilities

Local and QA builds can expose fight-screen Debug and Perf controls:

- Debug shows a lightweight FPS/status overlay that updates about once per second.
- Perf Lite reduces optional canvas impact effects and lowers React snapshot update frequency while leaving combat simulation unchanged.
- Production builds disable debug tools by default unless `NEXT_PUBLIC_ENABLE_DEBUG_TOOLS=true` is set.

The app includes runtime error and loading fallback screens so a browser crash path presents recovery guidance instead of a blank screen.

## Deployment Notes

This is a client-side MVP with no backend. Vercel is the recommended first hosting target for the current Next.js stack; Netlify is also viable with Next.js support enabled. Complete the browser QA checklist before deployment because canvas rendering, mobile pointer input, file upload, local storage, and browser audio policies need real-browser verification.

Public deployment configuration:

- `NEXT_PUBLIC_APP_ENV`: `local`, `preview`, or `production`.
- `NEXT_PUBLIC_DEPLOY_TARGET`: public host label such as `vercel`.
- `NEXT_PUBLIC_BUILD_LABEL`: public build identifier.
- `NEXT_PUBLIC_ENABLE_DEBUG_TOOLS`: opt-in debug controls for production previews.

Use `pnpm qa:deploy` for the lightweight deployment health check and `/health` for hosted smoke checks.

## Architecture And Roadmap

- [Architecture](docs/ARCHITECTURE.md)
- [Staged roadmap](docs/ROADMAP.md)
- [Browser QA checklist](docs/BROWSER_QA_CHECKLIST.md)
- [Production QA](docs/PRODUCTION_QA.md)
- [Browser compatibility](docs/BROWSER_COMPATIBILITY.md)
- [Deployment readiness](docs/DEPLOYMENT_READINESS.md)

## MVP Storage Limitations

Fighter profiles and normalized image data are stored in browser localStorage for this MVP. The app limits uploads to reduce quota and memory failures, but localStorage is still device/browser-specific and not a backup. Clearing browser data removes the roster.

## MVP Limitations

- Fighters are billboards, not frame-animated sprites.
- Pseudo-sprite animation improves game feel, but authored sprite sheets are still future work.
- Audio uses simple generated placeholder tones rather than authored sound effects.
- Music uses generated placeholder oscillator loops rather than authored tracks.
- Settings, save export/import, and custom stage art are not included yet.
- The AI is rule-based and intentionally simple for the first playable version.
- Movement-input combos, air-only combo rules, cancels, and juggle rules are not included yet.
