# TARTAROS — Phase 1 Stabilization

React + Vite project for Vercel deployment.

## Requirements
- Node.js 18 or newer
- npm

## Local development
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

Vite writes the production site to `dist/`.

## Vercel
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

## Phase 1 changes
- Fixed the invalid escaped-newline source issue by replacing the affected game component with clean JSX.
- Moved title-screen and dialogue-overlay UI into separate components.
- Moved story dialogue data into `src/data/dialogues.js`.
- Kept the gameplay simulation in refs and limited React player snapshots to 20 updates per second rather than rendering on every animation frame.
- Kept one animation loop and one set of keyboard listeners for each gameplay session.
- Replaced floating `latest` package versions with pinned dependency versions for more reproducible installs.

The source was statically inspected in this environment. A production Vite build could not be run because npm package installation timed out and the packages were not present in the local cache. Run `npm install` and `npm run build` in Vercel or locally to complete the build verification.


## Phase 2 — Character integration

- Kept the supplied `public/assets/type-a7.png` transparent character artwork as the in-game character source.
- Added state-driven illustrated motion effects for idle, walk, jump, fall, attack, and hit.
- Added VP-2258 staff/split-blade presentation states, toggled with `Q`.
- Added contact damage and a short hit reaction when the active BETA-391 test boss touches Type-A7.
- Existing keyboard controls, dialogue flow, title screen, and Vercel/Vite configuration are retained.

### Important asset limitation

The supplied archive contains a single standing Type-A7 PNG, not separate limb layers, a frame-by-frame animation sheet, or a standalone VP-2258 weapon image. Therefore this phase uses restrained CSS motion on the original illustration and a CSS-drawn weapon overlay. It does **not** claim to contain hand-drawn per-frame character poses or an exact cut-out of the original weapon. Those require the original animation/weapon source images.
