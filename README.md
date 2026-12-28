# TARTAROS — Phase 1 Stabilization (Improved)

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

## Improved build 1.0.2
- Corrected the documented React snapshot frequency to 10 Hz.
- Added the opening free-will narration to the story sequence.
- Prevented repeated boss damage from a single attack swing.
- Added boss contact damage, temporary player invulnerability, and a defeat/restart state.
- Added keyboard focus visibility, touch-action handling, and reduced-motion support.

## Phase 1 changes
- Fixed the invalid escaped-newline source issue by replacing the affected game component with clean JSX.
- Moved title-screen and dialogue-overlay UI into separate components.
- Moved story dialogue data into `src/data/dialogues.js`.
- Kept the gameplay simulation in refs and limited React player snapshots to 10 updates per second rather than rendering on every animation frame.
- Kept one animation loop and one set of keyboard listeners for each gameplay session.
- Added a story-opening narration line to the dialogue sequence.
- Limited boss damage to one hit per attack swing and added boss contact damage, player invulnerability frames, and a defeat/restart state.
- Replaced floating `latest` package versions with pinned dependency versions for more reproducible installs.

The source was statically inspected in this environment. A production Vite build could not be run because npm package installation timed out and the packages were not present in the local cache. Run `npm install` and `npm run build` in Vercel or locally to complete the build verification.


## Animation and title integration 1.0.3
- Rebuilt each title menu item as a visible image-backed button using a precisely aligned crop of `title-city.png`; the visible lettering/ornament is the button surface itself, not an invisible hit area.
- Added working settings, achievements, collection, and exit-information panels. Settings include display brightness and reduced menu motion.
- Kept Type-A7 frame-strip animation for walking, running, jumping, staff attacks, and sword attacks. Movement changes the displayed character pose rather than translating one static image only.
- Added VP-2258 transformation timing: the long shaft remains fixed, the upper ornament rotates, the core illuminates, and the holographic blade deploys or retracts.
- Added separate forward and reverse transformation states so sword-to-staff retraction is animated in the opposite direction.
- Sprite strips are stored under `public/assets/sprites/`.

The source was reviewed after the title-menu changes. A full Vite production build could not be completed because `npm install` timed out in this environment; run `npm install` and `npm run build` locally or in Vercel before deployment.
