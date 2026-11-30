# Feature Specification: info block level, bigger full-width buttons, WITH-after-VS fix

**Feature Branch**: `011-info-level-controls-withfix`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner screenshots: move the info block (NEXT/score/lines/level) lower so its top
is level with the top of the player's well (both solo and WITH); make bottom buttons bigger
and spread evenly across the screen width as before; sometimes WITH COMPUTER after a VS
game shows "starting" and drops to home; audio still clicks.

## Acceptance scenarios

1. **Info block level with the well.** In portrait the info column starts at the well's
   top border: NEXT label top = well top (solo), and in WITH the two NEXT blocks + score
   are in the right column starting at the shared well top.
2. **Bottom buttons bigger, full width, even.** Left/right and rotate controls are back
   in a full-width row (50% + 50%), height 75 px (was 58), placed 20 px above the bottom
   safe area; the down button keeps its gap-based width.
3. **WITH after VS always starts.** On a full-mode start after a game in a different
   opponent mode the engine is reset to a clean menu first; if start still fails, one
   automatic retry with a clean reset happens instead of dropping to home.
4. **Audio clicks reduced.** Audio keeps the 4096-sample block/lead and adds a dynamics
   limiter after the gain to prevent clipping crackle.
5. **No regressions** — 136 tests, self-play PASS, build/deploy OK.

## Verification

- Solo screenshot `/tmp/gg-solo.png`: info block starts at well top; buttons full width
  (moves left 11 width 200 h 75, turns right); down 116 px.
- WITH screenshot `/tmp/gg-with.png`: right info column aligned with shared well top.
- E2E: solo → VS → main menu → WITH starts (`WITH after VS true`, no console errors).
- `node --test` 136/136; self-play PASS; Pages deploy success.
