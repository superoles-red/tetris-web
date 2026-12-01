import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [css, controls, compositor] = await Promise.all([
  readFile(new URL('../style.css', import.meta.url), 'utf8'),
  readFile(new URL('../controls.css', import.meta.url), 'utf8'),
  readFile(new URL('../compositor.js', import.meta.url), 'utf8')
]);

test('адаптивная раскладка: переменные для разных пропорций экрана', () => {
  // Информация и кнопка «вниз» не пересекаются на разных экранах.
  assert.match(compositor, /--down-avoid-top/);
  assert.match(controls, /--down-h:/);
  assert.match(controls, /--down-avoid-top/);
  // HIGH SCORE в ландшафте позиционируется через safe-area.
  assert.match(compositor, /--high-left/);
  assert.match(compositor, /--high-width/);
  assert.match(css, /--high-left/);
  // Планшетные/узкие экраны имеют отдельные правила.
  assert.match(css, /min-width: 700px/);
  assert.match(css, /max-width: 380px/);
  assert.match(controls, /min-width: 600px/);
  // Невысокая ландшафтная обложка компактная.
  assert.match(css, /max-height: 520px/);
});
