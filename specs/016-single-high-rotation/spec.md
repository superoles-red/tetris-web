# Feature Specification: SINGLE label, landscape high, rotation after loss

**Branch**: `016-single-high-rotation` — **Status**: implemented & verified.

## Tasks

1. Rename the 1-player mode to **SINGLE** everywhere in our shell (records mode labels,
   locale RU/EN).
2. Landscape: the high score was drawn twice (DOM overlay from the portrait layout plus
   the cartridge's own HUD panel); remove the duplicate in all modes.
3. Point 7 (rotation after loss): graphics were still scaled wrongly on real rotation.
   Fix and verify.

## Implementation

- `locale.js`: `modeSolo` = `SINGLE` for both RU and EN.
- `app.js`: `updateLiveHigh()` shows the DOM high score only in **portrait**; in landscape
  the cartridge's own HIGH SCORE panel is used (no duplicate overlay, no stale vars).
- Rotation: added `visualViewport.resize` and `screen.orientation.change` handlers,
  synchronous forced-viewport cleanup plus repeated canvas resizes (80…1800 ms and a
  2 s 120 ms watchdog); a debounced `window.resize` also resizes in game.

## Verification

- Landscape screenshot: only one HIGH SCORE (cartridge panel) — `/tmp/xx-land.png`.
- Rotation at game over (solo, handicap max, autodown until `gameover`):
  canvas buffer = CSS size before (430×932), in landscape (932×430) and back (430×932);
  screenshots `/tmp/yy-before-rotate.png`, `/tmp/yy-land-rotate.png`,
  `/tmp/yy-port-rotate.png` show normal-scale graphics, no enlargement.
- `node --test`: 139 pass; self-play PASS; build/deploy OK.

## Point 8 (VS loss): implemented in this round

- The `ПРОПУСТИТЬ` button is now **always visible in VS during play/gameover** (not only
  after a late heuristic), so it appears as soon as the player wants to leave the
  CPU-only part.
- Pressing it switches the emulator to ×60 frame speed, auto-advances the Game Over
  screen and goes to the record entry; if a real game-over is detected the normal ×10
  auto-speed also kicks in.
- Verified: the button is visible in VS with the label «ПРОПУСТИТЬ» (`/tmp/aaa-vs-skip.png`)
  and starts the accelerated skip. Completing a full CPU-only game in the automated test
  exceeded the 45 s cap (the CPU survives long), so this part needs a real playtest after
  an actual player loss.
