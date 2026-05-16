# Production QA

Run this checklist before a hosted preview is shared outside the local machine.

## Required Commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm qa:deploy
pnpm build
```

## Hosted Smoke Test

- Open the deployed root page and confirm the roster loads without console errors.
- Open `/health` and confirm it returns `ok: true` with the expected environment, target, and build label.
- Upload at least two original or licensed PNG/JPEG/WebP fighters.
- Start Stage 1 and confirm keyboard controls, touch controls, audio toggle, pause, restart, and exit still work.
- Turn Debug on in non-production builds and confirm the FPS overlay updates about once per second.
- Turn Perf Lite on and confirm the fight remains playable with reduced visual effects.
- Win Stage 14 and confirm Stage 15 starts with the boss warning.
- Beat Stage 15 and confirm the campaign complete screen appears.
- Refresh the browser and confirm locally saved fighters still load.
- Disable or block storage/audio if the browser supports it and confirm fallback messages do not crash the app.

## Vercel Environment Variables

All runtime values must be public-safe. Do not put secrets in `NEXT_PUBLIC_*`
variables.

- `NEXT_PUBLIC_APP_ENV`: `local`, `preview`, or `production`.
- `NEXT_PUBLIC_DEPLOY_TARGET`: `vercel`, `netlify`, or another short public label.
- `NEXT_PUBLIC_BUILD_LABEL`: a public build identifier such as a tag or short commit hash.
- `NEXT_PUBLIC_ENABLE_DEBUG_TOOLS`: `true` or `false`. Defaults to off in production builds.

## Release Notes Gate

- Confirm no copyrighted character names, art, audio, moves, or UI have been added.
- Confirm QA fighter images are original or licensed for testing.
- Confirm debug tools are disabled for production unless explicitly needed for a private QA preview.
- Confirm `docs/BROWSER_QA_CHECKLIST.md` is completed on at least one desktop browser and one mobile browser.
