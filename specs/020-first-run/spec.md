# Feature Specification: cover cleanup + first-run install screen

**Branch**: `020-first-run` — **Status**: implemented & verified.

## Tasks

1. Remove the cover note «Нужен файл игры формата .nes. Игра не поставляется.» — done.
2. Make «КАК НАЙТИ ФАЙЛ?» brighter and larger — gold, bold, game font, 14–18 px, underline.
3. Replace «ТЕТРИС» + «Тенген · денди» with a **single line**, one font, dot-separated:
   `ТЕТРИС · TENGEN · ДЕНДИ` (EN: `TETRIS · TENGEN · DENDY`).
4. Add-file button: remove the square «1» and label it «ДОБАВИТЬ ФАЙЛ ИГРЫ .NES».
5. First visit on an iPhone **in Safari (not installed)**: show the domes splash, the same
   single-line title and a bright instruction (Share → Add to Home Screen → Add; then open
   from the Home Screen and add the game file). Small «О проекте» button at the bottom.
   After the app is installed/opened standalone the normal ROM-add cover is shown.

## Implementation

- `index.html`: removed `#cover-note`; added `#install-cover` screen with heading,
  instruction and About link.
- `app.js`: `install-cover` view; boot shows it for iPhone when
  `navigator.standalone`/display-mode is false; standalone boots to `cover`; `#step-rom .num`
  hidden via CSS; About back/return works from `install-cover`.
- `locale.js`/`style.css`: one-line title, prominent help link, installation instruction.

## Verification

- iPhone Safari UA → menu `install-cover` (`/tmp/qqq-install-cover.png`), About → legal →
  back returns to `install-cover`.
- iPhone standalone (navigator.standalone=true) → `cover` with domes, one-line title,
  `.NES` button, large help link (`/tmp/qqq-cover.png`).
- `node --test`: 139 pass; build/deploy OK.
