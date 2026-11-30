# Plan: UI polish round 2

1. `style.css`: overlay → flex column with `margin-block:auto` centering; gear 68×68;
   game canvas to viewport bottom.
2. `app.js`: do not render the installed "Done" note; hide `#settings-footer` when
   Settings opened from pause; keep hidden `#pause-legal` (tests + only main menu shows
   About through `#home-legal`).
3. `controls.css`: bottom row 6 px above viewport bottom; down button height ×2
   (`height: key-height * 2`); portrait pause button width 0.65× / height 2×.
4. `compositor.js`: reserve the rectangular pause height in portrait layout; draw HIGH
   SCORE above the well only in solo (no HIGH panel in VS/WITH frames); WITH HUD keeps
   score/lines.
5. `src/byop/game-font.js`: digits from the built-in pixel font for both languages and
   any ROM (font parity in records).
