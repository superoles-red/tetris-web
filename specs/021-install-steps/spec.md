# Feature Specification: localized numbered install steps

**Branch**: `021-install-steps` — **Status**: implemented & verified.

## Tasks

1. Installation instructions on the first-run screen must be in Russian or English
   depending on the visitor's browser language.
2. Russian title uses **DENDY**, English title uses **NES**.
3. Setup actions must be separated into numbered, clearly distinguishable steps
   (spacing + text colours), not one solid paragraph.

## Implementation

- `index.html`: the installation text became a semantic `<ol class="install-steps">` with
  four steps; added the “КАК УСТАНОВИТЬ / HOW TO INSTALL” heading.
- `locale.js`: `installCoverTitle`, `installStep1…4` in RU and EN; the language still
  follows the browser (`preferredLanguage()`), so a Russian visitor gets Russian steps,
  an English visitor gets English.
- `app.js`: cover title per language — RU `ТЕТРИС · TENGEN · ДЕНДИ`,
  EN `TETRIS · TENGEN · NES`.
- `style.css`: numbered gold badges, separated rows with a rule, alternating step text
  colours (ice / light-blue), gold heading.

## Verification

- RU (`ru-RU` context): steps “Откройте эту страницу в Safari…”, title
  `ТЕТРИС · TENGEN · ДЕНДИ` — `/tmp/rrr-install-ru.png`.
- EN (`en-US` context): title `TETRIS · TENGEN · NES`, steps in English —
  `/tmp/rrr-install-en.png`.
- `node --test`: 139 pass; build/deploy OK.
