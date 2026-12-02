import test from 'node:test';
import assert from 'node:assert/strict';
import { reseedGame } from '../src/byop/full-mode.js';

const ADDRESSES = [0x0034, 0x005a, 0x005c, 0x005e];

function fakeNes() {
  return { cpu: { mem: new Uint8Array(0x10000) } };
}

test('reseedGame: новый seed попадает во все копии генератора', () => {
  const nes = fakeNes();
  assert.equal(reseedGame(nes, () => 0.5), true);
  for (const address of ADDRESSES) {
    assert.equal(nes.cpu.mem[address], 0x00, `младший байт $${address.toString(16)}`);
    assert.equal(nes.cpu.mem[address + 1], 0x80, `старший байт $${address.toString(16)}`);
  }
});

test('reseedGame: нулевой seed не выбирается', () => {
  const nes = fakeNes();
  let calls = 0;
  assert.equal(reseedGame(nes, () => (calls++ === 0 ? 0 : 0.25)), true);
  assert.equal(calls, 2);
  assert.equal(nes.cpu.mem[0x0034] | (nes.cpu.mem[0x0035] << 8), 0x4000);
});

test('reseedGame: 16-битное значение на границе диапазона', () => {
  const nes = fakeNes();
  assert.equal(reseedGame(nes, () => 0.999999), true);
  const seed = nes.cpu.mem[0x0034] | (nes.cpu.mem[0x0035] << 8);
  assert.ok(seed >= 1 && seed <= 0xffff, `seed вне 16 бит: ${seed}`);
});

test('reseedGame: без RAM ничего не падает', () => {
  assert.equal(reseedGame(null), false);
  assert.equal(reseedGame({}), false);
});
