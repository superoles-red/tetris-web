# Feature Specification: RU/EN switch on the ROM-add cover screen

**Branch**: `047-cover-language` — **Status**: implemented & verified.

## Task

Add the language switch (RU/EN) to the screen where the player adds their ROM as well.

## Implementation

- The segmented switch moved out of `#install-cover` into a shared overlay element
  `#language-switch` (same look: thin sky border, gold active segment, top-right safe
  corner, 28 px height).
- `app.js`: `renderLanguageSwitch()` shows it only for `cover` and `install-cover` views
  and keeps `aria-pressed`/labels in sync; it is called from `renderAll()`, `menu()` and
  `showNotice()` (so it hides on home/settings/help/game). Clicking calls
  `applyLanguage()`, which immediately re-localizes the cover (“ДОБАВИТЬ ФАЙЛ ИГРЫ .NES” →
  “ADD GAME FILE .NES”), install instructions and the rest of the UI, and persists the
  choice.

## Verification

- iPhone PWA (390×844, standalone): cover in RU with РУС active; click ENG → title
  “TETRIS · TENGEN · NES”, button “ADD GAME FILE .NES”, help “HOW TO FIND THE FILE?”,
  switch shows ENG active (`lang=en`); screenshots `/tmp/resp/cover-lang-ru.png`,
  `/tmp/resp/cover-lang-en.png`.
- Install screen keeps the switch: `/tmp/resp/install-lang2-ru.png` / `-en.png`.
- Switch is hidden on home (`switchHidden: true` after adding a ROM).
- `node --test`: 140 pass; build/deploy OK.
