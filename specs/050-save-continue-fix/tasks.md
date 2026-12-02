# Tasks: сохранение прогресса после Continue

- [x] T001 Юнит-тесты жизненного цикла сохранения (RED на старом `saved-run.js`):
      `initial` не теряется; после `take()` новые `save()` проходят; чужая
      вкладка не перезаписывает слот; exit-бэкап подхватывается и очищается. —
      PASS: старый код 6/12 fail, новый 12/12 pass.
- [x] T002 `saved-run.js`: `save()` сохраняет `initial`; `take()` пишет слот с
      текущим `owner`; `RunStore` экспортируется для тестов — PASS.
- [x] T003 `app.js`: `saveCurrentRun()` работает после Continue (без `runStart`) — PASS.
- [x] T004 `tools/save-resume.mjs`: E2E на реальном ROM, три цикла
      «поиграл → вышел → Continue», `savedAt` растёт, Continue берёт последнюю
      сессию — PASS: fix 11/11, `main` 3/11 (RED).
- [x] T005 `node --test` (147/147), `tools/build-site.mjs`, CPU conformance и
      differential — PASS.
- [x] T006 E2E-сигнатура RED на старом коде зафиксирована (таблица в spec.md,
      `/tmp/save-resume-red-app.txt`) — PASS.
- [x] T007 PLANS.md, коммит `a31836f` в `dsh/save-continue-fix`, PR
      [#80](https://github.com/superoles-red/tetris-web/pull/80), CI зелёный — PASS.
- [x] T008 Влито в `main` (`7c51715`), Pages задеплоен; production-E2E
      (`tools/save-resume.mjs` против живого URL) 11/11 PASS, апгрейд с
      испорченного слота 8/8 PASS — PASS.
