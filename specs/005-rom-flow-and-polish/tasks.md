# Tasks: ROM flow and polish round 3

- [x] T001 Another ROM "No" returns to previous window — PASS (E2E: after No menu=settings)
- [x] T002 Another ROM "Yes" + cancel picker returns to previous window, no dead screen —
      PASS (E2E: menu=settings, cover hidden; `/tmp/t-after-rom-cancel.png`)
- [x] T003 Continue preserved — PASS (visible before/after cancel; slot not cleared)
- [x] T004 Pause button wide/low 116×38, layout reserves height — PASS (`/tmp/v-game.png`)
- [x] T005 No black bottom strip; pattern on root/canvas to bottom — PASS
      (0 black rows, bottom mean 46; `/tmp/v-game.png`)
- [x] T006 Records RU/EN parity: built-in digits in ROM forms, uppercase names, game font —
      PASS (`/tmp/w-records-ru.png`, `/tmp/w-records-en.png`)
- [x] T007 136 tests, self-play PASS, build OK, Pages deploy OK
