# Feature Specification: buttons out of safe area, content lower, landscape restored

**Feature Branch**: `009-safe-buttons-landscape`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner (after successful iOS full-height fix): pull the buttons out of the safe
area and raise them (buttons only); lower the game screen content (well, info, enemy well,
high score) except the pause button; landscape became broken/off-screen — restore it.

## Acceptance scenarios

1. **Buttons raised out of the bottom safe area.** In portrait the control row is
   20 px above `safe-area-inset-bottom` (was 6), the down button keeps its 10 px gap above
   the row. Buttons only — the background stays full-bleed under the indicator.
2. **Game content slightly lower, pause stays.** In portrait `contentTop = pause bottom +
   12 px`: HIGH SCORE, the well, NEXT/score/lines/level, enemy well and stats all start
   below the pause by the same drop. Pause stays at the safe top.
3. **Landscape restored.** The forced `meta viewport height = screen.height` is applied
   only in portrait; in landscape the original viewport is restored. The extra
   `#machine` height stretching is also portrait-only, so landscape layout fits the
   screen again (no off-screen content).
4. **No regressions** — 136 tests, self-play PASS, build/deploy OK.

## Verification

- Portrait measured: pause top 64 / bottom 115, contentTop 127, control row bottom gap
  54 px (= safe 34 + 20) — `/tmp/aa-portrait.png`.
- Landscape screenshot: HUD, well, buttons all inside the screen — `/tmp/aa-landscape.png`.
- `node --test` 136/136; self-play PASS; Pages deploy success.
