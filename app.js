// BYOP-оболочка: карточка игры → шаг 1 «Добавить ROM» → паспорт дампа →
// шаг 2 «Установить игру» → главное меню → игра. Движок (src/nes/engine.js)
// компилирует код из ROM игрока; здесь ни байта игровых данных.
import { Engine } from './src/nes/engine.js';
import { Compositor } from './compositor.js';
import { bindControls } from './controls.js';
import { initInstall } from './install.js';
import { translations, preferredLanguage, formatText } from './locale.js';
import { bindPhoneInsets } from './viewport.js';
import { openSavedRun, saveOnExit, clearExitBackup } from './saved-run.js';
import {
  loadRecords, addRecord, clearRecords, recordName, limitRecordName,
  seedRanking, editingRecord, readRankedResult, recordsKey,
  loadModeHighs, bumpModeHigh, bestForMode
} from './rankings.js';
import { openStore } from './src/byop/store.js';
import {
  loadDumpCatalog, inspectRomFile, checkRomFileMeta, refusalText,
  formatBytes, modeTextKey, MODE_FULL
} from './src/byop/passport.js';
import {
  readScene, enteringInitials, gameOverReady, endGameWait, createSoloStart,
  isMenuScene, isRunScene, opponentFromRam, SETUP_LEVELS, SETUP_HANDICAPS
} from './src/byop/full-mode.js';
import { saveMenuCheckpoint, restoreMenuCheckpoint } from './src/byop/menu-checkpoint.js';
import { frameToDataUrl, isUsableCoverFrame, coverDataUrlIsUsable } from './src/byop/cover.js';
import { applyGameSkin } from './src/byop/game-skin.js';
import { extractNesFromZip, looksLikeZip } from './src/byop/zip.js';

bindPhoneInsets();

const byId = (id) => document.getElementById(id);
let updateReloadTimer = 0;
let updateToastTimer = 0;
const runMode = () => (settings.opponent === 'vs' || settings.opponent === 'with' ? settings.opponent : 'solo');
function modeHighScore() {
  if (!rom) return 0;
  const mode = runMode();
  return Math.max(loadModeHighs(rom.sha)[mode], bestForMode(records, mode));
}
function updateLiveHigh() {
  const el = byId('live-high');
  if (!el) return;
  const portrait = window.matchMedia('(orientation: portrait)').matches;
  // В портрете — всегда; в ландшафте solo-панель есть в кадре, а для VS/WITH
  // своего хайскора в кадре нет — рисуем оверлеем.
  const visible = mode === MODE_FULL && view === 'game' && Boolean(rom) &&
    ['solo', 'vs', 'with'].includes(runMode()) &&
    (portrait || runMode() !== 'solo');
  el.hidden = !visible;
  if (visible) el.textContent = `${t.highScore}\n${modeHighScore()}`;
}
const SETTINGS_KEY = 'tetris-web:settings';
const INSTALL_CHOICE_KEY = 'tetris-web:install-choice';
const SAVE_INTERVAL = 6000;
const SHUFFLE = 'shuffle';
const TRACKS = [1, 2, 3, 4];
const VOLUMES = [0, 10, 25, 50, 100];
const MENU_MUSIC_VIEWS = new Set(['cover', 'install-help', 'home', 'setup', 'confirm', 'records']);
const VIEW_ELEMENTS = {
  cover: 'cover-screen',
  'install-help': 'install-help',
  home: 'home-menu',
  setup: 'setup-menu',
  pause: 'pause-menu',
  settings: 'settings-menu',
  records: 'records-menu',
  'record-edit': 'record-edit-menu',
  'record-confirm': 'record-confirm-menu',
  confirm: 'confirm-menu',
  legal: 'legal-screen',
  'rom-help': 'rom-help',
  'install-cover': 'install-cover'
};
const FOCUS_ORDER = {
  cover: 'step-rom', 'install-help': 'install-help-continue',
  home: 'play', setup: 'start', pause: 'resume', settings: 'settings-back',
  records: 'records-back', 'record-edit': 'record-edit-title', 'record-confirm': 'record-confirm-no',
  confirm: 'confirm-no', legal: 'legal-back', 'rom-help': 'rom-help-back',
  'install-cover': 'install-cover-legal'
};
const BUTTON_LABELS = { left: 'ariaLeft', right: 'ariaRight', down: 'ariaDown', a: 'ariaA', b: 'ariaB' };
const PLATFORM_KEYS = {
  ios: 'installHelpIos', chrome: 'installHelpChrome', samsung: 'installHelpSamsung',
  safari: 'installHelpSafari', desktop: 'installHelpDesktop'
};
const BINDINGS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down',
  ArrowUp: 'a', KeyX: 'a', KeyZ: 'b'
};
const MAX_ROM_BYTES = 16 * 1024 * 1024;
const runId = () => globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random();

// --- состояние -------------------------------------------------------------
const settings = {
  opponent: 'solo',
  language: preferredLanguage(),
  level: 0,
  handicap: 0,
  track: SHUFFLE,
  sound: 100,
  musicVolume: 100
};
let t = translations[settings.language];
let view = 'cover';
let settingsReturn = 'home';
let legalReturn = 'cover';
let store = null;
let storeError = null;
let installer = null;
let engine = null;
let engineState = 'idle'; // idle | loading | ready | error
let engineError = null;
let loaded = false;
let rom = null; // { sha, name, size, bytes, profile }
let mode = null; // 'full' | 'compatible'
let coverDataUrl = null;
let coverBusy = false;
let storageWarning = null;
let romError = null;
let cardBusyText = null;
let pendingRecord = null;
let recordsAfterGame = false;
let activeScene = 'boot';
let runStart = null;
let menuBase = null;
let menuCheckpointSaved = false;
let observedEnd = false;
let records = [];
let savedInfo = null;
let confirmIntent = null;
let confirmReturn = 'home';
// Какой полный режим запускали последним (для чистого старта при смене режима).
let lastFullOpponent = null;
let runClockStart = 0;
let vsPlayerLost = false;
let topFilledFrames = 0;
let playerMissingFrames = 0;
let lastVsResult = null;
let pendingVsRecord = null;
let vsLostConfirmed = false;
let suppressMenuMusic = false;
let runStore = null;
let activeRun = null;
let nextSaveAt = 0;
let savePending = 0;
let saveRevision = 0;
let pageLeaving = false;
let menuMusicUnlocked = false;
let rawFrames = 0;
let coverScene = null;
let coverSceneFrames = 0;
let coverStreak = 0;
let skinApplied = false;
let titleFrame = null;
let playFrame = null;
let titleArtUrl = null;
const owner = runId();
const heldInputs = new Map();
const refreshChoices = [];
const padButtons = new Map([...document.querySelectorAll('[data-button]')].map(node => [node.dataset.button, node]));
const game = byId('game');
const overlay = byId('overlay');
const notice = byId('notice');
const afterGame = byId('after-game');
const gameOverNext = byId('game-over-next');
const resultBar = byId('result-bar');
const recordInput = byId('record-input');
const recordsTable = byId('records-table');
const renderer = new Compositor(byId('picture'), resultBar);
const controls = bindControls({ pad: document.querySelector('.pad'), setInput, pause });

// --- загрузочный сплэш -----------------------------------------------------
const splash = byId('splash');
function hideSplash() {
  if (!splash || splash.classList.contains('done')) return;
  splash.classList.add('done');
}
function updateSplash() {
  byId('splash-title').textContent = 'TETRIS';
  byId('splash-note').textContent = t.loading ?? 'LOADING…';
}
// Страховка: сплэш не должен залипнуть ни при какой ошибке.
setTimeout(hideSplash, 8000);

// --- титульная анимация: записанный цикл кадров (без нагрузки на CPU) ---
// Картридж рисует разные салюты в разных местах; записываем ~10 секунд
// анимации в виде индексов палитры (иначе память раздувается).
const TITLE_CAPTURE_FRAMES = 600; // кадров картриджа (~10 c)
const TITLE_CAPTURE_STEP = 2;     // сохраняем каждый второй кадр
let titleLoop = null;   // { palette: Uint32Array, frames: Uint8Array[] }
let titleLoopRaf = 0;

function captureTitleLoop() {
  if (mode !== MODE_FULL || !engine || engineState !== 'ready') return;
  titleLoop = null;
  const palette = [];
  const lookup = new Map();
  const frames = [];
  try {
    for (let i = 0; i < TITLE_CAPTURE_FRAMES; i++) {
      engine.nes.frame();
      if (i % TITLE_CAPTURE_STEP !== 0) continue;
      const buffer = engine.nes.ppu.buffer;
      const index = new Uint8Array(256 * 240);
      for (let j = 0; j < index.length; j++) {
        const color = buffer[j] >>> 0;
        let value = lookup.get(color);
        if (value === undefined) {
          if (palette.length >= 256) { value = 0; lookup.set(color, 0); }
          else { value = palette.length; palette.push(color); lookup.set(color, value); }
        }
        index[j] = value;
      }
      frames.push(index);
    }
  } catch { titleLoop = null; return; }
  titleLoop = { palette: Uint32Array.from(palette), frames };
}

function startTitleAnimation() {
  if (view !== 'home' || mode !== MODE_FULL || engineState !== 'ready' || !rom) return;
  const canvas = byId('art-canvas');
  if (!canvas) return;
  if (titleLoopRaf) return;
  if (!titleLoop) captureTitleLoop();
  canvas.hidden = false;
  byId('art').hidden = false;
  const image = byId('art-image');
  if (image) image.hidden = true;
  canvas.width = 256;
  canvas.height = 240;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  let imageData = null;
  let pixels = null;
  let index = 0;
  let last = 0;
  const draw = () => {
    if (!titleLoop) return;
    const frame = titleLoop.frames[index];
    index = (index + 1) % titleLoop.frames.length;
    if (!frame) return;
    if (!imageData) { imageData = ctx.createImageData(256, 240); pixels = new Uint32Array(imageData.data.buffer); }
    const palette = titleLoop.palette;
    // Правая кромка титульной рамки полная (16 px), левая — 8 px + чёрное поле.
    // Строим левую кромку как зеркало правой: обе стороны одинаковые,
    // без дублирования и чёрной полосы.
    for (let y = 0; y < 240; y++) {
      const row = y * 256;
      for (let x = 0; x < 16; x++) {
        pixels[row + x] = 0xff000000 | palette[frame[row + (255 - x)]];
      }
      for (let x = 16; x < 256; x++) {
        pixels[row + x] = 0xff000000 | palette[frame[row + x]];
      }
    }
    ctx.putImageData(imageData, 0, 0);
  };
  const loop = (time) => {
    if (view !== 'home') { titleLoopRaf = 0; return; }
    if (time - last >= 33) { last = time; draw(); }
    titleLoopRaf = requestAnimationFrame(loop);
  };
  draw();
  titleLoopRaf = requestAnimationFrame(loop);
}

function stopTitleAnimation() {
  if (titleLoopRaf) cancelAnimationFrame(titleLoopRaf);
  titleLoopRaf = 0;
  const canvas = byId('art-canvas');
  if (canvas) canvas.hidden = true;
  const image = byId('art-image');
  if (image && titleArtUrl) image.hidden = false;
}

// --- настройки -------------------------------------------------------------
function loadSettings() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)); } catch { /* опционально */ }
  if (!saved || typeof saved !== 'object') return;
  if (saved.language === 'ru' || saved.language === 'en') settings.language = saved.language;
  if (['solo', 'vs', 'with'].includes(saved.opponent)) settings.opponent = saved.opponent;
  if (SETUP_LEVELS.includes(saved.level)) settings.level = saved.level;
  if (SETUP_HANDICAPS.includes(saved.handicap)) settings.handicap = saved.handicap;
  if (saved.track === SHUFFLE || TRACKS.includes(saved.track)) settings.track = saved.track;
  if (VOLUMES.includes(saved.sound)) settings.sound = saved.sound;
  if (VOLUMES.includes(saved.musicVolume)) settings.musicVolume = saved.musicVolume;
}

function persistSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      language: settings.language, opponent: settings.opponent,
      level: settings.level, handicap: settings.handicap,
      track: settings.track, sound: settings.sound, musicVolume: settings.musicVolume
    }));
  } catch { /* приватный режим */ }
}

function installChoice() {
  try { return localStorage.getItem(INSTALL_CHOICE_KEY); } catch { return null; }
}
function setInstallChoice(value) {
  try { localStorage.setItem(INSTALL_CHOICE_KEY, value); } catch { /* не страшно */ }
}
function installResolved() {
  if (installer?.installed || installer?.standalone) return true;
  const choice = installChoice();
  return choice === 'browser' || choice === 'installed';
}

// --- локализация и общие помощники -----------------------------------------
function localize() {
  t = translations[settings.language];
  document.documentElement.lang = settings.language;
  document.title = t.pageTitle;
  for (const node of document.querySelectorAll('[data-i18n]')) {
    const key = node.dataset.i18n;
    if (typeof t[key] === 'string') node.textContent = t[key];
  }
  byId('machine').setAttribute('aria-label', t.ariaMachine);
  if (typeof renderInstallSteps === 'function') renderInstallSteps();
  game.setAttribute('aria-label', t.ariaGame);
  overlay.setAttribute('aria-label', t.ariaOverlay);
  byId('picture').setAttribute('aria-label', t.ariaField);
  document.querySelector('.pad').setAttribute('aria-label', t.ariaControls);
  byId('pause-key').setAttribute('aria-label', t.ariaPause);
  byId('home-settings').setAttribute('aria-label', t.ariaSettings);
  byId('home-settings').title = t.ariaSettings;
  const shortcuts = { left: '←', right: '→', down: '↓', a: 'X / ↑', b: 'Z' };
  for (const [key, node] of padButtons) {
    node.setAttribute('aria-label', t[BUTTON_LABELS[key]]);
    node.title = t[BUTTON_LABELS[key]] + ' · ' + shortcuts[key];
  }
  for (const button of byId('language-switch').querySelectorAll('button')) {
  button.addEventListener('click', () => {
    const code = button.dataset.language;
    if (code !== settings.language) applyLanguage(code);
  });
}
for (const button of byId('settings-languages').querySelectorAll('button')) {
    const code = button.dataset.language;
    button.textContent = code === 'ru' ? 'РУС' : 'ENG';
    button.setAttribute('aria-label', code === 'ru' ? t.langRussian : t.langEnglish);
    button.setAttribute('aria-pressed', String(code === settings.language));
  }
  for (const refresh of refreshChoices) refresh();
}

function applyLanguage(language, { persist = true } = {}) {
  settings.language = language === 'ru' ? 'ru' : 'en';
  if (persist) persistSettings();
  localize();
  renderAll();
  if (engine && engineState === 'ready') {
    if (mode === MODE_FULL) void refreshSkin({ force: true });
    if (view === 'game') {
      // Игровые подписи берутся из ROM, интерфейс двигается сразу.
      renderer.resize();
    }
  }
}

function setCardStatus(text) {
  cardBusyText = text || null;
  if (view === 'cover') renderCard();
}

function formatErrorDetail(error) {
  const detail = error?.detail ?? error?.message ?? (error === null || error === undefined ? '' : String(error));
  return detail.length > 140 ? detail.slice(0, 137) + '…' : detail;
}

function romErrorText(result) {
  if (!result) return '';
  switch (result.code) {
    case 'storage-quota': return t.errStorageQuota;
    case 'storage-blocked': return t.errStorageBlocked;
    case 'storage': return formatText(t.errStorage, { detail: formatErrorDetail(result) });
    default: return refusalText(result, t);
  }
}

function storageRefusal(error) {
  const code = error?.code === 'quota' ? 'storage-quota' : error?.code === 'blocked' ? 'storage-blocked' : 'storage';
  return { ok: false, code, detail: error?.detail ?? error?.message ?? '' };
}

// --- установка -------------------------------------------------------------
const INSTALL_STEP_ICONS = {
  safari: '<svg viewBox="0 0 24 24" class="step-icon" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1b8ff0"/><circle cx="12" cy="12" r="7.6" fill="#eaf7ff"/><path d="M15.9 7.4l-3.1 5.6-5.6 3.1 3.1-5.6z" fill="#ff3b30"/></svg>',
  chrome: '<svg viewBox="0 0 24 24" class="step-icon" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff"/><path d="M12 2a10 10 0 019.6 7.3H12z" fill="#ea4335"/><path d="M21.6 9.3A10 10 0 0112 22v-9.7z" fill="#34a853"/><path d="M12 22A10 10 0 012.4 9.3H12z" fill="#fbbc05"/><circle cx="12" cy="12" r="3.8" fill="#4285f4"/></svg>',
  share: '<svg viewBox="0 0 24 24" class="step-icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v11"/><path d="M8.5 6.5L12 3l3.5 3.5"/><path d="M6 11v8h12v-8"/></svg>',
  home: '<svg viewBox="0 0 24 24" class="step-icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>'
};

function renderInstallSteps() {
  const steps = [t.installStep1, t.installStep2, t.installStep3, t.installStep4];
  steps.forEach((text, index) => {
    const node = byId(`install-step-${index + 1}`);
    if (!node) return;
    node.innerHTML = String(text ?? '').replace(/\{(safari|chrome|share|home)\}/g,
      (match, name) => INSTALL_STEP_ICONS[name] ? INSTALL_STEP_ICONS[name] : '');
  });
}

function renderLanguageSwitch() {
  const switcher = byId('language-switch');
  if (!switcher) return;
  switcher.hidden = view !== 'cover' && view !== 'install-cover';
  for (const button of switcher.querySelectorAll('button')) {
    const code = button.dataset.language;
    button.setAttribute('aria-pressed', String(code === settings.language));
    button.setAttribute('aria-label', code === 'ru' ? t.langRussian : t.langEnglish);
    button.title = code === 'ru' ? t.langRussian : t.langEnglish;
  }
}

function renderInstallCover() {
  renderInstallSteps();
  renderLanguageSwitch();
  const android = /Android/i.test(navigator.userAgent);
  byId('install-ios-help').hidden = android;
  byId('install-android').hidden = !android;
  if (android) {
    const available = Boolean(installer?.promptAvailable);
    byId('install-app').hidden = !available;
    byId('install-android-manual').hidden = available;
  }
}

function renderInstallHelp() {
  const text = byId('install-help-text');
  const status = byId('install-help-status');
  const continueButton = byId('install-help-continue');
  continueButton.textContent = t.installContinue;
  byId('install-help-title').textContent = t.installTitle;
  if (!installer) {
    text.textContent = t.installUnavailable;
    status.hidden = true;
    return;
  }
  const hintKey = PLATFORM_KEYS[installer.platformHint()] ?? 'installHelpDesktop';
  text.textContent = t[hintKey] ?? t.installHelpDesktop;
  if (!installer.eligible) {
    status.hidden = true;
    return;
  }
  const state = installer.offline;
  status.hidden = false;
  status.className = 'card-status ' + (state === 'ready' ? 'ready' : state === 'failed' ? 'failed' : '');
  status.textContent = state === 'ready' ? t.installReady : state === 'failed' ? t.installFailed : t.installSaving;
}

function renderSettingsInstall() {
  const container = byId('settings-install');
  container.replaceChildren();
  if (!installer) return;
  // Статус «Done» в настройках не показываем — он не нужен.
  if (installer.installed || installer.standalone) return;
  if (!installer.eligible) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action';
  button.textContent = t.installBtn;
  button.onclick = () => { void installFlow(); };
  container.append(button);
}

function positionBottomLinks() {
  const home = view === 'home';
  const settingsFromHome = view === 'settings' && settingsReturn === 'home';
  const check = byId('update-check');
  // Кнопка обновления — только в настройках, открытых с главного экрана.
  if (check) check.hidden = !settingsFromHome;
  const support = byId('support-link');
  if (support) support.hidden = !home;
}

function showUpdateToast(message, sticky = false) {
  const toast = byId('update-toast');
  if (!toast) return;
  toast.hidden = false;
  toast.textContent = message;
  clearTimeout(updateToastTimer);
  if (!sticky) updateToastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}

async function checkUpdatesNow() {
  const button = byId('update-check');
  if (!button || !installer) return;
  button.disabled = true;
  showUpdateToast(t.updateChecking, true);
  const result = await installer.checkUpdates();
  button.disabled = false;
  if (result === 'found') showUpdateToast(t.updateFound);
  else if (result === 'none') showUpdateToast(t.updateLatest);
  else showUpdateToast(t.updateCheckFailed);
}

function renderUpdateBanner() {
  const banner = byId('update-banner');
  if (!banner) return;
  const ready = Boolean(installer?.updateReady);
  banner.hidden = !ready;
  if (!ready) { clearTimeout(updateReloadTimer); return; }
  const note = byId('update-banner-note');
  if (note) note.textContent = view === 'game' ? t.updateInGame : t.updateReloading;
  // В меню/на обложке обновление применяем сразу — целиком, без переустановки.
  if (view !== 'game') {
    clearTimeout(updateReloadTimer);
    updateReloadTimer = setTimeout(() => { try { location.reload(); } catch { /* закрывается */ } }, 900);
  }
}

function renderInstallStatus() {
  if (view === 'cover') renderCard();
  if (view === 'install-cover') renderInstallCover();
  renderUpdateBanner();
  positionBottomLinks();
  if (view === 'install-help') renderInstallHelp();
  if (view === 'install-cover') renderInstallCover();
  renderUpdateBanner();
  positionBottomLinks();
  renderLanguageSwitch();
  if (view === 'install-cover') renderInstallCover();
  renderUpdateBanner();
  positionBottomLinks();
  if (view === 'settings') renderSettingsInstall();
  if (view === 'home') renderHome();
}

async function installFlow() {
  if (!rom || !installer) return;
  if (installer.installed || installer.standalone) {
    setInstallChoice('installed');
    goHome();
    return;
  }
  if (installer.promptAvailable) {
    const outcome = await installer.prompt();
    if (outcome === 'accepted' || outcome === 'installed') {
      setInstallChoice('installed');
      goHome();
      return;
    }
    menu('install-help');
    renderInstallHelp();
    return;
  }
  menu('install-help');
  renderInstallHelp();
}

function goHome() {
  setInstallChoice('browser');
  unlockMenuMusic();
  menu('home');
}

// --- карточка / главное меню ----------------------------------------------
function gameDisplayName() {
  return rom?.profile?.catalogMatched ? rom.profile.name : rom?.name || '';
}

function renderCard() {
  const hasRom = Boolean(rom);
  const coverTitle = settings.language === 'ru' ? 'ТЕТРИС · TENGEN · ДЕНДИ' : 'TETRIS · TENGEN · NES';
  byId('game-title').textContent = coverTitle;
  const subtitle = byId('game-subtitle');
  if (subtitle) { subtitle.textContent = ''; subtitle.hidden = true; }
  byId('install-cover-heading').textContent = coverTitle;

  // До ROM показываем только «шаги»: никакого паспорта и лишних надписей.
  const stepRom = byId('step-rom');
  stepRom.classList.toggle('on', !hasRom && !cardBusyText);
  stepRom.classList.toggle('done', hasRom);
  byId('step-rom-title').textContent = t.stepAddTitle;

  const errorBox = byId('rom-error');
  errorBox.hidden = !romError;
  if (romError) {
    byId('rom-error-title').textContent = t.errTitle;
    byId('rom-error-text').textContent = romErrorText(romError);
    byId('rom-error-retry').textContent = t.retryOtherRom;
  }

  const status = byId('card-status');
  let statusText = '';
  let isError = false;
  if (cardBusyText) statusText = cardBusyText;
  else if (!hasRom && storeError) { statusText = t.errStorageBlocked; isError = true; }
  else if (storageWarning) { statusText = storageWarning; isError = true; }
  status.hidden = !statusText;
  status.textContent = statusText;
  status.className = 'card-status' + (isError ? ' error' : '');

}

function renderHome() {
  const hasRom = Boolean(rom);
  const continueRun = byId('continue-run');
  continueRun.hidden = !(hasRom && savedInfo);
  continueRun.textContent = t.homeContinue;
  const play = byId('play');
  play.textContent = mode === MODE_FULL ? t.homeNewGame : t.homePlayAsIs;
  play.classList.toggle('primary', true);
  play.disabled = !hasRom || engineState === 'loading' || engineState === 'error';
  const recordsButton = byId('records');
  recordsButton.hidden = mode !== MODE_FULL;
  const saveRecord = byId('home-save-record');
  saveRecord.hidden = mode !== MODE_FULL || settings.opponent !== 'vs' || !pendingVsRecord;

  const modeNote = byId('home-mode-note');
  modeNote.hidden = !hasRom || mode === MODE_FULL;
  modeNote.textContent = hasRom && mode !== MODE_FULL ? t.modeCompatExplain : '';
}

function renderAll() {
  renderCard();
  renderHome();
  renderSavedMenu();
  renderSettingsInstall();
  renderRecordEditor();
  renderPause();
  if (view === 'install-help') renderInstallHelp();
  if (view === 'install-cover') renderInstallCover();
  renderLanguageSwitch();
  renderUpdateBanner();
  positionBottomLinks();
  if (view === 'records') renderRecords();
  if (view === 'settings') renderSettings();
}

function renderPause() {
  byId('restart').hidden = mode !== MODE_FULL || !runStart;
  byId('resume').textContent = t.resume;
  byId('main-menu').textContent = t.mainMenu;
}

// --- меню ------------------------------------------------------------------
function applyArtVisibility() {
  const animated = view === 'home' && mode === MODE_FULL && engineState === 'ready' && Boolean(rom);
  const show = animated || (view === 'home' ? Boolean(titleArtUrl)
    : (view === 'cover' || view === 'install-cover'));
  byId('art').hidden = !show;
  const coverArt = byId('cover-art');
  const placeholder = byId('art-placeholder');
  const showCoverArt = (view === 'cover' || view === 'rom-help' || view === 'install-cover') && Boolean(coverArt);
  if (coverArt) coverArt.hidden = !showCoverArt;
  if (placeholder) placeholder.hidden = showCoverArt || Boolean(titleArtUrl) || animated;
  if (showCoverArt) {
    byId('art-canvas').hidden = true;
    byId('art-image').hidden = true;
  } else if (animated) {
    byId('art-canvas').hidden = !titleLoopRaf;
    if (titleArtUrl) byId('art-image').hidden = true;
  }
}

function menu(name, { focus = true } = {}) {
  if (!Object.hasOwn(VIEW_ELEMENTS, name)) throw new Error('Unknown view ' + name);
  view = name;
  const inGame = name === 'pause' || (name === 'settings' && settingsReturn === 'pause');
  overlay.classList.remove('starting');
  overlay.dataset.menu = name;
  overlay.hidden = false;
  overlay.classList.toggle('in-game', inGame);
  game.hidden = !inGame;
  game.inert = true;
  const panel = byId('panel');
  panel.className = (name === 'cover' || name === 'home' || name === 'install-cover') ? 'panel cover' : 'panel dialog';
  applyArtVisibility();
  byId('home-settings').hidden = name !== 'home';
  const settingsFooter = byId('settings-footer');
  if (settingsFooter) {
    settingsFooter.hidden = !(name === 'settings' && Boolean(rom) && settingsReturn !== 'pause');
  }
  for (const [key, id] of Object.entries(VIEW_ELEMENTS)) byId(id).hidden = key !== name;
  notice.hidden = true;
  if (name === 'cover') renderCard();
  if (name === 'home') renderHome();
  if (name === 'install-help') renderInstallHelp();
  if (name === 'install-cover') renderInstallCover();
  renderLanguageSwitch();
  renderUpdateBanner();
  if (name === 'settings') renderSettings();
  if (name === 'records') renderRecords();
  if (name === 'pause') renderPause();
  syncMenuMusic();
  renderUpdateBanner();
  positionBottomLinks();
  if (name === 'home') startTitleAnimation();
  else stopTitleAnimation();
  updateFastForward();
  if (focus) {
    const target = byId(FOCUS_ORDER[name]);
    try { target.focus({ preventScroll: true }); } catch { /* не фокусируется */ }
  }
}

function showNotice(message) {
  view = 'starting';
  overlay.dataset.menu = 'notice';
  overlay.hidden = false;
  overlay.classList.add('in-game');
  overlay.classList.add('starting');
  game.hidden = true;
  game.inert = true;
  byId('panel').className = 'panel dialog';
  byId('art').hidden = true;
  for (const id of Object.values(VIEW_ELEMENTS)) byId(id).hidden = true;
  renderLanguageSwitch();
  notice.hidden = false;
  notice.textContent = message;
}

function isFrontMenu() {
  return MENU_MUSIC_VIEWS.has(view) || (view === 'settings' && settingsReturn !== 'pause');
}

function syncMenuMusic() {
  if (!engine || engineState !== 'ready') return;
  if (suppressMenuMusic) {
    engine.stopMenuMusic();
    return;
  }
  if (menuMusicUnlocked && !document.hidden && isFrontMenu() && settings.musicVolume > 0 && loaded) {
    engine.playMenuMusic(settings.musicVolume);
  }
}

function unlockMenuMusic() {
  if (!isFrontMenu()) return;
  menuMusicUnlocked = true;
  syncMenuMusic();
}

function applyMix() {
  if (!engine || engineState !== 'ready') return;
  engine.setMix({ sound: settings.sound, music: settings.musicVolume, track: settings.track });
}

function settingsChanged() {
  persistSettings();
  applyMix();
  // Меню-музыка: playMenuMusic обновляет громкость даже во время игры трека.
  if (engine && menuMusicUnlocked && isFrontMenu()) {
    engine.playMenuMusic(settings.musicVolume);
  }
  for (const refresh of refreshChoices) refresh();
  renderUpdateBanner();
}

// --- игровой ввод ----------------------------------------------------------
function setInput(source, button, down) {
  if (down) {
    if (view !== 'game' || heldInputs.has(source)) return;
    heldInputs.set(source, button);
    engine?.wakeAudio();
    engine?.setButton(button, true);
    padButtons.get(button)?.classList.add('held');
  } else {
    const held = heldInputs.get(source);
    heldInputs.delete(source);
    if (held && ![...heldInputs.values()].includes(held)) {
      engine?.setButton(held, false);
      padButtons.get(held)?.classList.remove('held');
    }
  }
}

function releaseAll() {
  controls.clear();
  heldInputs.clear();
  for (const node of padButtons.values()) node.classList.remove('held');
  engine?.clearButtons();
}

function tapCartridge(button) {
  setInput('tap-' + button, button, true);
  setInput('tap-' + button, button, false);
}

// --- движок ----------------------------------------------------------------
function disposeEngine() {
  if (engine) {
    try { engine.setPaused(true); } catch { /* мог не загрузиться */ }
    engine = null;
  }
  engineState = 'idle';
  engineError = null;
  loaded = false;
  menuBase = null;
  menuCheckpointSaved = false;
  runStart = null;
  activeRun = null;
  observedEnd = false;
  resetCoverCaptureState();
}

function engineFailed(error) {
  engineState = 'error';
  engineError = error;
  console.error(error);
  renderCard();
  renderHome();
}

function setEngineProgress(phase) {
  if (phase === 'compile' || phase === 'instantiate') {
    engineState = 'loading';
    if (view === 'cover') renderCard();
    if (view === 'home') renderHome();
  }
}

async function loadEngine() {
  if (!rom || engineState === 'loading' || engineState === 'ready') return;
  disposeEngine();
  engineState = 'loading';
  if (view === 'cover') renderCard();
  if (view === 'home') renderHome();
  try {
    engine = new Engine({ onFrame, onError: engineFailed });
    engine.onProgress = setEngineProgress;
    let cached = null;
    if (store) {
      try { cached = await store.getCachedProgram(rom.sha); } catch { cached = null; }
    }
    await engine.load(rom.bytes, cached ? { cachedProgram: cached } : undefined);
    applyRomLanguage();
    if (engine.nes?.ppu && 'clipToTvSize' in engine.nes.ppu) engine.nes.ppu.clipToTvSize = false;
    if (store && engine.compiledProgram?.wasm instanceof Uint8Array) {
      store.putCachedProgram(rom.sha, engine.compiledProgram).catch(() => {});
    }
    engine.setPaused(true);
    // Готовым считаемся только после подготовки меню/чекпоинта: иначе игрок
    // успел бы нажать «Играть» раньше, чем картридж дошёл до своего меню.
    if (mode === MODE_FULL) await prepareFullMode();
    else prepareCompatibleMode();
    loaded = true;
    engineState = 'ready';
    captureTitleLoop();
    captureTitleFrame();
    void refreshSkin();
    renderCard();
    renderHome();
    if (view === 'cover') menu('home');
    else if (view === 'home') startTitleAnimation();
    hideSplash();
    syncMenuMusic();
  } catch (error) {
    engineFailed(error);
  }
}

// Прогон картриджа до собственного меню: так снимается menu-checkpoint и
// обложка, а игрок не видит copyright-экран в следующий раз.
async function runToMenu(maxFrames = 1800) {
  let frames = 0;
  let seeded = false;
  while (frames < maxFrames) {
    await new Promise(requestAnimationFrame);
    const deadline = performance.now() + 12;
    do {
      if (!engine) return false;
      engine.nes.frame();
      frames++;
      const scene = readScene(engine.nes);
      if (!seeded && (scene === 'title' || scene === 'scores')) {
        seedRanking(engine.nes, records);
        seeded = true;
      }
      if (isMenuScene(scene) && frames > 2) return true;
    } while (performance.now() < deadline);
  }
  throw new Error('ROM did not reach its menu');
}

function applyRomLanguage() {
  if (!engine) return;
  const language = rom?.profile?.language === 'ru' ? 'ru' : 'en';
  if (typeof engine.setRomLanguage === 'function') engine.setRomLanguage(language);
  else if (engine.nes) engine.nes.cartridgeLanguage = language;
}

async function prepareFullMode() {
  engine.setPaused(true);
  let restored = false;
  if (store) {
    try { restored = await restoreMenuCheckpoint(engine, store, rom.sha); } catch { restored = false; }
  }
  if (restored) {
    applyRomLanguage();
    seedRanking(engine.nes, records);
    engine.setPaused(true);
    // Если обложки ещё нет (старый чекпоинт/чистый кэш), даём картриджу
    // несколько обычных кадров меню: переходный серый кадр не попадёт в кэш.
    if (!coverDataUrl) {
      for (let i = 0; i < 45 && !coverDataUrl; i++) {
        engine.nes.frame();
        await new Promise(requestAnimationFrame);
      }
    }
    menuBase = engine.captureStart();
    menuCheckpointSaved = true;
    return;
  }
  engine.setPaused(true);
  engine.reset();
  engine.setPaused(true);
  await runToMenu();
  engine.setPaused(true);
  // Даём картриджу дорисовать титульный экран: иначе обложкой станет
  // переходный серый кадр, а menu-checkpoint застынет на недорисованном меню.
  if (!coverDataUrl) {
    for (let i = 0; i < 60 && !coverDataUrl; i++) {
      engine.nes.frame();
      await new Promise(requestAnimationFrame);
    }
  }
  menuBase = engine.captureStart();
  menuCheckpointSaved = false;
}

function prepareCompatibleMode() {
  engine.setPaused(true);
}

// --- скин оболочки из оригинальной графики ---------------------------------
function romChrBytes() {
  if (!rom?.bytes) return null;
  const bytes = rom.bytes;
  const flags = bytes[6] ?? 0;
  const prg = bytes[4] ?? 0;
  const chr = bytes[5] ?? 0;
  const start = 16 + ((flags & 4) ? 512 : 0) + prg * 16384;
  const length = Math.min(chr * 8192, bytes.length - start);
  return length > 0 ? bytes.subarray(start, start + length) : null;
}

function captureTitleFrame() {
  const buffer = engine?.nes?.ppu?.buffer;
  if (!buffer) return;
  titleFrame = new Uint32Array(buffer.length);
  titleFrame.set(buffer);
}

function capturePlayFrame() {
  const buffer = engine?.nes?.ppu?.buffer;
  if (!buffer) return;
  playFrame = new Uint32Array(buffer.length);
  playFrame.set(buffer);
}

async function refreshSkin({ force = false } = {}) {
  if (!rom || mode !== MODE_FULL) return;
  const chr = romChrBytes();
  if (!chr) return;
  try {
    if (!skinApplied || force) {
      const result = await applyGameSkin({
        chr,
        // Язык интерфейса, а не только язык картриджа: шрифт пересобирается
        // при переключении РУС/ENG.
        language: settings.language,
        romLanguage: rom.profile?.language === 'ru' ? 'ru' : 'en',
        titleBuffer: titleFrame
      });
      titleArtUrl = result.assets.title;
      const image = byId('art-image');
      if (titleArtUrl) {
        image.src = titleArtUrl;
        image.hidden = false;
        byId('art-placeholder').hidden = true;
      }
      skinApplied = true;
      if (!result.font) document.documentElement.style.removeProperty('--game-font');
      renderer.setFrameImage?.(result.assets.wellFrame ?? result.assets.frame);
      applyArtVisibility();
    }
    renderCard();
    renderHome();
  } catch (error) {
    console.warn('game skin failed', error);
  }
}

// --- обложка из ROM --------------------------------------------------------
function resetCoverCaptureState() {
  coverScene = null;
  coverSceneFrames = 0;
  coverStreak = 0;
}

async function readUsableCover(sha) {
  if (!store || !sha) return null;
  let dataUrl = null;
  try { dataUrl = await store.getCover(sha); } catch { return null; }
  if (!dataUrl) return null;
  // Кэш мог остаться от старой версии с серым переходным кадром.
  if (!(await coverDataUrlIsUsable(dataUrl))) {
    store.deleteCover(sha).catch(() => {});
    return null;
  }
  return dataUrl;
}

async function maybeCaptureCover(buffer, nes) {
  if (!rom || coverDataUrl || coverBusy) return;
  if (mode === MODE_FULL) {
    const scene = readScene(nes);
    if (!isMenuScene(scene)) {
      coverScene = null;
      coverStreak = 0;
      return;
    }
    if (scene !== coverScene) {
      coverScene = scene;
      coverSceneFrames = 0;
      coverStreak = 0;
    }
    // Первые кадры меню — переход с серым фоном copyright-экрана:
    // ждём, пока картридж дорисует титульный экран, и только потом снимаем.
    if (++coverSceneFrames < 8) return;
  } else if (rawFrames < 20) return;
  if (!isUsableCoverFrame(buffer)) {
    coverStreak = 0;
    return;
  }
  if (mode === MODE_FULL && ++coverStreak < 3) return;
  coverBusy = true;
  try {
    const dataUrl = frameToDataUrl(buffer);
    if (!dataUrl) return;
    coverDataUrl = dataUrl;
    resetCoverCaptureState();
    if (store) store.saveCover(rom.sha, dataUrl).catch(() => {});
    if (view === 'cover') renderCard();
    if (view === 'home') renderHome();
  } finally {
    coverBusy = false;
  }
}

// --- кадры движка ----------------------------------------------------------
function onFrame(buffer, nes, present = true) {
  if (!rom || !engine) return;
  void maybeCaptureCover(buffer, nes);
  if (view !== 'game') return;
  if (engineState !== 'ready') return;

  if (mode !== MODE_FULL) {
    // Совместимый режим: картридж показывается как есть, без наших надстроек.
    rawFrames++;
    if (present) renderer.draw(buffer, 'raw', nes);
    return;
  }

  let scene = readScene(nes);
  if (scene === 'boot') scene = activeScene;
  // Картридж гасит PPU, пока пишет таблицу рекордов: оставляем последний кадр.
  if (scene === 'scores' && !nes.ppu.f_bgVisibility) return;
  if (scene !== activeScene) {
    releaseAll();
    activeScene = scene;
    game.dataset.scene = scene;
    updateFastForward();
    if (scene === 'play') schedulePadMetrics();
  }
  if (!observedEnd && (scene === 'gameover' || scene === 'scores')) {
    observedEnd = true;
    void finishCurrentRun();
  }
  if (observedEnd && ['title', 'demo', 'mode', 'level', 'music', 'handicap'].includes(scene)) {
    home();
    return;
  }
  if (settings.opponent === 'vs' && (activeScene === 'gameover' || activeScene === 'dance' || activeScene === 'scores')) {
    vsLostConfirmed = true;
    const snapshot = currentRunResult();
    if (snapshot.score > 0) lastVsResult = snapshot;
  }
  if (settings.opponent === 'vs' && activeScene === 'play') {
    vsPlayerLost = playerToppedOut();
    if (vsPlayerLost) vsLostConfirmed = true;
    if ((rawFrames % 20) === 0) {
      const snapshot = currentRunResult();
      if (snapshot.score > 0) lastVsResult = snapshot;
    }
  } else {
    vsPlayerLost = false;
    topFilledFrames = 0;
    playerMissingFrames = 0;
  }
  if ((rawFrames++ % 20) === 0) {
    updateFastForward();
    updateLiveHigh();
    engine?.setSpeed(1);
  }
  const canAdvance = scene === 'gameover' && gameOverReady(nes);
  if (gameOverNext.hidden === canAdvance) gameOverNext.hidden = !canAdvance;
  const showResults = scene === 'scores';
  if (resultBar.hidden === showResults) {
    resultBar.hidden = !showResults;
    game.classList.toggle('scores', showResults);
  }
  if (showResults) {
    if (enteringInitials(nes) && openRecordEditor(nes)) return;
    afterGame.hidden = false;
  }
  if (present) {
    renderer.draw(buffer, scene, nes);
    if (runStore && activeRun && isRunScene(scene) && performance.now() >= nextSaveAt) {
      nextSaveAt = performance.now() + SAVE_INTERVAL;
      // PPU зовёт onFrame до конца кадра: читаем RAM чуть позже.
      const run = activeRun;
      setTimeout(() => { if (activeRun === run) void saveCurrentRun(); }, 0);
    }
  }
}

/**
 * Подгоняет зарезервированные области под реальный размер кнопок:
 * так колодец никогда не заезжает под тач-управление на разных телефонах.
 */
function syncPadMetrics() {
  if (!window.matchMedia('(orientation: portrait)').matches) {
    game.style.removeProperty('--portrait-controls-height');
    game.style.removeProperty('--portrait-drop-width');
    game.style.removeProperty('--portrait-drop-height');
    game.style.removeProperty('--portrait-drop-top');
    return;
  }
  const moves = document.querySelector('.pad .moves');
  const down = document.querySelector('.pad > .down');
  if (!moves || !down) return;
  const gameBox = game.getBoundingClientRect();
  const movesBox = moves.getBoundingClientRect();
  const downBox = down.getBoundingClientRect();
  if (!gameBox.height || !movesBox.height || !downBox.height) return;
  const controls = Math.round(gameBox.bottom - movesBox.top + 12);
  const dropWidth = Math.round(gameBox.right - downBox.left + 8);
  game.style.setProperty('--portrait-controls-height', controls + 'px');
  game.style.setProperty('--portrait-drop-width', dropWidth + 'px');
  game.style.setProperty('--portrait-drop-height', Math.round(downBox.height) + 'px');
  game.style.setProperty('--portrait-drop-top',
    (((downBox.top + downBox.height / 2) - gameBox.top) / gameBox.height * 100).toFixed(2) + '%');
  renderer.resize();
}

function schedulePadMetrics() {
  requestAnimationFrame(() => {
    try { syncPadMetrics(); } catch (error) { console.warn('pad metrics', error); }
  });
}

function enterGameScreen() {
  view = 'game';
  game.hidden = false;
  game.inert = false;
  overlay.hidden = true;
  overlay.classList.remove('in-game');
  renderer.resize();
  // iOS может ещё раз поменять размер после скрытия меню/выезда панелей:
  // пересчитываем размер канвы на следующем кадре, иначе картинка растягивается.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (view === 'game') renderer.resize();
  }));
  schedulePadMetrics();
  if (engine && engineState === 'ready') {
    engine.wakeAudio();
    engine.start();
  }
  if (document.hidden) pause();
}

function resume() {
  if (!engine || engineState !== 'ready') return;
  engine.stopMenuMusic?.();
  enterGameScreen();
}

function pause(save = true) {
  if (view !== 'game') return;
  releaseAll();
  engine?.setSpeed?.(1);
  engine?.setPaused(true);
  if (save) void saveCurrentRun();
  menu('pause');
}

function home() {
  releaseAll();
  engine?.setPaused(true);
  runStart = null;
  activeRun = null;
  menu('home');
}

// --- полный режим: автозапуск партии ---------------------------------------
function enterRun(scene = 'play') {
  nextSaveAt = 0;
  observedEnd = false;
  pendingRecord = null;
  afterGame.hidden = true;
  gameOverNext.hidden = true;
  resultBar.hidden = true;
  game.classList.remove('scores');
  activeScene = scene;
  runClockStart = performance.now();
  if (scene === 'play') { lastVsResult = null; playerMissingFrames = 0; topFilledFrames = 0; vsLostConfirmed = false; }
  game.dataset.scene = scene;
  renderer.setGameMode?.(mode === MODE_FULL ? (settings.opponent ?? 'solo') : 'solo');
  game.dataset.opponent = mode === MODE_FULL ? (settings.opponent ?? 'solo') : 'solo';
  applyMix();
  engine?.setMuted(false);
  engine?.setSpeed?.(1);
  resume();
  updateFastForward();
  updateLiveHigh();
}

function readHudNumber(first, last, row) {
  const vram = engine?.nes?.ppu?.vramMem;
  if (!vram) return 0;
  let digits = '';
  for (let col = first; col <= last; col++) {
    const tile = vram[0x2000 + 32 * row + col];
    if (tile >= 0x30 && tile <= 0x39) digits += String(tile - 0x30);
  }
  return Number(digits) || 0;
}

function currentRunResult() {
  return {
    language: rom?.profile?.language === 'ru' ? 'ru' : 'en',
    score: readHudNumber(7, 12, 2),
    lines: readHudNumber(9, 12, 4),
    mode: runMode()
  };
}

function playerToppedOut() {
  // Проигрыш игрока в VS. Никакого ускорения — только сигнал, что пора
  // показать кнопку «Записать рекорд»: верх колодца заполнен или фигура
  // игрока давно не появляется (компьютер доигрывает).
  const ppu = engine?.nes?.ppu;
  if (!ppu?.vramMem) { topFilledFrames = 0; playerMissingFrames = 0; return false; }
  let filled = 0;
  for (let row = 6; row <= 7; row++) {
    for (let col = 2; col <= 11; col++) {
      if (ppu.vramMem[0x2000 + row * 32 + col] !== 0) filled++;
    }
  }
  topFilledFrames = filled >= 8 ? topFilledFrames + 1 : 0;
  if (topFilledFrames >= 30) return true;
  // Стек подошёл к верхней части поля — игрок фактически проиграл или вот-вот.
  let nearTop = 0;
  for (let row = 8; row <= 11; row++) {
    for (let col = 2; col <= 11; col++) {
      if (ppu.vramMem[0x2000 + row * 32 + col] !== 0) nearTop++;
    }
  }
  if (nearTop >= 10) return true;
  // Фигуры игрока (OAM 0–3): если их нет 3 секунды — игрок выбыл.
  let active = false;
  const oam = ppu.spriteMem;
  if (oam) {
    for (let i = 0; i < 4; i++) {
      const y = oam[i * 4];
      if (y > 0 && y < 230) { active = true; break; }
    }
  }
  playerMissingFrames = active ? 0 : playerMissingFrames + 1;
  return playerMissingFrames >= 180;
}

function updateFastForward() {
  const button = byId('fast-forward');
  if (!button) return;
  // Показываем сразу после проигрыша игрока: музыка Game Over закончилась,
  // пошли танцоры победителя или сработал детект топ-аута.
  const lost = vsLostConfirmed || activeScene === 'gameover' || activeScene === 'dance'
    || activeScene === 'scores' || vsPlayerLost;
  const show = view === 'game' && mode === MODE_FULL && settings.opponent === 'vs' && lost;
  button.hidden = !show;
  button.textContent = t.fastForward ?? 'SKIP';
}
byId('fast-forward')?.addEventListener('click', () => { void skipVsToRecords(); });

async function skipVsToRecords() {
  // «Пропустить» в VS: закрываем партию и сразу открываем запись рекорда
  // с текущим счётом игрока (без танцев и демо компьютера).
  if (!engine || mode !== MODE_FULL || settings.opponent !== 'vs') return;
  const result = currentRunResult();
  engine.setSpeed(1);
  engine.setMuted(false);
  releaseAll();
  engine.setPaused(true);
  try { await finishCurrentRun(); } catch { /* слот мог исчезнуть */ }
  pendingRecord = { ...result, name: '' };
  menu('record-edit');
  requestAnimationFrame(() => {
    try { recordInput.focus(); } catch { /* фокус не критичен */ }
  });
}

async function fastForwardComputer() {
  if (!engine || mode !== MODE_FULL || settings.opponent !== 'vs') return;
  const button = byId('fast-forward');
  button.disabled = true;
  engine.setMuted(true);
  const deadline = performance.now() + 45000;
  try {
    while (performance.now() < deadline) {
      await new Promise(requestAnimationFrame);
      for (let i = 0; i < 240; i++) {
        engine.nes.frame();
        const scene = readScene(engine.nes);
        if (scene === 'gameover' || scene === 'scores') return;
      }
    }
  } finally {
    engine.setMuted(false);
    button.disabled = false;
  }
}

async function beginFull(retry = false) {
  if (!engine || engineState !== 'ready' || !loaded) return;
  if (!retry && view === 'starting') return;
  stopTitleAnimation();
  showNotice(t.starting);
  releaseAll();
  engine.setPaused(true);
  engine.wakeAudio();
  engine.setMuted(true);
  try {
    const opponentKey = settings.opponent;
    // После партии в другом режиме состояние меню/чекпоинт может не подойти:
    // делаем чистый старт, иначе «starting» иногда заканчивается главным экраном.
    if (lastFullOpponent !== null && opponentKey !== lastFullOpponent) {
      menuBase = null;
      engine.reset();
      engine.setPaused(true);
      await runToMenu();
      menuBase = engine.captureStart();
    }
    const startScene = readScene(engine.nes);
    if (isMenuScene(startScene) || startScene === 'scores') {
      if (menuBase && !isMenuScene(startScene)) engine.restoreStart(menuBase);
      else if (!menuBase) menuBase = engine.captureStart();
    } else if (startScene !== 'boot') {
      if (menuBase) engine.restoreStart(menuBase);
      else {
        engine.reset();
        engine.setPaused(true);
        await runToMenu();
        menuBase = engine.captureStart();
      }
    }
    seedRanking(engine.nes, records);
    const advance = createSoloStart({
      level: settings.level,
      handicap: settings.handicap,
      music: engine.startMusic(settings.track),
      mode: settings.opponent === 'vs' ? 3 : settings.opponent === 'with' ? 4 : 0
    });
    let frames = 0;
    let rankingSeeded = false;
    while (true) {
      await new Promise(requestAnimationFrame);
      const deadline = performance.now() + 12;
      do {
        if (!rankingSeeded && ['title', 'scores'].includes(readScene(engine.nes))) {
          seedRanking(engine.nes, records);
          rankingSeeded = true;
        }
        if (advance(engine.nes)) {
          if (!rankingSeeded) seedRanking(engine.nes, records);
          applyMix();
          runStart = engine.captureStart();
          capturePlayFrame();
          void refreshSkin();
          activeRun = { id: runId(), owner, fresh: true };
          // Чистим старый exit-бэкап от предыдущей партии, чтобы он не всплыл
          // в Continue после перезапуска.
          clearExitBackup(rom.sha);
          // «Сразу в меню»: сохраняем состояние меню только после первого
          // успешного автозапуска партии.
          if (menuBase && !menuCheckpointSaved && store) {
            menuCheckpointSaved = await saveMenuCheckpoint(store, rom.sha, menuBase);
          }
          lastFullOpponent = opponentKey;
          enterRun('play');
          return;
        }
        engine.nes.frame();
        if (++frames > 2400) throw new Error('The cartridge did not start a solo game');
      } while (performance.now() < deadline);
    }
  } catch (error) {
    console.error(error);
    engine?.setMuted(false);
    if (!retry) {
      // Один раз пробуем с чистого листа вместо выброса на главный экран.
      menuBase = null;
      try {
        engine?.reset();
        engine?.setPaused(true);
        await runToMenu();
      } catch { /* ниже повторим и, если не выйдет, покажем ошибку */ }
      view = 'home';
      return beginFull(true);
    }
    engineFailed(error);
    menu('home');
    // Не оставляем игрока с «мёртвой» кнопкой «Новая игра».
    engineState = engine ? 'ready' : engineState;
    renderHome();
  }
}

function playAsIs() {
  if (!engine || engineState !== 'ready') return;
  rawFrames = 0;
  activeScene = 'raw';
  game.dataset.scene = 'play';
  engine.setPaused(true);
  engine.stopMenuMusic?.();
  resume();
}

function restart() {
  if (mode !== MODE_FULL || !runStart || !engine) return;
  releaseAll();
  engine.restoreStart(runStart);
  seedRanking(engine.nes, records);
  enterRun('play');
}

// --- сохранения полного режима --------------------------------------------
function observeSave(operation) {
  const revision = ++saveRevision;
  savePending++;
  return Promise.resolve(operation)
    .then((info) => {
      if (revision === saveRevision) {
        savedInfo = info ?? null;
        renderHome();
      }
      return info;
    })
    .finally(() => {
      savePending--;
    });
}

function readShownLevel(nes) {
  const level = nes?.ppu?.vramMem?.subarray(0x20cb, 0x20cd);
  if (!level) return settings.level;
  const digits = Array.from(level).filter(tile => tile >= 0x30 && tile <= 0x39);
  return digits.length ? Number(String.fromCharCode(...digits)) : settings.level;
}

function saveCurrentRun(exiting = false) {
  if (mode !== MODE_FULL || !runStore || !activeRun || !runStart || !engine) return;
  const nes = engine.nes;
  if (!isRunScene(readScene(nes))) return;
  const info = {
    id: activeRun.id,
    owner,
    savedAt: Date.now(),
    level: readShownLevel(nes),
    opponent: settings.opponent ?? 'solo',
    thumbnail: renderer.thumbnail()
  };
  const initial = activeRun.fresh ? runStart : undefined;
  const checkpoint = engine.captureProgress();
  if (exiting) saveOnExit(rom.sha, info, checkpoint);
  const operation = runStore.save(info, checkpoint, initial);
  activeRun.fresh = false;
  nextSaveAt = performance.now() + SAVE_INTERVAL;
  observeSave(operation).catch(() => {
    if (initial && activeRun) activeRun.fresh = true;
  });
}

async function finishCurrentRun() {
  if (mode === MODE_FULL && settings.opponent === 'vs' && lastVsResult?.score > 0) {
    pendingVsRecord = { ...lastVsResult };
  }
  if (mode !== MODE_FULL || !runStore || !activeRun) return;
  const id = activeRun.id;
  activeRun = null;
  if (savedInfo?.id === id) {
    savedInfo = null;
    renderHome();
  }
  try { await observeSave(runStore.finish(id, owner)); } catch { /* слот мог исчезнуть */ }
}

async function continueSavedRun() {
  if (mode !== MODE_FULL || !savedInfo || !runStore || !engine) return;
  const yes = byId('confirm-yes');
  yes.disabled = true;
  try {
    const slot = await runStore.take(savedInfo.id, owner);
    if (view !== 'confirm' || confirmIntent !== 'continue') return;
    if (!slot) {
      savedInfo = await runStore.read();
      renderHome();
      menu('home');
      return;
    }
    engine.setPaused(true);
    engine.restoreProgress(slot.checkpoint);
    seedRanking(engine.nes, records);
    // Восстанавливаем режим партии (VS/WITH): иначе после перезапуска
    // приложения композитор рисует не тот кадр и картинка «растягивается».
    // Режим восстанавливаем по фактическому состоянию картриджа (RAM 0x4f0:
    // 0 — 1 игрок, 3 — VS, 4 — WITH), а не только по записи в слоте: старый баг
    // мог перезаписать слот чужим чекпоинтом. Состояние картриджа — источник правды.
    settings.opponent = opponentFromRam(engine.nes?.cpu?.mem?.[0x4f0]);
    persistSettings();
    runStart = slot.initial;
    activeRun = { id: slot.info.id, owner, fresh: false };
    enterRun(readScene(engine.nes));
  } catch (error) {
    console.warn('continue failed', error);
    menu('home');
  } finally {
    yes.disabled = false;
  }
}

// --- смена ROM -------------------------------------------------------------
function forgetRunData(sha) {
  if (!sha) return;
  if (store) store.resetDerivedData(sha).catch(() => {});
  clearRecords(sha);
  if (runStore) {
    const old = runStore;
    runStore = null;
    old.clear?.().catch?.(() => {});
  }
}

function beginChangeRom() {
  // Ничего не удаляем, пока игрок реально не выберет и не загрузит новый ROM:
  // отмена выбора должна просто вернуть в предыдущее окно, а сохранение —
  // остаться на месте.
  const back = ['settings', 'home', 'cover'].includes(confirmReturn) ? confirmReturn : 'settings';
  menu(back);
  openFilePicker();
}

function openFilePicker() {
  const input = byId('rom-file');
  try { input.value = ''; } catch { /* не страшно */ }
  input.click();
}

// --- импорт ROM ------------------------------------------------------------
function clearRomError() {
  romError = null;
}

function showRomError(result) {
  romError = result;
  cardBusyText = null;
  if (view !== 'cover') menu('cover');
  renderCard();
}

function pickZipEntry(entries) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.id = 'zip-picker';
    const box = document.createElement('div');
    box.className = 'zip-picker-box';
    const title = document.createElement('p');
    title.className = 'zip-picker-title';
    title.textContent = t.chooseRom ?? 'ВЫБЕРИТЕ ROM';
    box.append(title);
    for (const entry of entries) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'action';
      button.textContent = entry.name;
      button.onclick = () => { wrap.remove(); resolve(entry); };
      box.append(button);
    }
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'action';
    cancel.textContent = t.back;
    cancel.onclick = () => { wrap.remove(); resolve(null); };
    box.append(cancel);
    wrap.append(box);
    document.body.append(wrap);
  });
}

async function importRomFile(file) {
  if (!file) return;
  clearRomError();
  storageWarning = null;
  setCardStatus(t.romReading);
  try {
    const metaProblem = checkRomFileMeta(file.name, file.size);
    if (metaProblem) {
      showRomError(metaProblem);
      return;
    }
    let bytes;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch (error) {
      showRomError({ ok: false, code: 'read', detail: error?.message ?? '' });
      return;
    }
    let fileName = file.name;
    let fileSize = file.size;
    if (looksLikeZip(bytes)) {
      setCardStatus(t.romReading);
      let entries = [];
      try { entries = await extractNesFromZip(bytes); } catch (error) {
        showRomError({ ok: false, code: 'type', detail: error?.message ?? '' });
        return;
      }
      if (entries.length === 0) {
        showRomError({ ok: false, code: 'type', detail: 'В ZIP нет файлов .nes' });
        return;
      }
      const chosen = entries.length === 1 ? entries[0] : await pickZipEntry(entries);
      if (!chosen) { setCardStatus(null); return; }
      bytes = chosen.bytes;
      fileName = chosen.name;
      fileSize = bytes.length;
    }
    setCardStatus(t.romChecking);
    let catalog = null;
    try { catalog = await loadDumpCatalog(); } catch { catalog = null; }
    const result = await inspectRomFile({ fileName, bytes, catalog });
    if (!result.ok) {
      showRomError(result);
      return;
    }
    setCardStatus(t.romSaving);
    let persisted = false;
    if (store) {
      try {
        await store.saveRom({
          sha: result.sha256,
          name: fileName,
          size: fileSize,
          profile: result.passport,
          bytes
        });
        await store.requestPersist();
        persisted = true;
      } catch (error) {
        console.warn('ROM was not persisted', error);
        storageWarning = romErrorText(storageRefusal(error));
      }
    } else {
      storageWarning = t.errStorageBlocked;
    }
    const oldSha = rom?.sha;
    const changed = oldSha && oldSha !== result.sha256;
    if (changed && store) await store.deleteRomData(oldSha).catch(() => {});
    if (changed) forgetRunData(oldSha);

    rom = {
      sha: result.sha256,
      name: fileName,
      size: fileSize,
      bytes,
      profile: result.passport
    };
    mode = result.passport.mode;
    const romLanguage = result.passport.language === 'ru' ? 'ru' : 'en';
    if (settings.language !== romLanguage) {
      settings.language = romLanguage;
      persistSettings();
      localize();
    }
    records = mode === MODE_FULL ? loadRecords(rom.sha) : [];
    savedInfo = null;
    if (mode === MODE_FULL) {
      runStore = await openSavedRun(rom.sha);
      if (runStore) {
        try {
          savedInfo = await runStore.read();
        } catch { savedInfo = null; }
      }
    } else {
      runStore = null;
    }
    coverDataUrl = store ? await readUsableCover(rom.sha) : null;
    menuCheckpointSaved = false;
    disposeEngine();
    if (view !== 'cover') menu('cover');
    renderCard();
    renderHome();
    // Движок грузим сразу: паспорт уже показан, шаг 2 «Установить игру» активен.
    void loadEngine();
    void persisted;
  } catch (error) {
    console.error(error);
    showRomError({ ok: false, code: 'unknown', detail: error?.message ?? '' });
  } finally {
    cardBusyText = null;
    renderCard();
  }
}

// --- рекорды ---------------------------------------------------------------
function fitRecordNames() {
  if (recordsTable.hidden || view !== 'records') return;
  for (const slot of recordsTable.querySelectorAll('.record-name-slot')) {
    const name = slot.firstElementChild;
    if (!name) continue;
    name.style.fontSize = '';
    const slotWidth = slot.getBoundingClientRect().width
      || slot.parentElement?.clientWidth || 0;
    const width = name.getBoundingClientRect().width;
    // Никогда не уменьшаем до нуля: имя должно быть видно всегда.
    if (slotWidth > 8 && width > slotWidth) {
      const size = parseFloat(getComputedStyle(name).fontSize) || 13;
      name.style.fontSize = Math.max(9, size * slotWidth / width) + 'px';
    }
  }
}
new ResizeObserver(() => requestAnimationFrame(fitRecordNames)).observe(recordsTable);
if (document.fonts?.ready) document.fonts.ready.then(fitRecordNames).catch(() => {});

function renderRecords() {
  const tbody = byId('record-rows');
  tbody.replaceChildren();
  const modeNames = { solo: t.modeSolo, vs: t.modeVs, with: t.modeWith };
  records.forEach((entry, index) => {
    const row = tbody.insertRow();
    row.insertCell().textContent = index + 1;
    const slot = document.createElement('span');
    slot.className = 'record-name-slot';
    const name = document.createElement('bdi');
    name.textContent = recordName(entry).toUpperCase();
    slot.append(name);
    const mode = document.createElement('small');
    mode.className = 'record-mode';
    mode.textContent = modeNames[entry.mode ?? 'solo'] ?? modeNames.solo;
    slot.append(mode);
    row.insertCell().append(slot);
    row.insertCell().textContent = entry.score;
    row.insertCell().textContent = entry.lines;
  });
  const highEl = byId('records-high');
  if (highEl) {
    const stored = rom ? loadModeHighs(rom.sha) : { solo: 0, vs: 0, with: 0 };
    const common = records.reduce((best, entry) => Math.max(best, entry.score),
      Math.max(stored.solo, stored.vs, stored.with));
    highEl.hidden = records.length === 0 && common === 0;
    highEl.textContent = highEl.hidden ? '' : `${t.highScore}: ${common}`;
  }
  recordsTable.hidden = records.length === 0;
  byId('records-empty').hidden = records.length > 0;
  byId('records-replay').hidden = !recordsAfterGame;
  byId('records-name').textContent = t.recordName;
  byId('records-score').textContent = t.recordScore;
  byId('records-lines').textContent = t.recordLines;
  byId('records-back').textContent = t.back;
  fitRecordNames();
}

function openRecordEditor(nes) {
  const row = editingRecord(nes);
  if (row === null) return false;
  pendingRecord = readRankedResult(nes, row, rom?.profile?.language);
  if (!pendingRecord) return false;
  pendingRecord.mode = runMode();
  releaseAll();
  engine.setPaused(true);
  recordInput.value = '';
  byId('record-submit').disabled = true;
  menu('record-edit');
  renderRecordEditor();
  return true;
}

function renderRecordEditor() {
  byId('record-edit-title').textContent = t.newRecord;
  byId('record-label').textContent = t.recordName;
  byId('record-submit').textContent = t.saveRecord;
  byId('record-confirm-title').textContent = t.saveRecordPrompt;
  byId('record-confirm-yes').textContent = t.yes;
  byId('record-confirm-no').textContent = t.no;
}

function updateRecordInput(event) {
  if (event.isComposing) return;
  const limited = limitRecordName(recordInput.value);
  if (limited !== recordInput.value) recordInput.value = limited;
  byId('record-submit').disabled = limited.trim().length === 0;
}
recordInput.addEventListener('input', updateRecordInput);
recordInput.addEventListener('compositionend', updateRecordInput);

byId('record-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (view !== 'record-edit' || !pendingRecord) return;
  const name = limitRecordName(recordInput.value).toUpperCase();
  if (!name.trim()) return;
  pendingRecord.name = name;
  byId('record-confirm-name').firstElementChild.textContent = name.toUpperCase();
  menu('record-confirm');
});

byId('record-confirm-no').onclick = () => {
  menu('record-edit');
  recordInput.focus();
};
byId('record-confirm-yes').onclick = () => {
  if (view !== 'record-confirm' || !pendingRecord?.name || !rom) return;
  records = addRecord(rom.sha, pendingRecord, records);
  bumpModeHigh(rom.sha, pendingRecord.mode ?? 'solo', pendingRecord.score);
  pendingRecord = null;
  updateLiveHigh();
  recordsAfterGame = true;
  menu('records');
};

// --- подтверждения ---------------------------------------------------------
function renderSavedMenu() {
  const change = confirmIntent === 'change-rom';
  const titles = {
    'change-rom': t.changeRomPrompt,
    replace: t.replacePrompt,
    'new-game': t.replacePrompt,
    restart: t.restartPrompt,
    menu: t.menuPrompt,
    continue: t.resumePrompt
  };
  byId('confirm-title').textContent = titles[confirmIntent] ?? t.resumePrompt;
  const notes = {
    restart: t.restartNote,
    menu: t.menuNote,
    replace: t.replaceNote,
    'new-game': t.replaceNote
  };
  const note = change ? t.changeRomNote : (notes[confirmIntent] ?? '');
  byId('confirm-note').textContent = note;
  byId('confirm-note').hidden = !note;
  byId('confirm-no').textContent = t.no;
  byId('confirm-yes').textContent = t.yes;
  const preview = document.querySelector('.saved-preview');
  // Снимок колодца прошлой сессии — при «Продолжить» и когда предлагаем
  // начать новую игру поверх сохранённой.
  const previewIntents = new Set(['continue', 'replace', 'new-game']);
  const showPreview = !change && previewIntents.has(confirmIntent) && Boolean(savedInfo);
  preview.hidden = !showPreview;
  byId('confirm-no').classList.toggle('danger', change);
  byId('confirm-yes').classList.toggle('danger', change);
  byId('saved-level').textContent = showPreview && savedInfo
    ? formatText(t.savedLevel, { level: savedInfo.level ?? 0 }) : '';
  const thumbnail = byId('saved-thumbnail');
  const url = showPreview ? savedInfo?.thumbnail : null;
  thumbnail.hidden = !url;
  if (url) thumbnail.src = url;
  else thumbnail.removeAttribute('src');
}

function confirmRun(intent) {
  const fromPause = view === 'pause';
  confirmIntent = intent;
  confirmReturn = view;
  // Из паузы подтверждение должно быть беззвучным: музыка меню не включается.
  suppressMenuMusic = fromPause;
  renderSavedMenu();
  menu('confirm');
  if (fromPause) {
    // Оставляем размытую игру под маленьким окном подтверждения.
    overlay.classList.add('in-game');
    game.hidden = false;
    game.inert = true;
  }
}

// Правовой экран: доступен с карточки, из меню, паузы и настроек.
function openLegal() {
  const from = ['cover', 'home', 'settings', 'pause', 'legal', 'install-cover', 'rom-help'].includes(view) ? view : 'cover';
  legalReturn = from === 'legal' ? legalReturn : from;
  menu('legal');
}

// --- экран настроек --------------------------------------------------------
function renderChrome() {
  renderSettingsInstall();
  byId('settings-change-rom').textContent = t.cardChangeRom;
  byId('settings-change-rom').hidden = !rom;
}

function renderSettings() {
  renderChrome();
  byId('settings-languages').querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.language === settings.language));
  });
}

// --- построение выпадающих опций ------------------------------------------
function addChoice(containerId, key, values, read, change, format = String) {
  const row = document.createElement('div');
  row.className = 'choice-row';
  const heading = document.createElement('small');
  heading.className = 'choice-label';
  const output = document.createElement('output');
  output.className = 'choice-value';
  function arrow(direction) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-arrow ' + (direction < 0 ? 'prev' : 'next');
    button.onclick = () => {
      change(values[(values.indexOf(read()) + direction + values.length) % values.length]);
      settingsChanged();
    };
    return button;
  }
  const previous = arrow(-1), next = arrow(1);
  function refresh() {
    const label = t[key] ?? key;
    heading.textContent = label;
    output.setAttribute('aria-label', label);
    output.textContent = format(read(), t);
    previous.setAttribute('aria-label', t.previous + ' ' + String(label).toLowerCase());
    next.setAttribute('aria-label', t.next + ' ' + String(label).toLowerCase());
  }
  refresh();
  refreshChoices.push(refresh);
  row.append(heading, previous, output, next);
  byId(containerId).append(row);
}

function buildSettingsChoices() {
  addChoice('setup-choices', 'opponent', ['solo', 'vs', 'with'], () => settings.opponent,
    (value) => { settings.opponent = value; persistSettings(); },
    (value) => value === 'vs' ? t.opponentVs : value === 'with' ? t.opponentWith : t.opponentSolo);
  addChoice('setup-choices', 'level', SETUP_LEVELS, () => settings.level, (n) => { settings.level = n; });
  addChoice('setup-choices', 'rows', SETUP_HANDICAPS, () => settings.handicap, (n) => { settings.handicap = n; });
  addChoice('settings-choices', 'effects', VOLUMES, () => settings.sound, (n) => { settings.sound = n; },
    (value) => value ? value + '%' : t.off);
  addChoice('settings-choices', 'music', VOLUMES, () => settings.musicVolume, (n) => { settings.musicVolume = n; },
    (value) => value ? value + '%' : t.off);
  addChoice('settings-choices', 'track', [SHUFFLE, ...TRACKS], () => settings.track, (n) => { settings.track = n; },
    (value) => value === SHUFFLE ? t.shuffle : (t.trackNames.split('|')[value - 1] ?? String(value)));
}

// --- обработчики интерфейса ------------------------------------------------
function openSettings(from) {
  settingsReturn = from;
  menu('settings');
}

function closeSettings() {
  menu(settingsReturn);
  byId(settingsReturn === 'pause' ? 'pause-settings' : 'home-settings')
    .focus({ preventScroll: true });
}

byId('home-settings').onclick = () => openSettings('home');
byId('pause-settings').onclick = () => openSettings('pause');
byId('settings-back').onclick = closeSettings;
byId('settings-change-rom').onclick = () => confirmRun('change-rom');

for (const button of byId('language-switch').querySelectorAll('button')) {
  button.addEventListener('click', () => {
    const code = button.dataset.language;
    if (code !== settings.language) applyLanguage(code);
  });
}
for (const button of byId('settings-languages').querySelectorAll('button')) {
  button.onclick = () => {
    if (button.dataset.language !== settings.language) applyLanguage(button.dataset.language);
  };
}

byId('step-rom').onclick = () => {
  if (cardBusyText) return;
  if (rom) confirmRun('change-rom');
  else openFilePicker();
};
byId('install-help-continue').onclick = goHome;
byId('install-help-back').onclick = () => goHome();
byId('rom-error-retry').onclick = () => openFilePicker();
byId('cover-legal').onclick = openLegal;
byId('cover-help').onclick = () => menu('rom-help');
byId('install-cover-legal').onclick = openLegal;
byId('install-app').onclick = async () => {
  if (!installer) return;
  const outcome = await installer.prompt();
  renderInstallCover();
  if (outcome === 'accepted' || outcome === 'installed') {
    setInstallChoice('installed');
    menu('cover');
  }
};
byId('rom-help-back').onclick = () => menu('cover');
for (const button of document.querySelectorAll('.rom-query')) {
  button.addEventListener('click', async () => {
    const query = button.dataset.query ?? button.textContent ?? '';
    let copied = false;
    try {
      await navigator.clipboard.writeText(query);
      copied = true;
    } catch { /* ниже fallback */ }
    if (!copied) {
      try {
        const area = document.createElement('textarea');
        area.value = query;
        area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.append(area);
        area.select();
        copied = document.execCommand('copy');
        area.remove();
      } catch { copied = false; }
    }
    button.classList.add('copied');
    clearTimeout(button._copyTimer);
    button._copyTimer = setTimeout(() => button.classList.remove('copied'), 1400);
  });
}
byId('home-legal').onclick = openLegal;
byId('pause-legal').onclick = openLegal;
byId('legal-back').onclick = () => menu(legalReturn);

byId('confirm-no').onclick = () => {
  suppressMenuMusic = false;
  const back = confirmIntent === 'change-rom'
    ? (['settings', 'home', 'cover'].includes(confirmReturn) ? confirmReturn : 'settings')
    : (confirmIntent === 'restart' || confirmIntent === 'menu' ? 'pause' : 'home');
  menu(back);
};
byId('confirm-yes').onclick = () => {
  suppressMenuMusic = false;
  if (confirmIntent === 'change-rom') { beginChangeRom(); return; }
  if (confirmIntent === 'replace' || confirmIntent === 'new-game') { menu('setup'); return; }
  if (confirmIntent === 'restart') { restart(); return; }
  if (confirmIntent === 'menu') { home(); return; }
  void continueSavedRun();
};

byId('play').onclick = () => {
  if (!rom || engineState !== 'ready') return;
  unlockMenuMusic();
  if (mode === MODE_FULL) {
    if (savedInfo) confirmRun('replace');
    else menu('setup');
  } else {
    playAsIs();
  }
};
byId('continue-run').onclick = () => confirmRun('continue');
byId('records').onclick = () => { recordsAfterGame = false; menu('records'); };
byId('update-check').onclick = () => { void checkUpdatesNow(); };
byId('home-save-record').onclick = () => {
  if (!pendingVsRecord) return;
  pendingRecord = { ...pendingVsRecord, name: '' };
  pendingVsRecord = null;
  menu('record-edit');
};
byId('setup-back').onclick = () => menu('home');
byId('start').onclick = () => { void beginFull(); };
byId('resume').onclick = resume;
byId('restart').onclick = () => confirmRun('restart');
byId('main-menu').onclick = () => confirmRun('menu');
afterGame.onclick = byId('records-replay').onclick = () => {
  releaseAll();
  engine?.setPaused(true);
  if (mode === MODE_FULL) menu('setup');
  else menu('home');
};
byId('records-back').onclick = () => menu('home');

byId('rom-file').addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  try { event.target.value = ''; } catch { /* не страшно */ }
  if (file) void importRomFile(file);
});

// --- drag&drop ROM ---------------------------------------------------------
let dragDepth = 0;
function isDropView() {
  return view === 'cover';
}
overlay.addEventListener('dragenter', (event) => {
  event.preventDefault();
  if (!isDropView()) return;
  dragDepth++;
  overlay.classList.add('dragging');
});
overlay.addEventListener('dragover', (event) => {
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
});
overlay.addEventListener('dragleave', (event) => {
  event.preventDefault();
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) overlay.classList.remove('dragging');
});
overlay.addEventListener('drop', (event) => {
  event.preventDefault();
  dragDepth = 0;
  overlay.classList.remove('dragging');
  if (!isDropView()) return;
  const file = event.dataTransfer?.files?.[0];
  if (file) void importRomFile(file);
});

// --- игровые кнопки картриджа ---------------------------------------------
function advanceGameOver() {
  if (view === 'game' && mode === MODE_FULL) endGameWait(engine.nes);
}
gameOverNext.onclick = advanceGameOver;
byId('screen').addEventListener('click', () => {
  if (view !== 'game' || mode !== MODE_FULL) return;
  if (activeScene === 'dance') tapCartridge('a');
  if (activeScene === 'gameover') advanceGameOver();
});

// --- глобальные запреты ----------------------------------------------------
for (const type of ['contextmenu', 'selectstart', 'dragstart', 'dblclick', 'gesturestart', 'gesturechange']) {
  document.addEventListener(type, (event) => {
    if (event.target === recordInput && ['contextmenu', 'selectstart', 'dblclick'].includes(type)) return;
    event.preventDefault();
  }, { passive: false });
}
document.addEventListener('wheel', (event) => {
  if (event.ctrlKey) event.preventDefault();
}, { passive: false });

// --- клавиатура ------------------------------------------------------------
function isGameView() { return view === 'game'; }

window.addEventListener('keydown', (event) => {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target === recordInput) return;
  const code = event.code;
  if (event.isTrusted) unlockMenuMusic();
  if (isGameView()) {
    if (mode === MODE_FULL && activeScene === 'gameover' && (code === 'Enter' || code === 'Space')) {
      event.preventDefault();
      if (!event.repeat) advanceGameOver();
    } else if (BINDINGS[code]) {
      event.preventDefault();
      setInput(code, BINDINGS[code], true);
    } else if (['Escape', 'KeyP', 'Space', 'Enter'].includes(code)) {
      event.preventDefault();
      if (!event.repeat) {
        if (code === 'Enter' && !resultBar.hidden && !afterGame.hidden) afterGame.click();
        else pause();
      }
    }
    return;
  }
  if (code === 'Escape' || (code === 'KeyP' && view === 'pause')) {
    if (view === 'record-confirm' && code === 'Escape') {
      event.preventDefault();
      byId('record-confirm-no').click();
      return;
    }
    if (!['settings', 'pause', 'setup', 'confirm', 'records', 'cover', 'install-help', 'home', 'legal'].includes(view)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (view === 'legal') menu(legalReturn);
    else if (view === 'settings') closeSettings();
    else if (view === 'pause') resume();
    else if (view === 'home' || view === 'cover') return;
    else home();
    return;
  }
  if (view === 'home' && code === 'Enter' && !event.target.closest('button')) {
    event.preventDefault();
    if (!event.repeat && loaded) byId(savedInfo ? 'continue-run' : 'play').click();
  }
});
window.addEventListener('keyup', (event) => setInput(event.code, BINDINGS[event.code], false));
window.addEventListener('pointerup', (event) => {
  if (!event.isTrusted) return;
  if (view === 'game') engine?.wakeAudio();
  else unlockMenuMusic();
}, { capture: true });

// --- страница/аудио --------------------------------------------------------
function suspend(save = true) {
  pause(save);
}
window.addEventListener('blur', () => suspend(true));

function hidePage() {
  if (!pageLeaving && (view === 'game' || view === 'pause' || (view === 'settings' && settingsReturn === 'pause'))) {
    saveCurrentRun(true);
  }
  pageLeaving = true;
  engine?.stopMenuMusic?.();
  suspend(false);
  engine?.setAudioPageActive?.(false);
}

function showPage() {
  if (document.hidden) return;
  pageLeaving = false;
  engine?.setAudioPageActive?.(true);
  syncMenuMusic();
}
window.addEventListener('resize', schedulePadMetrics);
window.addEventListener('orientationchange', schedulePadMetrics);
window.addEventListener('pagehide', hidePage);
window.addEventListener('pageshow', showPage);
window.addEventListener('focus', showPage);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hidePage();
  else showPage();
});

window.addEventListener('storage', (event) => {
  if (!rom) return;
  if (event.key === recordsKey(rom.sha) || event.key === null) {
    records = loadRecords(rom.sha);
    if (view === 'records') renderRecords();
  }
});

// --- запуск ----------------------------------------------------------------
async function boot() {
  loadSettings();
  buildSettingsChoices();
  localize();
  renderAll();
  menu('cover', { focus: false });

  try {
    store = await openStore();
  } catch (error) {
    store = null;
    storeError = error;
    console.warn('IndexedDB unavailable', error);
  }

  installer = initInstall({
    canReload: () => view === 'home' || view === 'cover',
    onStateChange: () => renderInstallStatus()
  });

  if (store) {
    let active = null;
    try {
      active = await store.getActiveRom();
    } catch (error) {
      console.warn('active ROM read failed', error);
    }
    if (active?.sha) {
      try {
        const bytes = await store.getActiveRomBytes();
        if (!bytes?.length) throw new Error('stored ROM is empty');
        rom = { ...active, bytes, profile: active.profile ?? null };
        mode = rom.profile?.mode === MODE_FULL ? MODE_FULL : 'compatible';
        const storedLanguage = rom.profile?.language === 'ru' ? 'ru' : 'en';
        if (settings.language !== storedLanguage) {
          settings.language = storedLanguage;
          persistSettings();
        }
        coverDataUrl = await readUsableCover(active.sha);
        if (mode === MODE_FULL) {
          records = loadRecords(active.sha);
          runStore = await openSavedRun(active.sha);
          if (runStore) {
            try { savedInfo = await runStore.read(); } catch { savedInfo = null; }
          }
        }
      } catch (error) {
        console.warn('stored ROM is unusable', error);
        rom = null;
        await store.deleteRomData(active.sha).catch(() => {});
      }
    }
  }

  renderAll();
  updateSplash();
  if (!rom) hideSplash();
  const ua = navigator.userAgent;
  const iphone = /iPhone|iPad|iPod/i.test(ua);
  const android = /Android/i.test(ua);
  const standalone = navigator.standalone === true
    || window.matchMedia?.('(display-mode: standalone)')?.matches === true;
  if ((iphone || android) && !standalone) {
    menu('install-cover');
    hideSplash();
    return;
  }
  if (!rom) {
    menu('cover');
  } else if (!installResolved()) {
    menu('cover');
  } else {
    menu('home');
  }
  if (rom) void loadEngine();
}

let orientationWatch = 0;
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && view === 'game') renderer.resize();
});

// При повороте iOS иногда ещё держит принудительную высоту viewport из
// портрета — снимаем её сразу и несколько раз пересчитываем размер канвы.
window.addEventListener('orientationchange', () => {
  const meta = document.querySelector('meta[name="viewport"]');
  if (meta?.dataset.baseContent) {
    meta.content = meta.dataset.baseContent;
    meta.dataset.fullHeight = '0';
  }
  const resize = () => {
    if (view !== 'game' || game.hidden) return;
    try { renderer.resize(); syncPadMetrics(); } catch { /* ещё не готово */ }
  };
  resize();
  for (const delay of [80, 180, 300, 500, 800, 1200, 1800]) setTimeout(resize, delay);
  clearInterval(orientationWatch);
  orientationWatch = setInterval(resize, 120);
  setTimeout(() => clearInterval(orientationWatch), 2000);
});

// Страховка: любое изменение размеров окна в игре пересчитывает канву.
let resizeWatchTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(resizeWatchTimer);
  resizeWatchTimer = setTimeout(() => {
    if (view !== 'game') return;
    try { renderer.resize(); syncPadMetrics(); } catch { /* ещё не готово */ }
  }, 60);
});
// iOS PWA иногда не шлёт orientationchange: слушаем visualViewport/orientation.
const scheduleRendererResize = () => {
  if (view !== 'game') return;
  try { renderer.resize(); syncPadMetrics(); } catch { /* ещё не готово */ }
};
window.visualViewport?.addEventListener('resize', () => setTimeout(scheduleRendererResize, 80));
window.screen?.orientation?.addEventListener?.('change', () => {
  setTimeout(scheduleRendererResize, 80);
  setTimeout(scheduleRendererResize, 350);
  setTimeout(scheduleRendererResize, 900);
});

// Начальный экран нужен сразу, даже пока IndexedDB открывается.
try {
  await boot();
} catch (error) {
  console.error(error);
  try { showNotice(translations[settings.language].errEngine); } catch { /* страница пустая */ }
}

// --- диагностика экрана: ?diag=1 или 5 быстрых тапов по шестерёнке ----------
const DIAG_ID = 'viewport-diag';
function showViewportDiagnostics() {
  if (document.getElementById(DIAG_ID)) return;
  const box = document.createElement('pre');
  box.id = DIAG_ID;
  box.style.cssText = 'position:fixed;left:6px;top:calc(env(safe-area-inset-top, 0px) + 6px);z-index:9999;margin:0;max-width:calc(100% - 12px);'
    + 'padding:6px 8px;background:rgba(0,0,0,.85);color:#7fff9f;font:10px/1.35 monospace;'
    + 'white-space:pre-wrap;border:1px solid #7fff9f;pointer-events:none';
  const top = document.createElement('div');
  top.style.cssText = 'position:fixed;left:0;right:0;top:0;height:6px;background:#0ff;z-index:9998;pointer-events:none';
  const bottom = document.createElement('div');
  bottom.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:6px;background:#f0f;z-index:9998;pointer-events:none';
  document.body.append(top, box, bottom);
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;visibility:hidden;'
    + 'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.append(probe);
  const read = () => {
    const cs = getComputedStyle(probe);
    const vv = window.visualViewport;
    const machine = byId('machine');
    const game = byId('game');
    box.textContent = [
      `inner ${innerWidth}×${innerHeight}  dpr ${devicePixelRatio}`,
      `meta ${document.querySelector('meta[name=\"viewport\"]')?.content || '—'}`,
      `vv ${vv ? `${Math.round(vv.width)}×${Math.round(vv.height)} off ${Math.round(vv.offsetTop)} scale ${vv.scale.toFixed(3)}` : '—'}`,
      `screen ${screen.width}×${screen.height}  standalone ${navigator.standalone === true}`,
      `doc ${document.documentElement.clientWidth}×${document.documentElement.clientHeight} scrollH ${document.documentElement.scrollHeight}`,
      `env safe T${cs.paddingTop} R${cs.paddingRight} B${cs.paddingBottom} L${cs.paddingLeft}`,
      `machine ${machine ? `${Math.round(machine.getBoundingClientRect().width)}×${Math.round(machine.getBoundingClientRect().height)}` : '—'}`,
      `game ${game ? `${Math.round(game.getBoundingClientRect().height)}` : '—'}`,
    ].join('\n');
  };
  read();
  addEventListener('resize', read);
  window.visualViewport?.addEventListener('resize', read);
  setInterval(read, 1000);
  const hide = () => { box.remove(); top.remove(); bottom.remove(); probe.remove(); };
  box.addEventListener('click', hide);
}
if (new URLSearchParams(location.search).has('diag')) showViewportDiagnostics();

