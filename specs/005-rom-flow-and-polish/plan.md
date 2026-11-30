# Plan: ROM flow and polish round 3

1. `app.js`
   * keep `confirmReturn` (view before confirmation); "No" returns there;
   * `beginChangeRom()` no longer clears ROM/records/run data or switches to cover — it
     returns to the previous window and opens the file picker; data is only replaced
     after a new ROM is successfully imported (`importRomFile`);
   * record names are stored/displayed uppercased for the game font;
2. `controls.css`: portrait pause = width ×2, height ×0.65.
3. `compositor.js`: reserve only the low pause height for the info layout.
4. `style.css`: dim block pattern on `html` and on `#picture` (transparent canvas) covering
   the full viewport incl. bottom safe area; records table explicitly uses `--game-font`.
5. `src/byop/pixel-font.js`: built-in digits redrawn to the original ROM digit forms;
   `src/byop/game-font.js` uses them for both languages/ROMs.
