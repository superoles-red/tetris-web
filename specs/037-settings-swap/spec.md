# Feature Specification: swap Settings bottom buttons and add a gap

**Branch**: `037-settings-swap` — **Status**: implemented & verified.

## Task

In Settings, “Обновить игру” must be above and “Другой файл” below, with a clear gap.

## Implementation

- `style.css`: `#update-check { bottom: safe + 52px }`, `#settings-footer
  { bottom: safe + 10px }`; measured gap 16 px on a 932 px viewport.

## Verification

- Screenshot `/tmp/oooo-settings-swap.png`: «ОБНОВИТЬ ИГРУ» on top, «ДРУГОЙ ФАЙЛ»
  underneath, centered, gap 16 px.
- `node --test`: 139 pass; build/deploy OK.
