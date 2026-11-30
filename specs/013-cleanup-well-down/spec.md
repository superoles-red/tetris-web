# Feature Specification: debug cleanup, saved snapshot, bigger well, dynamic down

**Feature Branch**: `013-cleanup-well-down`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner: remove debug controls (like holding the settings button); when offering
to start a new game (not restart) show the snapshot of the last saved well; slightly
enlarge the player well (solo and VS); make the down button dynamic from the well edge to
the screen edge with a small safe margin, and stretch it vertically.

## Acceptance scenarios

1. **No debug UI.** The long-press (and 5-tap) diagnostics gesture on the gear is removed,
   as is the "SCREEN DIAGNOSTICS" button in About. Only the hidden `?diag=1` URL remains
   for support.
2. **Saved well snapshot in the replace dialog.** When starting a new game over a saved
   one (`replace`/`new-game`) the confirm dialog shows the saved well thumbnail (larger,
   in a column with the level) — not shown for restart.
3. **Bigger player well.** Portrait info column is computed narrower in JS (92–112 px),
   the bottom reserve is measured from the real control row, so the well grows (measured
   299 → **312 px**).
4. **Dynamic, stretched down button.** Width = gap from the well's right edge to the
   screen edge minus 8 px safety margin (measured 97 px), height stretched to
   `key-size * 2.8` (211 px).
5. **No regressions** — 136 tests, self-play PASS, build/deploy OK.

## Verification

- Solo screenshot `/tmp/oo-solo.png`; well width 312 px; down 97×211 px.
- Confirm dialog shows saved thumbnail (screenshot from E2E run).
- `node --test` 136/136; self-play PASS; Pages deploy success.
