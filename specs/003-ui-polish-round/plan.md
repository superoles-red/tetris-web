# Plan: UI polish round

1. `index.html`: move `#settings-change-rom` out of the settings screen into a new
   `#settings-footer` sibling below the panel.
2. `style.css`:
   * `#home-settings` → fixed top-right inside safe area (above the title art);
   * `#game` extends to the bottom edge (no safe-bottom inset), overlay keeps safe insets;
   * footer link styling (small uppercase text).
3. `controls.css`: bottom row anchored 6px above the viewport bottom; down button height
   ×2 (portrait), WITH down 46×92; pause top offset 8px; landscape bottom offsets adjusted.
4. `src/byop/game-skin.js`: fix ornament corner transforms — left-top = horizontal mirror,
   left-bottom = 180° of the top-right corner.
5. `app.js`: show/hide `#settings-footer` with the settings view.
