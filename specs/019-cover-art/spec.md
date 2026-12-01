# Feature Specification: ROM-load cover with domes, help screen, app icon

**Branch**: `019-cover-art` — **Status**: implemented & verified.

## Tasks

1. Replace the four-blocks placeholder on the ROM-load cover with the domes/title art from
   the reference port.
2. Keep the “Add game file” button; below it neatly say that a `.nes` game file is needed.
3. Add a “How to find the file?” button opening an explanation: we cannot ship the game
   file (copyright), search for `Tetris (USA) (Tengen) (Unl).nes` / `tetris tengen rom`,
   then upload it — the file stays on the device. Keep “About”.
4. Replace the yellow “T” app icon with the domes cover from the reference port.

## Implementation

- `assets/icons/icon-192/512/maskable/apple-touch.png` taken from the reference port
  (same names/sizes, still under `assets/icons/` as allowed).
- `#cover-art` (`assets/icons/icon-512.png`) shown on the cover/ROM-help views instead of
  the four-block placeholder; title art from the player ROM still replaces it on home.
- `index.html`: new `rom-help` screen + “КАК НАЙТИ ФАЙЛ?” link on the cover; button text
  “ДОБАВИТЬ ФАЙЛ ИГРЫ”; note “Нужен файл игры формата .nes. Игра не поставляется.”
- `locale.js`: RU/EN strings for the help screen and search hints.
- “О проекте” unchanged.

## Verification

- Cover screenshot `/tmp/ppp-cover.png`: domes art, add-file button, note, help link,
  About.
- Help screenshot `/tmp/ppp-rom-help.png`, back returns to `cover`.
- `node --test`: 139 pass; build/deploy OK.
