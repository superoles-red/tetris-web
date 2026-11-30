# Feature Specification: ROM flow and polish round 3

**Feature Branch**: `005-rom-flow-and-polish`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner report: Another ROM confirmation/cancel flow broken, Continue disappeared,
pause button stretched in the wrong direction, black bottom strip, wrong Russian records font.

## Acceptance scenarios

1. **Another ROM — "No".** From Settings, press "Another ROM" → confirm appears. Pressing
   "No" returns to the **previous window (Settings)**, not to the home/start screen.
2. **Another ROM — "Yes" then cancel file picker.** The file picker opens; cancelling it
   returns to the **previous window** (Settings) and keeps the current ROM, records and
   saved run intact. No "dead" ROM-selection screen.
3. **Continue is not lost.** Pressing Another ROM (even with confirmation + cancel) must
   not clear the saved run; the Continue button stays available afterwards and restores
   the same game.
4. **Pause button orientation.** In portrait the pause button is a **wide, low**
   rectangle: width ×2, height ×0.65 (measured 116×38 px), and the layout reserves only
   its height so the info column starts below it.
5. **No black bottom strip.** The dim block pattern is painted on the root and on the
   game canvas; the canvas reaches the bottom edge, so the portrait bottom area is
   pattern (not black). Objective check: no fully-black rows at the bottom; bottom mean
   brightness > 0.
6. **Records RU/EN parity.** Digits use the built-in pixel set drawn to match the
   original ROM digit forms (identical for Russian and English, any ROM). Record names
   are displayed uppercased so the game font is used for lowercase input too; the table
   explicitly uses the game font.
7. **No regressions.** 136 unit tests, self-play, build and deploy pass.

## Verification

- E2E: confirm No → `overlay.dataset.menu === 'settings'`; Yes+cancel → `settings`,
  `#cover-screen` hidden, Continue still visible (`/tmp/t-after-rom-cancel.png`).
- Continue: visible before Another ROM and after cancel.
- Pause rect measured 116×38 at top 8 px (`/tmp/v-game.png`).
- Bottom background: 0 fully-black rows near the bottom; mean ≈46 (`/tmp/v-game.png`).
- Records screenshots: `/tmp/w-records-ru.png`, `/tmp/w-records-en.png` — same digits
  and weight; names uppercased.
- `node --test` 136/136; `tools/self-play.mjs` PASS; Pages deploy success.
