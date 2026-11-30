# Feature Specification: UI polish round 2

**Feature Branch**: `004-ui-polish-2`
**Created**: 2026-11-30
**Status**: Implemented & verified
**Input**: Owner screenshots and list of small defects.

## Acceptance scenarios

1. **Settings button ×2.** Home gear button is twice as large (68×68 px vs 34×34),
   still above the title artwork in the safe area.
2. **No bottom strip / centered windows.** Overlay content is vertically centered:
   home panel has equal top and bottom margins; game canvas covers the viewport to the
   bottom edge; the control row sits 6 px above the bottom (measured). No dark empty
   band at the bottom in portrait.
3. **No "Done" note.** The installed-status note in Settings is removed.
4. **Game windows centered.** Pause/confirm/settings dialogs are centered vertically
   and horizontally (same overlay layout), no jumping depending on content height.
5. **Pause menu cleanup.** No "About" in pause; no "ANOTHER ROM" in Settings when it is
   opened from pause (only from the main menu).
6. **High score above the well (portrait).** In solo portrait a HIGH SCORE block is drawn
   above the player's well. In VS/WITH no garbage panel is drawn (the original frame has
   no HIGH panel at that position).
7. **Records font parity RU/EN.** Digits use the built-in pixel font for all languages
   and ROMs, so Russian and English records have the same weight/style; the whole table
   uses the game font.
8. **Rectangular pause button (portrait).** Pause button is ~2× taller and ~0.65× wide
   (38×116 px), and the layout reserves its full height so it does not overlap the info.

## Verification (measured in Chromium, 430×932, simulated safe areas)

- gear 68×68 at top 8 / right 10;
- overlay 932 high, panel top = bottom margin = 206.8 px; controls bottom gap 6 px;
- no `.installed-note` in Settings; `#settings-footer` visible only from home;
- `#pause-legal` hidden; pause settings footer hidden;
- pause button 38×116; down button 62×124;
- records cells font `TengenTap-*`, digits from built-in font;
- `node --test` 136/136; `tools/self-play.mjs` PASS.
* Screenshots: `/tmp/p3-home.png`, `/tmp/p3-settings.png`, `/tmp/p3-pause.png`,
  `/tmp/p3-pause-settings.png`, `/tmp/p3-records-ru.png`, `/tmp/q-game.png`,
  `/tmp/r-vs.png`, `/tmp/r-with.png`.
