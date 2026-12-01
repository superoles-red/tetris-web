# Feature Specification: RU SINGLE, music hiccup, rotate icons, VS speed fix

**Branch**: `028-ru-music-rotate-vs` — **Status**: implemented & verified.

## Tasks

1. Mode “SINGLE” must be in Russian, e.g. «ОДИН».
2. “New game” → “Back” hiccuped the menu music.
3. Rotate-button icons should look more like the game: bigger, thicker, pixel-like.
4. VS accelerate/skip broke again — after losing the player watches the CPU play.

## Implementation

- `locale.js`: RU `opponentSolo`/`modeSolo` = «ОДИН», EN stays `SINGLE`.
- Music: setup Back now calls `menu('home')` instead of `home()` (which paused the
  engine/audio and restarted menu music), so the menu loop is continuous.
- Rotate icons: `--rotate-icon` redrawn with a thicker (4.5) pixel-style arrow,
  `shape-rendering="crispEdges"`, mark enlarged ×1.16 and `image-rendering: pixelated`.
- VS fix: found the real cause — `timedLapse` was used in `onFrame` but defined only in
  `updateFastForward`, throwing `ReferenceError` every 20 frames (the loop/logic broke).
  Now `vsTimedLapse` is local to `onFrame`. Also improved player-loss detection: top of
  the well filled **or** the player's sprites absent for 45 frames, plus a 45 s fallback;
  speed ×50 when lost, skip button centered and opens the record editor.

## Verification

- VS run: no page errors for 26 s (`errs []`); after 47 s the skip button is visible and
  centered (top 440 / viewport 932), click → `record-edit`.
- RU mode label shows «ОДИН»; rotate icons screenshot `/tmp/zzz-rotate.png`.
- `node --test`: 139 pass; build/deploy OK.
