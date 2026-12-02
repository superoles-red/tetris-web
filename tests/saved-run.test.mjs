import test from 'node:test';
import assert from 'node:assert/strict';
import { pickRestoreState, RunStore, saveOnExit } from '../saved-run.js';

const slot = { info: { id: 'run-1', owner: 'owner-a' }, checkpoint: 'slot-cp', initial: 'init' };

test('Continue использует exit-бэкап только от той же партии', () => {
  const backup = { info: { id: 'run-1', owner: 'owner-a' }, checkpoint: 'exit-cp' };
  const picked = pickRestoreState(slot, backup);
  assert.equal(picked.checkpoint, 'exit-cp');
  assert.equal(picked.consumedOwner, 'owner-a');
  assert.equal(picked.staleBackup, false);
});

test('exit-бэкап от другой партии игнорируется (не подменяет WITH на solo)', () => {
  const stale = { info: { id: 'old-solo', owner: 'owner-x' }, checkpoint: 'solo-cp' };
  const picked = pickRestoreState(slot, stale);
  assert.equal(picked.checkpoint, 'slot-cp');
  assert.equal(picked.consumedOwner, null);
  assert.equal(picked.staleBackup, true);
  assert.equal(picked.info.id, 'run-1');
});

test('Continue без exit-бэкапа берёт слот', () => {
  const picked = pickRestoreState(slot, null);
  assert.equal(picked.checkpoint, 'slot-cp');
  assert.equal(picked.staleBackup, false);
});

test('Нет слота — восстанавливать нечего', () => {
  assert.equal(pickRestoreState(null, null), null);
});

import { opponentFromRam } from '../src/byop/full-mode.js';

test('Режим из RAM картриджа: 0/3/4', () => {
  assert.equal(opponentFromRam(0), 'solo');
  assert.equal(opponentFromRam(3), 'vs');
  assert.equal(opponentFromRam(4), 'with');
  assert.equal(opponentFromRam(undefined), 'solo');
});

// --- жизненный цикл сохранений на фейковых IndexedDB/localStorage -----------
// Регрессия: после Continue партия больше не сохранялась, потому что (1) слот
// терял `initial` → runStart=null, (2) слот не переходил к owner новой вкладки.
// Тесты гоняют настоящий RunStore без браузера.

const SHA = 'a'.repeat(64);
const EXIT_KEY = 'tetris-web:exit:' + SHA;
const runInfo = (owner, savedAt = 1) => ({ id: 'run-1', owner, savedAt, level: 0 });

/** localStorage-заглушка: настоящий saved-run.js читает глобальный localStorage. */
function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
  };
}

/** Транзакция фейковой IndexedDB: запросы выполняются в порядке очереди. */
class FakeTransaction {
  constructor(db) {
    this.db = db;
    this.queue = [];
    this.oncomplete = null;
    this.onabort = null;
  }

  objectStore() {
    return {
      get: (key) => this.request((data) => (data.has(key) ? structuredClone(data.get(key)) : undefined)),
      put: (value, key) => this.request((data) => { data.set(key, structuredClone(value)); }),
      delete: (key) => this.request((data) => { data.delete(key); }),
    };
  }

  request(apply) {
    const request = {};
    this.queue.push(() => {
      request.result = apply(this.db.data);
      request.onsuccess?.({ target: request });
    });
    return request;
  }

  run() {
    while (this.queue.length) this.queue.shift()();
    this.oncomplete?.();
  }
}

class FakeDb {
  constructor() {
    this.data = new Map();
  }

  transaction() {
    const tx = new FakeTransaction(this);
    // RunStore успевает повесить oncomplete и вызвать operation в этом же
    // синхронном блоке, поэтому транзакцию запускаем микрозадачей позже.
    queueMicrotask(() => tx.run());
    return tx;
  }
}

function newRunStore() {
  globalThis.localStorage = memoryStorage();
  return new RunStore(new FakeDb(), SHA);
}

test('initial не теряется на периодических сохранениях', async () => {
  const store = newRunStore();
  await store.save(runInfo('owner-a'), 'cp-1', 'initial-state');
  await store.save(runInfo('owner-a', 2), 'cp-2');
  const slot = await store.readSlot();
  assert.equal(slot.checkpoint, 'cp-2');
  assert.equal(slot.initial, 'initial-state');
});

test('Continue отдаёт initial и переводит слот на owner новой вкладки', async () => {
  const store = newRunStore();
  await store.save(runInfo('owner-a'), 'cp-1', 'initial-state');
  const taken = await store.take('run-1', 'owner-b');
  assert.equal(taken.info.owner, 'owner-b');
  assert.equal(taken.checkpoint, 'cp-1');
  assert.equal(taken.initial, 'initial-state');
  const slot = await store.readSlot();
  assert.equal(slot.info.owner, 'owner-b');
  assert.equal(slot.initial, 'initial-state');
});

test('после Continue сохранения текущей вкладки проходят', async () => {
  const store = newRunStore();
  await store.save(runInfo('owner-a'), 'cp-1', 'initial-state');
  const taken = await store.take('run-1', 'owner-b');
  await store.save({ ...taken.info, savedAt: 2 }, 'cp-2');
  const slot = await store.readSlot();
  assert.equal(slot.info.owner, 'owner-b');
  assert.equal(slot.checkpoint, 'cp-2');
  assert.equal(slot.info.savedAt, 2);
  assert.equal(slot.initial, 'initial-state');
});

test('старый слот без initial не блокирует сохранения после Continue', async () => {
  const store = newRunStore();
  // Так выглядит слот, испорченный прошлой версией: initial затёрт нулём.
  await store.save(runInfo('owner-a'), 'cp-1');
  const taken = await store.take('run-1', 'owner-b');
  assert.equal(taken.initial, null);
  await store.save({ ...taken.info, savedAt: 2 }, 'cp-2');
  const slot = await store.readSlot();
  assert.equal(slot.checkpoint, 'cp-2');
});

test('вкладка от заменённой партии не перезаписывает слот после Continue', async () => {
  const store = newRunStore();
  await store.save(runInfo('owner-a'), 'cp-1', 'initial-state');
  await store.take('run-1', 'owner-b');
  await store.save({ ...runInfo('owner-a', 9) }, 'cp-old-tab');
  const slot = await store.readSlot();
  assert.equal(slot.info.owner, 'owner-b');
  assert.equal(slot.checkpoint, 'cp-1');
});

test('exit-бэкап подхватывается Continue и очищается', async () => {
  const store = newRunStore();
  await store.save(runInfo('owner-a'), 'cp-slot', 'initial-state');
  saveOnExit(SHA, runInfo('owner-a', 2), 'cp-exit');
  assert.ok(globalThis.localStorage.getItem(EXIT_KEY));
  const taken = await store.take('run-1', 'owner-b');
  assert.equal(taken.checkpoint, 'cp-exit');
  assert.equal(taken.initial, 'initial-state');
  assert.equal(globalThis.localStorage.getItem(EXIT_KEY), null);
  const slot = await store.readSlot();
  assert.equal(slot.info.owner, 'owner-b');
  assert.equal(slot.checkpoint, 'cp-exit');
});

test('устаревший exit-бэкап чужой партии не подменяет слот и очищается', async () => {
  const store = newRunStore();
  await store.save(runInfo('owner-a'), 'cp-slot', 'initial-state');
  saveOnExit(SHA, { id: 'run-other', owner: 'owner-x', savedAt: 5 }, 'cp-stale');
  const taken = await store.take('run-1', 'owner-b');
  assert.equal(taken.checkpoint, 'cp-slot');
  assert.equal(taken.info.id, 'run-1');
  assert.equal(globalThis.localStorage.getItem(EXIT_KEY), null);
});

