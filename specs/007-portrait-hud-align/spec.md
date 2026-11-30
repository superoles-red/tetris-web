# Feature Specification: portrait HUD alignment

**Feature Branch**: `007-portrait-hud-align`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner: pause button a third smaller, group it with the round info (next piece,
lines, etc.), pause bottom must be the start line of the well and next-piece info;
down button a bit wider; bottom of the portrait still black — image does not reach the
phone's bottom edge.

## Acceptance scenarios

1. **Pause smaller by a third.** Portrait pause is a square 2/3 of the previous size:
   77 → **51×51 px** (measured), still below the safe top.
2. **Pause grouped with round info.** The bottom edge of the pause button is exactly the
   line where the well, NEXT and the score/lines/level column start: measured
   `pause.bottom === --portrait-top-line` (115 px). HIGH SCORE sits in the same top band,
   left of the pause button.
3. **Down button wider.** Portrait down button width is 1.25× the key height
   (**62 → 77 px**), height unchanged (124 px), matching the other controls better.
4. **Background reaches the phone bottom edge.** The machine is sized with `100dvh` and
   the dim block pattern is painted on the root as well as on the transparent full-bleed
   canvas; the pattern is visible down to the bottom edge, no black inactive band.
5. **No regressions** — 136 tests, self-play PASS, build/deploy OK.

## Verification

- pause measured 51×51, bottom 115 = topLine 115; down 77×124 (`/tmp/z-portrait.png`).
- background pattern visible to the bottom edge in portrait with simulated iPhone insets.
- `node --test` 136/136; self-play PASS; Pages deploy success.
