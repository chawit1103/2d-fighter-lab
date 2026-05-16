# Staged Roadmap

## PR 1: Project Foundation

- Scaffold Next.js + TypeScript app.
- Add architecture and roadmap docs.
- Add game domain types and pure systems.
- Add a lightweight test runner for TypeScript game modules.

## PR 2: Roster, Upload, and Persistence

- Upload up to 16 fighter images.
- Normalize each uploaded image to a square billboard sprite.
- Generate display name, fighting style, base stats, and combo metadata for each upload.
- Persist roster data in localStorage.
- Display selectable roster cards with generated fighting styles and basic stats.
- Delete or replace uploaded fighters.
- Choose CPU opponent from remaining roster entries.

## PR 3: Fight MVP

- Add Canvas fight scene with health bars, timer, movement, jump, crouch/block, and attacks.
- Add light, heavy, and special attacks.
- Add win/lose round resolution.

## PR 4: Combo Engine and Fighter Styles

- Add style-specific combo definitions.
- Detect attack-button sequences inside timing windows.
- Add combo cooldowns, enhanced combo finishers, and combo feedback text.
- Add imperfect CPU combo attempts.
- Keep normal attacks and blocking compatible with combo damage.

## PR 5: CPU, Stages, and Boss Tuning

- Add random CPU opponent selection from remaining fighters.
- Scale CPU reaction, block chance, aggression, special usage, movement pressure, and combo chance by stage.
- Add stage progression from 1 to 15.
- Add style-aware CPU states for idle, approach, retreat, attack, block, combo attempt, punish, and recovery.
- Add final boss health/defense/damage scaling, intro, stronger AI, and boss combo pressure.

## Later Polish and Expansion

- Add pause and restart controls.
- Add hit, block, and KO visual effects.
- Add named arena palettes for stage variety.
- Add richer sprite animation states.
- Add audio, more stage art, settings, and accessibility options.
- Add mobile-specific layout refinements and broader browser coverage.
- Add save export/import for rosters if localStorage limits become a problem.
