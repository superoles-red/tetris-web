# Tasks: buttons out of safe area, content lower, landscape restored

- [x] T001 Кнопки в портрете приподняты: ряд на safe-bottom + 20px, «вниз» сохраняет отступ — PASS
- [x] T002 Игровой контент (high score/колодец/инфо/враг/статистика) опущен на 12px,
      пауза на месте — PASS (`contentTop 127`, pause bottom 115; `/tmp/aa-portrait.png`)
- [x] T003 Ландшафт восстановлен: meta height и растяжение машины только в портрете — PASS
      (`/tmp/aa-landscape.png`)
- [x] T004 136 tests, self-play PASS, build OK
