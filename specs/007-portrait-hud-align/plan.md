# Plan: portrait HUD alignment

1. `controls.css`: portrait `--pause-size` ≈ 51 px, square pause positioned by
   `--pause-top`; down width `key-height * 1.25`; WITH down 56×92.
2. `compositor.js`: measure the real pause height; `pauseTop` = safe top + pad;
   `topLine` = pause bottom; set `--pause-top` / `--portrait-top-line`; draw HIGH SCORE in
   the pause band; well starts at `topLine`.
3. `style.css`: `#machine` height `100dvh`; brighter dim block pattern on root/canvas so
   the bottom edge reads as background, not black.
