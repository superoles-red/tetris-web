# Feature Specification: per-mode highs, records provenance, VS skip, layout fixes

**Branch**: `015-modes-highs-vs-skip` — **Status**: implemented (VS fast-forward needs a
real playtest; the rest is verified).

## Task list (owner request)

1. Landscape: "Another ROM" under the settings window; window smaller so it fits.
2. Solo: raise the game area (well) slightly so it looks like VS (high score no longer
   occupies a separate band inside the layout).
3. VS: write the VS-mode high score at the top; add the missing player LEVEL in portrait.
4. WITH: write the WITH-mode high score at the same place.
5. In-run high score must be per-mode: separate 1P / VS / WITH highs.
6. Records: one common high score; add a note next to every record showing its mode.
7. Rotating the screen after a loss must not scale the graphics wrongly.
8. VS loss: speed the game up ×10 until the CPU loses and show the skip button
   immediately, leading to the record entry.

## Implemented

- **Landscape settings** — footer is `position: static` under the window; panel compacted
  (border 12, small rows). Measured: panel 67…382, footer 402…428, viewport 430.
- **Solo raised** — the high-score band was moved out of the canvas layout to a DOM
  overlay; the solo well now starts at the same top line as VS, and the layout gained the
  former band height.
- **VS / WITH highs + level** — `#live-high` overlay draws `HIGH SCORE` + value per mode
  above the well; VS shows LEVEL again; WITH keeps SCORE/LINES only (level source is not
  valid in the WITH frame).
- **Per-mode highs** — `rankings.js` stores `{solo, vs, with}` highs per ROM
  (`tetris-web:mode-high:<sha>`), `bumpModeHigh()` on record save, `bestForMode()` from
  records. Verified display: solo 100, VS 200, WITH 300 from seeded data.
- **Records** — entries carry `mode`; the name cell shows the mode label; a common
  `HIGH SCORE: 300` header across all records/modes was verified.
- **Rotation** — on `orientationchange` the forced portrait viewport height is reset and
  the canvas is resized twice; measured buffer = CSS size after both rotations
  (932×430 and 430×932), no stretching.
- **VS fast-forward** — `engine.setSpeed()` multiplies emulated frames; after the player
  tops out (or reaches gameover) in VS the speed becomes ×10 and the button shows
  `SKIP TO RECORDS`, which runs frames until the score/record entry. Unit tests cover
  rankings; the fast-forward path still needs an in-game playtest.

## Verification

- `node --test`: **139 pass**; self-play PASS; build/deploy OK.
- Screenshots: `/tmp/uu-solo.png`, `/tmp/uu-vs.png`, `/tmp/uu-records.png`,
  `/tmp/uu-settings-land.png`, `/tmp/vv-land-rotated.png` / `/tmp/vv-port-rotated.png`.
