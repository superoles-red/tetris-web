# Feature Specification: UI polish round

**Feature Branch**: `003-ui-polish-round`
**Created**: 2026-11-29
**Status**: Implemented & verified
**Input**: Owner screenshots (settings, home, portrait game) with red-marked issues.

## Acceptance scenarios

1. **Settings: ROM switch below the window.** The "ANOTHER ROM" control is moved out of
   the panel and rendered below it as a small text link (font <= 12px, outside the panel
   bounds); the settings panel keeps "Back" as the primary action.
2. **Settings frame corners.** The decorative frame's left corners are correct mirrors of
   the right ones (previously left-top/left-bottom were swapped). Objective check:
   left border strip mirrored against right border strip differs on < 2% of pixels.
3. **Home: settings button above the artwork.** The gear button is placed above/outside
   the title art (screen top-right, inside the safe area), not on top of the frame.
4. **Portrait play controls.**
   - Pause button sits slightly higher (small top offset inside the game area).
   - Down button is about 2× taller than before (height/width ratio >= 1.7 in portrait).
   - No dark empty strip at the bottom: the game canvas covers the viewport to the bottom
     edge and the control row is anchored near the bottom (gap <= 8px), including when
     iPhone safe-area insets are simulated.
5. **No regressions.** Unit tests, self-play and UI audit pass; layout in solo/VS/WITH
   is unchanged otherwise.

## Verification

* Measurements in Chromium with simulated iPhone safe areas:
  - settings ROM link bbox outside panel; border mirror diff = 0.01 (1%);
  - game canvas height = viewport - safe-top; zero fully black rows at the bottom;
  - pause top = 8px; down button 56×112 px (ratio 2.0).
* Screenshots: `/tmp/g-settings.png`, `/tmp/f-home.png`, `/tmp/g-game.png`.
* `node --test` — 136 tests; `tools/self-play.mjs` — PASS.
