# Feature Specification: home screen edge-to-edge in portrait

**Feature Branch**: `012-home-full-width`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner: in portrait widen the title screen so its left and right edges touch
the screen edges.

## Acceptance scenario

1. **Title frame touches both edges.** In portrait the home panel loses horizontal
   overlay padding, panel padding and border; the title art canvas spans the full viewport
   width (measured panel 0..430, art 0..430 on a 430 px screen, frame drawn edge-to-edge).
   Buttons keep small side margins (16 px total) for readability.
2. **Other screens unaffected** — dialogs/settings keep their safe padding and frame.
3. **No regressions** — 136 tests, self-play, build/deploy OK.

## Verification

- Measured on 430×932: panel left 0 / right 430, art width 430 (`/tmp/jj-home.png`).
- `node --test` 136/136; self-play PASS; Pages deploy success.
