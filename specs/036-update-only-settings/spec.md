# Feature Specification: “Update game” only in Settings from Home; centered “Another ROM”

**Branch**: `036-update-only-settings` — **Status**: implemented & verified.

## Tasks

1. The “Обновить игру” button must be visible **only in the Settings window opened from
   the home screen** — nowhere else.
2. The “ДРУГОЙ ФАЙЛ” button was not centered (shifted left).

## Implementation

- `app.js` `positionBottomLinks()`: `#update-check` is shown only when
  `view === 'settings' && settingsReturn === 'home'`; support link only on home.
- `style.css`: `#settings-footer` was `left: 0; right: 0; width: 386px`, which anchored it
  to the left edge (buttons centered at 193 instead of 215 on a 430 screen). Now it is
  `left: 50%; transform: translateX(-50%); width: max-content`, so «ДРУГОЙ ФАЙЛ» is exactly
  centered. The footer sits above the update button (`safe + 48 px`).

## Verification

- Home: update button hidden, support visible and centered at the bottom
  (`/tmp/nnnn-home.png`).
- Settings from home: «ДРУГОЙ ФАЙЛ» centered, «ОБНОВИТЬ ИГРУ» below it (both centered)
  — `/tmp/nnnn-settings.png`.
- Settings from pause: update button hidden (condition `settingsReturn === 'home'`).
- `node --test`: 139 pass; build/deploy OK.
