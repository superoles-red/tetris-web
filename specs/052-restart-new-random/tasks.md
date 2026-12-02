# Tasks: «Заново» — новая случайная партия

- [x] T001 RED: браузерный E2E на реальном ROM воспроизводит баг — после
      RESTART те же seed и фигуры (`3,4,1,2,6,4`, seed `5f7c`) — PASS.
- [x] T002 `src/byop/full-mode.js`: `reseedGame()` обновляет `$0034/$0035`,
      `$005A/$005B`, `$005C/$005D`, `$005E/$005F` — PASS.
- [x] T003 `app.js`: `restart()` вызывает `reseedGame()` после
      `restoreStart(runStart)` — PASS.
- [x] T004 Юнит-тесты `tests/full-mode.test.mjs` — 4/4 PASS; полный
      `npm test` — 151/151 PASS.
- [x] T005 GREEN: браузерный E2E — три партии, разные seed и фигуры — PASS.
- [x] T006 `node tools/build-site.mjs` — PASS.
- [x] T007 Коммит, PR, CI, merge в `main`, Pages deploy и проверка живого
      сайта — PASS.
