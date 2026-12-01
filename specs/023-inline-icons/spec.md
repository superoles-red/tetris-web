# Feature Specification: icons next to the words they explain

**Branch**: `023-inline-icons` — **Status**: implemented & verified.

## Task

The Safari/Chrome icons, the Share icon and the Add-to-Home-Screen icon must stand right
next to the word or phrase they belong to, not at the end of the sentence.

## Implementation

- `locale.js`: step strings contain placeholders — `Safari {safari}`, `Chrome {chrome}`,
  `«Поделиться» {share}`, `«На экран Домой» {home}` (and the English equivalents).
- `app.js`: `renderInstallSteps()` replaces the placeholders with inline SVG icons, so the
  icon is embedded exactly after the relevant word; called on render and on language
  change.
- `style.css`: `.step-icon` inline-block 20 px, aligned with the text baseline.
- Step 4 stays text-only: “Теперь Тетрис всегда с вами.”

## Verification

- RU screenshot `/tmp/uuu-ios-ru.png`: Safari icon after “Safari”, Chrome icon after
  “Chrome”, Share icon after «Поделиться», plus-icon after «На экран Домой».
- EN screenshot `/tmp/uuu-ios-en.png` — same placement.
- `node --test`: 139 pass; build/deploy OK.
