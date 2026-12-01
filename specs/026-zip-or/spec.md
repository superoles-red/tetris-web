# Feature Specification: .zip mention and “или” between queries

**Branch**: `026-zip-or` — **Status**: implemented & verified.

## Tasks

1. In “Как найти файл” say that not only `.nes` but also a `.zip` archive can be loaded.
2. Put “или / OR” between the two search-query plates.

## Implementation

- `locale.js`: `romHelpLoad` now mentions “.nes (можно архив .zip)” / “.nes file (a .zip
  archive with the ROM works too)”; new `romHelpOr` = «ИЛИ» / “OR”.
- `index.html`: `.rom-queries-or` paragraph between `.rom-query` plates.
- The import already supported ZIP (`.nes` inside the archive).

## Verification

- RU screenshot `/tmp/xxx-rom-help.png`: «ИЛИ» between plates, ZIP mention in the text.
- EN screenshot `/tmp/xxx-rom-help-en.png` — “OR” and ZIP mention.
- `node --test`: 139 pass; build/deploy OK.
