# Feature Specification: iOS bottom edge-to-edge

**Feature Branch**: `008-ios-bottom-bleed`
**Created**: 2026-11-30
**Status**: Implemented
**Input**: Owner (real iPhone PWA): the picture still starts from the safe area, below it
there is a black inactive band — the image does not reach the bottom edge of the phone.

## Cause

In iOS standalone (Home Screen PWA) `100dvh` can exclude the bottom home-indicator inset,
so `#machine`/canvas ended above the physical bottom; the uncovered strip is painted by
the system (black).

## Acceptance scenario

1. **Image reaches the bottom edge.** In portrait iOS standalone the machine and the
   transparent canvas are extended by `env(safe-area-inset-bottom)`: `#machine` height =
   `calc(100dvh + var(--device-safe-bottom))`. Background/pattern and the game image reach
   the physical bottom; controls are still positioned with the safe-area offset, so they
   remain above the home indicator.
2. **No regression** — 136 tests, self-play PASS, build/deploy OK.

## Verification

- CSS `:root[data-iphone-standalone] #machine { height: calc(100dvh + var(--device-safe-bottom)) }`.
- Simulated iOS (data attribute + safe-bottom var) keeps controls above the inset while
  the canvas/pattern covers the extra band.
