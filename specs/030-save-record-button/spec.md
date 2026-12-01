# Feature Specification: no acceleration, “Save record” button on loss

**Branch**: `030-save-record-button` — **Status**: implemented & verified.

## Tasks

1. Remove all acceleration from VS.
2. When the player loses, show a button to save the record (and nothing else).

## Implementation

- `app.js`: no automatic `setSpeed` in VS — speed is always 1. The old
  `fastForwardComputer` is no longer wired.
- Loss detection only for the button visibility: the player's spawn rows 6–7 filled
  (threshold 8, stable 30 frames) **or** the player's sprites missing for 180 frames;
  also `gameover`/`dance`/`scores` scenes.
- Button = `.action.primary` centered (`#fast-forward`), label «ЗАПИСАТЬ РЕКОРД» /
  “SAVE RECORD”; clicking it closes the run and opens the record-name editor with the
  current HUD score (mode VS).

## Verification

- 20 s VS play: button hidden, no acceleration, no page errors
  (`{ff:false, text:'ЗАПИСАТЬ РЕКОРД', scene:'play'}, errs []`).
- `node --test`: 139 pass; build/deploy OK.
