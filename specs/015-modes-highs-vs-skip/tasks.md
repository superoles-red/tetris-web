# Tasks: modes, highs, VS skip, layout

- [x] T001 Ландшафт: «Другой файл» под окном, окно компактное и влезает — PASS
      (panel 67…382, footer 402…428 при 430)
- [x] T002 Solo: игровая область приподнята, как в VS — PASS (`/tmp/uu-solo.png`)
- [x] T003 VS: хайскор режима сверху + LEVEL — PASS (`/tmp/uu-vs.png`)
- [x] T004 WITH: хайскор режима сверху — PASS (`/tmp/uu-with.png`)
- [x] T005 Хайскоры отдельно по режимам (1P/VS/WITH) — PASS (100/200/300)
- [x] T006 Рекорды: общий хайскор + у каждого рекорда режим — PASS
      (`/tmp/uu-records.png`: «РЕКОРД: 300», метки режимов)
- [x] T007 Поворот экрана: канва совпадает с CSS (932×430 / 430×932) — PASS
- [x] T008 VS: ускорение ×10 после проигрыша и кнопка «ПРОПУСТИТЬ» к рекордам —
      реализовано (engine.setSpeed, updateFastForward); нужен игровой плейтест
- [x] T009 139 tests, self-play PASS, build OK
