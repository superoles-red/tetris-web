# Feature Specification: centered dialogs, lower pause/info, closer controls

**Feature Branch**: `014-center-pause-info-controls`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner: game windows do not center (jump up/down); the settings window must not
account for the "Another ROM" button when centering; move the pause button lower (marked
area) and shift the info block lower (all modes); raise the bottom buttons higher/closer
to the well.

## Acceptance scenarios

1. **Dialogs centered, stable.** Overlay content is centered inside the safe area.
   Settings: measured panel top 248 / bottom 709 on 932 px screen with safe top 59 /
   bottom 34 → exact safe-area center (478.5 = 478.5). The "Another ROM" link is taken out
   of the centering flow (`position: fixed` at the bottom), so showing/hiding it does not
   move the window.
2. **Pause lower.** In portrait the pause button sits directly above the well-top line
   (bottom = well top − 8 px): measured top 102 / bottom 153 (was 64…115), right above the
   NEXT block.
3. **Info block lower.** The info column starts 10 px below the well-top line: y = 171
   for solo (was 145/well-top level). Applies to solo, VS and WITH.
4. **Controls higher/closer.** The bottom row is raised (safe-bottom + 26 px) and the
   reserved space ends 4 px above the row (was 12), so the well bottom is 4 px above the
   buttons and the buttons are visually closer to the well.
5. **No regressions** — 136 tests, self-play PASS, build/deploy OK.

## Verification

- Solo screenshot `/tmp/ss-solo.png`: pause 102…153, info top 171, row top 797, well-bottom
  gap 4 px.
- Settings screenshot `/tmp/qq-settings.png`: panel 248…709, footer fixed at the bottom.
- `node --test` 136/136; self-play PASS; Pages deploy success.
