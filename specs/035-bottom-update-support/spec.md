# Feature Specification: bottom support button and always-available “Update game”

**Branch**: `035-bottom-update-support` — **Status**: implemented & verified.

## Tasks

1. “Поддержать проект” — neat button centered at the bottom, offset only from the safe
   area.
2. “Обновить игру” (forced update check) — always available at the bottom, roughly where
   “Другой файл” sits. It checks for updates and updates if found; otherwise it says the
   player already has the latest version.

## Implementation

- `style.css`: support link is fixed at bottom center with
  `bottom: safe-area-inset-bottom + 10px` (single line, gold outline). `#update-check` is
  fixed at bottom center (`safe + 10`); on the home screen it moves above the support
  button (`safe + 48`). The settings footer («Другой файл») sits above the update button.
  Toast `#update-toast` shows the check status.
- `install.js`: new `checkUpdates()` runs `registration.update()`, waits for a new worker
  (`updateReady`/installing/waiting) and returns `found | none | error`.
- `app.js`: the always-visible `#update-check` button starts the forced check, immediately
  shows «Проверяем обновления…», then «Обновление найдено — загружаем…» / «У вас последняя
  версия.» / «Не удалось проверить обновления…». Hidden only during gameplay.
- New locale strings RU/EN.

## Verification

- Home: support button bottom 922 (viewport 932, safe 0), update button above it (884) —
  `/tmp/mmmm-home-bottom.png`.
- Settings: update button bottom 922, «Другой файл» above (884).
- Forced check: immediate «Проверяем обновления…», then «У вас последняя версия.» —
  `/tmp/mmmm-checking.png`.
- `node --test`: 139 pass; build/deploy OK.
