# Tasks: UI polish round

- [x] T001 Settings: ROM switch below panel as small text link — PASS
      (footer bbox y=727 below panel bottom; font 10.5px; `/tmp/g-settings.png`)
- [x] T002 Frame corners: left corners are correct mirrors — PASS
      (border L/R mirror diff 0.01; `/tmp/g-settings.png`)
- [x] T003 Home gear above the title art — PASS (`/tmp/f-home.png`)
- [x] T004 Pause button slightly higher — PASS (`top: 8px`; `/tmp/g-game.png`)
- [x] T005 Down button ~2× taller in portrait — PASS (56×112 px, ratio 2.0; `/tmp/g-game.png`)
- [x] T006 No dark bottom strip: canvas to bottom edge, controls 6px gap, simulated safe-area
      — PASS (zero fully black rows at bottom; `/tmp/g-game.png`)
- [x] T007 136 unit tests, self-play PASS, build OK
