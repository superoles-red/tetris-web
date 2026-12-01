# Feature Specification: real Boosty link + repair of the language switch

**Branch**: `049-boosty-and-language-fix` — **Status**: implemented & verified.

## Tasks

1. Support button must lead to `https://boosty.to/classicgamesports`.
2. Repair the RU/EN switch move to the cover screen: the previous patch left stale
   `install-language` references and duplicated render blocks, which broke boot.

## Implementation

- `index.html`: `#support-link` → `https://boosty.to/classicgamesports`.
- `app.js`: restored the `settings-languages` loop in `localize()`, added the real
  `renderLanguageSwitch()`, removed stale `#install-language` references and duplicated
  render blocks in `renderAll()` / `renderInstallStatus()`; dynamic version at
  `sp171`.

## Verification

- iPhone PWA cover: switch visible, RU active; click ENG → `lang=en`, step
  “ADD GAME FILE .NES”, active segment ENG; no page errors.
- Home after ROM: switch hidden.
- `node --test`: 140 pass; build/deploy OK; live page contains the new Boosty href.
