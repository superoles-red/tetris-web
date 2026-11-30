# Feature Specification: portrait layout per owner markup + audio buffer

**Feature Branch**: `010-portrait-layout-audio`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner markup: move the info panel lower so that the NEXT piece is on one
line with the top of the well; widen the down button and center it between the well
edge and the screen edge; raise the bottom buttons and make them square under the well;
audio still clicks/crackles sometimes.

## Acceptance scenarios

1. **NEXT on the well-top line.** In portrait the NEXT preview image starts exactly at
   the well's top border (`metric('next')` y is shifted by the label height).
2. **Down button widened and centered.** Down button width fills the gap between the well
   right edge and the screen edge (minus padding); measured width 120 px, its center 365
   = gap center 365 on 430 px screen.
3. **Bottom buttons square, under the well, raised.** Left/right and rotate buttons are
   square 58×58 px, grouped (2+2) centered under the well, row bottom =
   `safe-area-inset-bottom + 56 px` (was +20).
4. **Audio smoother.** Audio block 4096 samples, scheduling lead 120–350 ms, so the
   scheduler does not drop samples on main-thread spikes (fewer clicks).
5. **No regressions** — 136 tests, self-play PASS, build/deploy OK.

## Verification

- Portrait screenshot `/tmp/cc-portrait.png`: NEXT aligned with well top; down 120 px
  centered (365/365); square bottom buttons under the well.
- `node --test` 136/136; self-play PASS; Pages deploy success.
