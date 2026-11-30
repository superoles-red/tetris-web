# Plan: polish round 4

1. `controls.css`: portrait pause = `pause-size * 1.3333` square; safe-area offsets for
   the control row, down button and pause (safe insets only for interactive elements).
2. `src/byop/game-font.js`: `glyphsFromRom(chr, language, { romLanguage })` always includes
   built-in Cyrillic + Latin + digits + punctuation; English ROM only overrides Latin.
   `game-skin.js` always builds the font when CHR exists (no system fallback).
3. `src/audio-output.js`: `BLOCK_SIZE` 2048, `START_LEAD` 60 ms, `MAX_LEAD` 220 ms.
4. `style.css`: `#machine` fixed full-screen; `#game/#overlay` inset 0; overlay safe
   padding; bigger panel/title sizes.
5. `compositor.js`: pixel pause reserve (square), safe insets read from CSS vars and used
   for portrait top line / landscape side HUDs.
