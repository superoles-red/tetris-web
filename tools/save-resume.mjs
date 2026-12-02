#!/usr/bin/env node
// E2E сохранений полного режима: прогресс обязан сохраняться в КАЖДОЙ сессии,
// а не только в первой.
//
// Сценарий (реальный ROM, Chrome headless):
//   новая игра → поирать → выход в главное меню → reload → Continue →
//   поирать → выход → reload → Continue → поирать → выход.
// После каждой сессии слот в IndexedDB (tetris-web-runs / slots / run:<sha>)
// проверяется напрямую: savedAt обязан расти, frameCount чекпоинта — тоже,
// initial (снапшот старта партии) не должен теряться, а Continue после reload
// обязан восстанавливать последнюю сессию, а не первую.
//
// Запуск (сервер статики уже поднят, ROM не входит в репозиторий):
//   PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs \
//   ROM_PATH=/path/to/game.nes BASE_URL=http://127.0.0.1:8085/ \
//   node tools/save-resume.mjs
//
// Код возврата: 0 — все проверки PASS, 1 — есть FAIL/ошибка.

import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright-core');
const ROM_PATH = process.env.ROM_PATH;
const BASE_URL = process.env.BASE_URL ?? 'http://127.0.0.1:8085/';
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

if (!ROM_PATH) {
  console.error('Нужен ROM_PATH — путь к .nes (в репозитории ROM нет).');
  process.exit(2);
}

const sha = createHash('sha256').update(await readFile(ROM_PATH)).digest('hex');
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ru-RU' });
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push('pageerror ' + error.message));
page.on('console', (message) => {
  if (message.type() === 'error') pageErrors.push('console ' + message.text().slice(0, 160));
});

const menu = () => page.evaluate(() => document.getElementById('overlay').dataset.menu);
const scene = () => page.evaluate(() => document.getElementById('game').dataset.scene);

async function waitFor(read, timeout, what) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const value = await read().catch(() => null);
    if (value) return value;
    await page.waitForTimeout(120);
  }
  throw new Error('таймаут ожидания: ' + what);
}

/** Слот сохранения из IndexedDB: то, что увидит Continue после перезапуска. */
async function readSlot() {
  return page.evaluate(async ({ sha }) => {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('tetris-web-runs', 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const slot = await new Promise((resolve, reject) => {
        const request = db.transaction('slots', 'readonly').objectStore('slots').get('run:' + sha);
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error);
      });
      if (!slot) return null;
      return {
        savedAt: slot.info?.savedAt ?? null,
        level: slot.info?.level ?? null,
        id: slot.info?.id ?? null,
        owner: slot.info?.owner ?? null,
        frameCount: slot.checkpoint?.console?.frameCount ?? null,
        hasInitial: Boolean(slot.initial),
        initialFrame: slot.initial?.console?.frameCount ?? null,
      };
    } finally { db.close(); }
  }, { sha });
}

const exitKeyPresent = () => page.evaluate(
  (romSha) => Boolean(localStorage.getItem('tetris-web:exit:' + romSha)), sha);

async function waitHome() {
  await waitFor(async () => (await menu()) === 'home', 90000, 'главное меню');
  // «Играть» активна, когда движок готов (после reload — из IDB-кэша WASM).
  await waitFor(() => page.evaluate(() => !document.getElementById('play').disabled),
    90000, 'готовность движка');
}

async function startNewGame() {
  await page.locator('#play').click();
  if (await page.locator('#confirm-yes').isVisible().catch(() => false)) {
    await page.locator('#confirm-yes').click();
  }
  await waitFor(async () => (await menu()) === 'setup', 20000, 'экран настройки партии');
  await page.locator('#start').click();
  await waitFor(async () => (await scene()) === 'play', 40000, 'старт партии');
}

/** Играем ускоренно: «вниз» + повороты/сдвиги, чтобы фигуры реально падали. */
async function play(ms) {
  const end = Date.now() + ms;
  for (let i = 0; Date.now() < end; i++) {
    if (i % 7 === 0) await page.keyboard.press('ArrowLeft');
    else if (i % 7 === 3) await page.keyboard.press('ArrowRight');
    else if (i % 7 === 5) await page.keyboard.press('KeyZ');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(110);
  }
}

/** Выход из партии в главное меню так, как это делает игрок. */
async function exitToHome() {
  await page.keyboard.press('Escape');
  await waitFor(async () => (await menu()) === 'pause', 10000, 'пауза');
  await page.locator('#main-menu').click();
  await waitFor(async () => (await menu()) === 'confirm', 10000, 'подтверждение выхода');
  await page.locator('#confirm-yes').click();
  await waitFor(async () => (await menu()) === 'home', 10000, 'главное меню');
}

async function continueSavedRun() {
  await page.locator('#continue-run').click();
  await waitFor(async () => (await menu()) === 'confirm', 10000, 'подтверждение Continue');
  await page.locator('#confirm-yes').click();
  await waitFor(async () => (await scene()) === 'play', 30000, 'восстановленная партия');
}

const checks = [];
const check = (name, ok, detail = '') => checks.push({ name, ok, detail });

try {
  await page.goto(BASE_URL, { waitUntil: 'load' });
  await page.setInputFiles('#rom-file', ROM_PATH);
  await waitHome();

  // Сессия 1: новая партия. `initial` пишется первым сохранением.
  await startNewGame();
  await play(8000);
  await exitToHome();
  const s1 = await readSlot();
  check('сессия 1: слот сохранён', Boolean(s1));
  check('сессия 1: initial записан', s1?.hasInitial === true);
  check('сессия 1: initial — старт партии', (s1?.initialFrame ?? Infinity) < (s1?.frameCount ?? 0));

  // Сессия 2: Continue и ещё игра. Раньше здесь партия переставала сохраняться.
  await page.reload({ waitUntil: 'load' });
  await waitHome();
  await continueSavedRun();
  await play(8000);
  await exitToHome();
  const s2 = await readSlot();
  check('сессия 2: savedAt обновился', Boolean(s2) && s2.savedAt > s1.savedAt,
    `${s1.savedAt} → ${s2?.savedAt}`);
  check('сессия 2: чекпоинт продвинулся', (s2?.frameCount ?? 0) > (s1?.frameCount ?? 0) + 100,
    `${s1?.frameCount} → ${s2?.frameCount}`);
  check('сессия 2: initial не потерян', s2?.hasInitial === true);

  // Сессия 3: Continue после reload обязан восстановить сессию 2, затем новая игра.
  await page.reload({ waitUntil: 'load' });
  await waitHome();
  await continueSavedRun();
  // После Continue приложение сохраняет сразу (nextSaveAt = 0): по этому
  // снапшоту видно, какое состояние реально восстановлено.
  await page.waitForTimeout(1500);
  const restored = await readSlot();
  check('Continue восстановил сессию 2, а не первую',
    (restored?.frameCount ?? 0) > (s2?.frameCount ?? 0)
      && (restored?.frameCount ?? 0) > (s1?.frameCount ?? 0) + 100,
    `s1=${s1?.frameCount} s2=${s2?.frameCount} restored=${restored?.frameCount}`);
  await play(6000);
  await exitToHome();
  const s3 = await readSlot();
  check('сессия 3: savedAt снова обновился', Boolean(s3) && s3.savedAt > s2.savedAt,
    `${s2.savedAt} → ${s3?.savedAt}`);
  check('сессия 3: чекпоинт снова продвинулся', (s3?.frameCount ?? 0) > (s2?.frameCount ?? 0),
    `${s2?.frameCount} → ${s3?.frameCount}`);

  check('exit-бэкап очищен после Continue', (await exitKeyPresent()) === false);
  check('нет ошибок страницы', pageErrors.length === 0, pageErrors.slice(0, 4).join(' | '));
} catch (error) {
  check('сценарий дошёл до конца', false, String(error?.message ?? error));
} finally {
  await browser.close();
}

for (const { name, ok, detail } of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'} — ${name}${detail ? ` (${detail})` : ''}`);
}
const failed = checks.filter((item) => !item.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} PASS`);
if (pageErrors.length) console.log('ошибки страницы:', pageErrors.slice(0, 6));
process.exit(failed.length ? 1 : 0);
