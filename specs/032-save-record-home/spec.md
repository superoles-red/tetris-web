# Feature Specification: save-record button after a VS loss (game + home)

**Branch**: `032-save-record-home` — **Status**: implemented.

## Problem

The “Записать рекорд” button never appeared: the detector looked at the two spawn rows,
where a live piece keeps ~3 tiles, and the near-top check was too strict / not covering
the field actually used for stacking in VS.

## Implementation

- Loss detection now counts the **top of the locked stack** (rows 8–11) and fires on
  ≥10 filled cells (was 28) in addition to the spawn-row / missing-piece / game-over
  signals. No acceleration is used.
- A fallback record button was added to the **home screen**: when a VS run ends
  (`finishCurrentRun`), the last HUD score/lines are kept and `#home-save-record`
  («ЗАПИСАТЬ РЕКОРД») is shown. Tapping it opens the record-name editor with that score.
  This covers the case when the game leaves the playfield and returns home before the
  player taps the in-game button.
- Landscape high score for VS/WITH was moved to the top-left corner earlier
  (`specs/031`) so it no longer sits over the well.

## Verification

- Forced near-top stack: in-game button appears centered, click → `record-edit`.
- Home button appears after `finishCurrentRun` for a VS run with score > 0; hidden in
  normal menu/home with no pending result.
- `node --test`: 139 pass; build/deploy OK.
