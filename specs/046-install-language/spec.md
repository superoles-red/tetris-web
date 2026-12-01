# Feature Specification: language switch on the install screen

**Branch**: `046-install-language` — **Status**: implemented & verified.

## Task

On the “how to install” screen (iPhone/Android browser before installation) add a small
language switch RU/EN in a corner, so a wrong auto-detected language can be changed.

## Implementation

- `index.html`: inside `#install-cover` a compact segmented control
  `#install-language` with buttons `РУС` / `ENG` (`data-language`, `aria-pressed`).
- `app.js`: `renderInstallCover()` marks the active language; buttons call
  `applyLanguage(code)`, which persists the choice, re-localizes the UI and re-renders the
  install steps immediately. Screen readers get `langRussian`/`langEnglish` labels.
- `style.css`: fixed at the top-right safe corner (`safe-area + 8 px`), thin sky border,
  gold fill for the active language; minimum 28 px height.

## Verification

- iPhone (390×844, iOS UA, browser mode): screen shows РУС active; click ENG → English
  title/steps and `documentElement.lang = "en"`, press state switches; back to РУС works,
  no page errors.
- Screenshots: `/tmp/resp/install-lang-ru.png`, `/tmp/resp/install-lang-en.png`.
- `node --test`: 140 pass; build/deploy OK.
