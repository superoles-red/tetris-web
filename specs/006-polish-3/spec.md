# Feature Specification: polish round 4

**Feature Branch**: `006-polish-3`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner screenshots: Russian record names in system font (EN UI), square pause asked
(2/3 of previous width), music crackling, small title, dark strips at bottom/landscape sides.

## Acceptance scenarios

1. **Pause button (portrait)** — square again; side = 2/3 of the previous width
   (previous 116 px → **77×77 px**), still below the safe top, HUD starts under it.
2. **Russian record names in any UI language** — the game font always contains both
   Latin and Cyrillic letters, so a Cyrillic name shows in the pixel font even with the
   English UI (previously fell back to the system font). Verified on `/tmp/x-portrait-records-en.png`.
3. **Music crackling mitigation** — audio block is larger (1024 → 2048 samples) and the
   scheduling lead is increased (60–220 ms) to survive main-thread spikes; no functional
   regressions in audio tests.
4. **Bigger main window/title** — panel max width 430 px (was 386), title art up to
   380 px / 44dvh (was 336/40dvh).
5. **No dark strips / safe area only for content** — the page background and game canvas
   are full-bleed (`#machine`, `#game`, `#overlay` inset 0); safe-area insets only pad
   interactive elements and overlay panels. No dark bands at the bottom in portrait and
   no strips at landscape left/right; background pattern reaches the edges.
6. **No regressions** — 136 unit tests, self-play PASS, build/deploy OK.

## Verification

- Pause measured 77×77 in portrait (932×430 with simulated safe insets).
- EN UI records with Cyrillic name: pixel font (screenshot).
- canvas/overlay full viewport; portrait bottom rows are pattern (not black); landscape
  screenshot with pattern to both edges.
- `node --test` 136/136; `tools/self-play.mjs` PASS; Pages deploy success.
