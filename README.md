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
