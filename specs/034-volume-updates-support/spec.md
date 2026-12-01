# Feature Specification: instant music volume, automatic updates, support button

**Branch**: `034-volume-updates-support` — **Status**: implemented.

## Tasks

1. Music-volume change must apply **instantly**, not after pressing Back/other actions.
2. Updates must arrive automatically and completely while the game is used; add a
   dedicated “game is updating” plaque; no reinstall should ever be needed.
3. Add a “Support the project” button leading to a Boosty page (page will be added later).

## Implementation

1. `app.js`: `settingsChanged()` now also calls `engine.playMenuMusic(settings.musicVolume)`.
   `playMenuMusic` writes `menuVolume` **before** the already-playing check, so the live
   menu track changes volume immediately; in-game music already changed via `mix.set`.
2. Updates:
   - `install.js`: update checks every 60 s while visible; a `updatefound` event marks
     `updateReady` and notifies the app; the **first** service-worker install is no longer
     treated as an update (`hadController`), so no phantom reload on first visit.
   - `app.js`: `renderUpdateBanner()` shows a dedicated plaque `#update-banner`
     («ОБНОВЛЕНИЕ ИГРЫ» + note). In menus it applies the update automatically: reloads
     after 900 ms (new SW already activated with `skipWaiting` + `clients.claim`, and
     shell files are network-first). In game the plaque says the update will apply after
     returning to the menu; the next menu transition reloads.
   - Banner screenshot `/tmp/kkkk-update.png`.
3. `index.html`: “ПОДДЕРЖАТЬ ПРОЕКТ” button (`#support-link`, gold outline) on the home
   menu, opening `https://boosty.to/tetris-web` in a new tab (placeholder URL, easy to
   change when the Boosty page is ready). Screenshot `/tmp/kkkk-support.png`.

## Verification

- Support link: `href=https://boosty.to/tetris-web`, text «ПОДДЕРЖАТЬ ПРОЕКТ», visible.
- Update plaque rendered at the bottom with gold frame and note.
- `node --test`: 139 pass; build/deploy OK.
