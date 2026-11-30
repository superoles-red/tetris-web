import test from 'node:test';
import assert from 'node:assert/strict';

const storage = new Map();
globalThis.localStorage = {
  getItem: key => (storage.has(key) ? storage.get(key) : null),
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: key => storage.delete(key)
};

const {
  loadModeHighs, bumpModeHigh, bestForMode, loadRecords, addRecord, recordsKey
} = await import('../rankings.js');

const sha = 'abc123';

test('рекорды: режим сохраняется и читается', () => {
  storage.clear();
  const record = { language: 'ru', score: 120, lines: 3, name: 'ТЕСТ', mode: 'vs' };
  const list = addRecord(sha, record, []);
  assert.equal(list[0].mode, 'vs');
  const loaded = loadRecords(sha);
  assert.equal(loaded[0].mode, 'vs');
});

test('рекорды: общий хайскор и лучший результат по режиму', () => {
  storage.clear();
  const records = [
    { language: 'ru', score: 300, lines: 5, name: 'ВВВ', mode: 'with' },
    { language: 'ru', score: 200, lines: 3, name: 'ВС', mode: 'vs' },
    { language: 'ru', score: 100, lines: 1, name: 'СОЛО', mode: 'solo' }
  ];
  localStorage.setItem(recordsKey(sha), JSON.stringify(records));
  assert.equal(bestForMode(records, 'solo'), 100);
  assert.equal(bestForMode(records, 'vs'), 200);
  assert.equal(bestForMode(records, 'with'), 300);
  assert.equal(Math.max(...records.map(entry => entry.score)), 300);
});

test('рекорды: хайскоры хранятся отдельно по режимам', () => {
  storage.clear();
  bumpModeHigh(sha, 'solo', 50);
  bumpModeHigh(sha, 'vs', 70);
  bumpModeHigh(sha, 'vs', 60);
  const highs = loadModeHighs(sha);
  assert.deepEqual(highs, { solo: 50, vs: 70, with: 0 });
});
