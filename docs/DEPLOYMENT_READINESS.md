# Deployment Readiness

2D Fighter Lab is a local-only Next.js MVP today. This document covers the current path to browser QA and future static hosting.

## Local Run

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

If the local environment blocks port binding, run the automated checks and test in a normal developer shell.

## Build And Validation

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm qa:deploy
pnpm build
```

The app uses browser APIs for upload, local storage, canvas rendering, and optional audio. Automated tests cover the pure game logic and browser-safe helpers; manual browser QA is still required for canvas rendering and pointer events.

The production build does not depend on remote font fetching; the app uses a system font stack so restricted CI/deployment networks can build it.

`pnpm qa:deploy` runs a lightweight deploy-health check that verifies required docs, fallback screens, config files, and package scripts exist before a hosted preview is shared.

The app also exposes `/health` as a public, non-secret deployment smoke endpoint.

## Public Runtime Configuration

Only public-safe values are supported:

- `NEXT_PUBLIC_APP_ENV`: `local`, `preview`, or `production`.
- `NEXT_PUBLIC_DEPLOY_TARGET`: public hosting label such as `vercel`.
- `NEXT_PUBLIC_BUILD_LABEL`: public build label such as a tag or short commit hash.
- `NEXT_PUBLIC_ENABLE_DEBUG_TOOLS`: enables the FPS/debug overlay controls. Defaults off for production builds.

Never place secrets in `NEXT_PUBLIC_*` variables.

## Hosting Options

- Vercel: recommended for a Next.js app with minimal configuration.
- Netlify: also suitable for this MVP if configured for Next.js builds.
- Static export can be considered later, but should be verified against image upload, local storage, and routing behavior first.

## Asset And Storage Limits

- Upload formats: PNG, JPEG, and WebP.
- Maximum upload size: 4 MB per image.
- Maximum decoded image size: 12,000,000 pixels.
- Images are normalized to 384 x 384 WebP billboard sprites.
- Stored image data URLs are capped before persistence.
- Fighter data is stored in browser `localStorage`, not a backend.
- Local storage is device/browser-specific and can be cleared by the user or browser.
- If local storage fails, the app keeps the current in-memory session playable but cannot guarantee persistence after refresh.

## Security And Copyright Notes

- The app rejects SVG and non-image uploads.
- Saved fighter records are sanitized before rendering.
- Unsafe or malformed data URLs are dropped.
- Users should only upload original or properly licensed images.
- The project does not include Street Fighter characters, names, art, moves, sound, UI, or copyrighted assets.

## Known MVP Limitations

- Fighters are billboard sprites, not frame-animated character sheets.
- Audio uses generated placeholder tones and may be blocked by browser autoplay/audio policies.
- Audio preferences are local to each browser and are not synced across devices.
- There is no backend, account system, cloud roster sync, multiplayer, matchmaking, payments, marketplace, or NFT feature.
- Browser QA must still be performed manually for canvas visuals, touch interactions, and real upload behavior.

## Pre-Deployment Checklist

- Complete `docs/BROWSER_QA_CHECKLIST.md` on desktop and mobile.
- Complete `docs/PRODUCTION_QA.md` for hosted preview checks.
- Confirm `pnpm build` passes in the deployment environment.
- Confirm `/health` returns the expected public environment and build labels.
- Confirm local storage warnings are acceptable for the MVP.
- Confirm all uploaded QA images are original or licensed.
- Confirm no debug-only test data or local-only URLs are required for production use.
