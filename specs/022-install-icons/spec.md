# Feature Specification: install instructions with icons, Android install button

**Branch**: `022-install-icons` — **Status**: implemented & verified.

## Tasks

1. Tell the player to open the page in Safari or Chrome (icons shown for both).
2. Show the Share and Add-to-Home-Screen buttons as symbols next to the words.
3. Simplify step 4: “Now Tetris is always with you.”
4. Android: install the game as an app via a button (PWA install prompt); if the prompt
   is unavailable, show the manual browser-menu instruction.

## Implementation

- `index.html`: step 1 has inline Safari + Chrome SVG icons; step 2 a Share icon; step 3
  an “add to Home Screen” plus icon. Instructions are numbered/list-styled.
- `locale.js`: RU/EN updated for step texts and step 4; Android strings:
  `installAndroidTitle`, `installAndroidNote`, `installAppBtn`, `installAndroidManual`.
- `app.js`:
  - `renderInstallCover()` chooses iOS steps vs Android block;
  - Android shows `#install-app` when `beforeinstallprompt` is captured, otherwise the
    manual note;
  - the button calls `installer.prompt()` inside the gesture and, on success, opens the
    ROM-add cover;
  - boot shows the install screen for both iPhone and Android browsers that are not
    standalone; installed/standalone goes to the ROM cover;
  - install-state notifications refresh the screen when the prompt becomes available.
- Language of the instructions is the browser language (Safari may be EN, Chrome RU —
  that is expected, not a cache issue).

## Verification

- iPhone RU: numbered steps with icons, step 4 simplified — `/tmp/ttt-ios-ru.png`.
- iPhone EN: English steps, `TETRIS · TENGEN · NES` — `/tmp/ttt-ios-en.png`.
- Android: install block with note (button appears when the browser fires the install
  prompt) — `/tmp/sss-android.png`.
- `node --test`: 139 pass; build/deploy OK.
