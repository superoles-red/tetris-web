# Feature Specification: About page cleanup

**Branch**: `027-about-cleanup` — **Status**: implemented & verified.

## Tasks

1. Remove “Правообладателям: напишите issue…” and everything after it, including
   “Игровых файлов в репозитории нет…”.
2. At the beginning of the About page add an intro: this is the good old Tetris we
   remember from Dendy, but in a convenient phone shell; send feedback and the project
   will keep improving.

## Implementation

- `index.html`: `.legal-body` starts with `.legal-intro` (`data-i18n="legalIntro"`);
  paragraphs `legalRights` and `legalNoFiles` removed.
- `locale.js`: new `legalIntro` (RU mentions Dendy, EN mentions NES); removed
  `legalRights`/`legalNoFiles` from both locales.
- `tests/shell.test.mjs`: legal-disclaimer test updated for the new key set (no
  “issue” contact requirement).
- `style.css`: `.legal-intro` is ice-highlighted bold.

## Verification

- RU screenshot `/tmp/yyy-about.png`, EN `/tmp/yyy-about-en.png`: intro first, no
  rights/no-files paragraphs.
- `node --test`: 139 pass; build/deploy OK.
