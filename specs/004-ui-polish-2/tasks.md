# Tasks: UI polish round 2

- [x] T001 Gear ×2 — PASS (68×68 px; `/tmp/p3-home.png`)
- [x] T002 Centered windows / no bottom strip — PASS (panel top=bottom=206.8 px;
      controls bottom gap 6 px; canvas to 932; `/tmp/p3-home.png`, `/tmp/q-game.png`)
- [x] T003 Remove "Done" note — PASS (`.installed-note` absent; `/tmp/p3-settings.png`)
- [x] T004 Game windows centered — PASS (pause dialog centered; `/tmp/p3-pause.png`)
- [x] T005 No About in pause; no Another ROM in pause settings — PASS
      (`#pause-legal` hidden, footer hidden; `/tmp/p3-pause.png`, `/tmp/p3-pause-settings.png`)
- [x] T006 High score above well in solo portrait only — PASS (`/tmp/q-game.png`,
      VS/WITH without garbage: `/tmp/r-vs.png`, `/tmp/r-with.png`)
- [x] T007 Records font parity RU/EN (built-in digits, game font) — PASS
      (`/tmp/p3-records-ru.png`; computed font TengenTap)
- [x] T008 Rectangular pause button portrait 38×116, layout reserves height — PASS
      (`/tmp/q-game.png`; measured)
- [x] T009 136 tests, self-play PASS, build OK
