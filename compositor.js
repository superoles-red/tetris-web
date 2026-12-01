// Раскладка оригинального кадра 256×240: кадр приходит из PPU движка
// (ppu.buffer в формате BGR 0x00BBGGRR), координаты — из несжатой картинки NES.
// Никаких файлов с графикой игры здесь нет: всё, что видно, — пиксели ROM
// игрока, отрисованные его же PPU.
const LABELS = {
  next: [16, 16, 32, 8],
  score: [108, 16, 40, 8],
  lines: [108, 32, 40, 8],
  level: [108, 48, 40, 8],
  high: [160, 16, 80, 8],
  stats: [176, 48, 40, 8],
  ranking: [64, 80, 136, 8]
};
// В русском переводе подписи стоят в других клетках nametable.
const RU_LABELS = {
  ...LABELS,
  score: [112, 16, 32, 8],
  high: [168, 16, 48, 8],
  stats: [152, 48, 80, 8],
  ranking: [104, 80, 48, 8]
};
const NUMBERS = {
  score: [7, 12, 2], lines: [9, 12, 4], level: [11, 12, 6], high: [19, 29, 4]
};
const GAME = new Set(['play', 'pause', 'gameover', 'dance']);
const BLACK = 0xff000000;
const SRC_WIDTH = 256;
const STAGE_WIDTH = 33;
const SOLO_DANCERS = 6;
const WELL_W = 88;
const WELL_H = 184;
const WELL_BORDER = 4;
const PAUSE_CORNER = 64;
const BORDER_INK = '#3cabff';
const round = Math.round;

function numberBox(ppu, key) {
  let [first, last, row] = NUMBERS[key];
  const address = 0x2000 + 32 * row;
  while (first < last && !ppu.vramMem[address + first]) first++;
  while (last > first && !ppu.vramMem[address + last]) last--;
  return [first * 8, row * 8, (last - first + 1) * 8, 8];
}

// OAM 0–3 — живая фигура, 8–11 — превью. Две строки появления делят HUD
// с оригинальной панелью: переносим только настоящие тайлы блоков.
function copyPiece(ppu, pixels, first, originX, originY, destX, destY, width, height) {
  const oam = ppu.spriteMem;
  for (let index = first; index < first + 4; index++) {
    const i = index * 4;
    const left = oam[i + 3] - originX;
    const top = oam[i] + 1 - originY;
    if (left >= width || top >= height || left <= -8 || top <= -8) continue;
    const attr = oam[i + 2];
    const tile = ppu.ptTile[256 * ppu.f_spPatternTable + oam[i + 1]].pix;
    for (let y = Math.max(0, -top); y < Math.min(8, height - top); y++) {
      const row = (attr & 128 ? 7 - y : y) * 8;
      const offset = (destY + top + y) * SRC_WIDTH + destX + left;
      for (let x = Math.max(0, -left); x < Math.min(8, width - left); x++) {
        const ink = tile[row + (attr & 64 ? 7 - x : x)];
        if (ink) pixels[offset + x] = BLACK | ppu.sprPalette[(attr & 3) * 4 + ink];
      }
    }
  }
}

export class Compositor {
  constructor(canvas, resultBar) {
    this.canvas = canvas;
    this.resultBar = resultBar;
    this.game = canvas.closest('#game');
    this.ctx = canvas.getContext('2d');
    this.source = document.createElement('canvas');
    this.source.width = SRC_WIDTH;
    this.source.height = 312;
    this.sourceCtx = this.source.getContext('2d', { alpha: false });
    this.image = this.sourceCtx.createImageData(SRC_WIDTH, 312);
    this.pixels = new Uint32Array(this.image.data.buffer);
    this.frameImage = null;
    this.frameReady = false;
    this.opponent = false;
    this.shared = false;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
  }

  resize() {
    const w = Math.max(1, round(this.canvas.clientWidth));
    const h = Math.max(1, round(this.canvas.clientHeight));
    // Игра может быть скрыта (рекорды/меню): не уменьшаем канву в 1×1,
    // иначе после возврата картинка растягивается.
    if (w < 2 || h < 2) return;
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;
    this.landscape = window.matchMedia('(orientation: landscape)').matches;
    if (!this.landscape) {
      const style = getComputedStyle(this.game);
      const padStyle = getComputedStyle(document.querySelector('.pad') ?? this.game);
      // env() в кастомных свойствах не парсится в JS — берём фактические
      // позиции элементов (пауза/нижний ряд), они уже учитывают safe-area.
      const gameRect = this.game.getBoundingClientRect();
      const pauseRect = document.getElementById('pause-key')?.getBoundingClientRect();
      const rowRect = document.querySelector('.pad .moves')?.getBoundingClientRect();
      this.safeTop = pauseRect ? Math.max(0, Math.round(pauseRect.top - gameRect.top - 8)) : 0;
      this.controlsHeight = rowRect
        ? Math.max(40, Math.round(gameRect.bottom - rowRect.top + 12))
        : parseFloat(style.getPropertyValue('--portrait-controls-height')) || 54;
      this.safeLeft = 0;
      this.safeRight = 0;
      this.safeBottom = 0;
      this.infoWidth = Math.max(92, Math.min(112, Math.round(this.game.clientWidth * .25)));
      // размер паузы задан на .pad — читаем оттуда, иначе не учитываем его в раскладке
      this.pauseSize = parseFloat(padStyle.getPropertyValue('--pause-size'))
        || parseFloat(style.getPropertyValue('--pause-size')) || 46;
      this.dropWidth = parseFloat(style.getPropertyValue('--portrait-drop-width')) || this.infoWidth;
      this.dropTop = (parseFloat(style.getPropertyValue('--portrait-drop-top')) || 45) / 100;
      this.dropHeight = parseFloat(style.getPropertyValue('--portrait-drop-height')) || 120;
      this.controlsHeight = parseFloat(style.getPropertyValue('--portrait-controls-height')) || 54;
    }
    this.paint();
  }

  /**
   * @param {Uint32Array} buffer кадр PPU движка (BGR 0x00BBGGRR)
   * @param {string} scene 'play'|'pause'|'gameover'|'dance'|'scores'|'raw'
   * @param {object} nes фасад движка (cpu.mem, ppu, cartridgeLanguage)
   */
  draw(buffer, scene, nes) {
    if (!buffer || !nes?.ppu) return;
    // Страховка от рассинхрона размера канвы и CSS (после скрытия игры,
    // поворотов и т.п.): перед кадром выравниваем буфер.
    const cw = Math.round(this.canvas.clientWidth);
    const ch = Math.round(this.canvas.clientHeight);
    if (cw > 1 && ch > 1 && (this.canvas.width !== cw || this.canvas.height !== ch)) {
      this.resize();
    }
    this.nes = nes;
    const language = nes.cartridgeLanguage === 'ru' ? 'ru' : 'en';
    this.labels = language === 'ru' ? RU_LABELS : LABELS;
    if (this.scene !== 'dance' || scene !== 'dance') this.firstFloor = SOLO_DANCERS - 1;
    this.scene = scene;
    const pixels = this.pixels;
    for (let i = 0; i < 256 * 240; i++) pixels[i] = BLACK | buffer[i];
    if (scene === 'scores') {
      // Обычные буквы таблицы — небесный цвет из рамки; редактируемую букву
      // картридж мигает отдельной палитрой спрайтов, её не трогаем.
      const tableInk = 0xdc0e22, borderInk = 0xffab3c; // JSNES BGR
      for (let y = 96; y < 216; y++) {
        for (let x = 56; x < 200; x++) {
          const i = y * 256 + x;
          if ((buffer[i] & 0xffffff) === tableInk) pixels[i] = BLACK | borderInk;
        }
      }
    }
    if (GAME.has(scene)) {
      const ppu = nes.ppu;
      pixels.fill(BLACK, 256 * 240);
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 10; col++) {
          const tile = ppu.vramMem[0x2000 + (row + 6) * 32 + col + 2];
          if (tile === 0 || tile > 15) continue;
          for (let line = 0; line < 8; line++) {
            const from = (48 + row * 8 + line) * 256 + 16 + col * 8;
            const to = (240 + row * 8 + line) * 256 + col * 8;
            for (let j = 0; j < 8; j++) pixels[to + j] = BLACK | buffer[from + j];
          }
        }
      }
      copyPiece(ppu, pixels, 0, 16, 48, 0, 240, 80, 16);
      copyPiece(ppu, pixels, 8, 16, 24, 80, 240, 32, 24);
      if (this.opponent) {
        for (let row = 0; row < 2; row++) {
          for (let col = 0; col < 10; col++) {
            const tile = ppu.vramMem[0x2000 + (row + 6) * 32 + col + 20];
            if (tile === 0 || tile > 15) continue;
            for (let line = 0; line < 8; line++) {
              const from = (48 + row * 8 + line) * 256 + 160 + col * 8;
              const to = (240 + row * 8 + line) * 256 + 160 + col * 8;
              for (let j = 0; j < 8; j++) pixels[to + j] = BLACK | buffer[from + j];
            }
          }
        }
        copyPiece(ppu, pixels, 4, 160, 48, 160, 240, 80, 16);
      }
      if (this.shared) {
        // Спрайты обоих игроков над общим колодцем: фигуры видны в момент
        // появления, как в обычном режиме, а не «из-за рамки».
        copyPiece(ppu, pixels, 0, 80, 48, 0, 272, 96, 32);
        copyPiece(ppu, pixels, 4, 80, 48, 0, 272, 96, 32);
        // Отдельная прозрачная полоса: фон под фигурами не закрашиваем.
        if (!this.sharedSpawn) {
          this.sharedSpawn = document.createElement('canvas');
          this.sharedSpawn.width = 96;
          this.sharedSpawn.height = 32;
        }
        const spawnCtx = this.sharedSpawn.getContext('2d');
        const spawnImage = spawnCtx.createImageData(96, 32);
        const spawnPixels = new Uint32Array(spawnImage.data.buffer);
        for (let y = 0; y < 32; y++) {
          for (let x = 0; x < 96; x++) {
            const v = pixels[(272 + y) * SRC_WIDTH + x];
            spawnPixels[y * 96 + x] = (v & 0xffffff) ? (0xff000000 | (v & 0xffffff)) : 0;
          }
        }
        spawnCtx.putImageData(spawnImage, 0, 0);
      }
      if (this.shared) {
        // В общем колодце два окна NEXT — берём оба прямо из кадра.
        this.preview = this.inkBounds(16, 24, 32, 28);
        this.preview2 = this.inkBounds(208, 24, 32, 28);
      } else {
        // В обычном и VS режимах показываем только следующую фигуру игрока.
        this.preview = this.inkBounds(80, 240, 32, 24);
        this.preview2 = null;
      }
      this.graph = this.graphBox(buffer);
      if (scene === 'dance') {
        const ram = nes.cpu.mem;
        if (ram[0x6a] < 0x7c) {
          const count = Math.min(SOLO_DANCERS, 1 + ram[0x70] + 2 * ram[0x72]);
          this.firstFloor = SOLO_DANCERS - count;
        } else {
          for (let i = 0; i < SOLO_DANCERS; i++) {
            if (ram[0x01a2 + i]) this.firstFloor = Math.min(this.firstFloor, SOLO_DANCERS - i - 1);
          }
        }
      }
    }
    this.sourceCtx.putImageData(this.image, 0, 0);
    this.paint();
  }

  inkBounds(x, y, w, h) {
    let x1 = w, x2 = -1, y1 = h, y2 = -1;
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        if ((this.pixels[(y + row) * 256 + x + col] & 0xffffff) === 0) continue;
        x1 = Math.min(x1, col); x2 = Math.max(x2, col);
        y1 = Math.min(y1, row); y2 = Math.max(y2, row);
      }
    }
    return x2 < 0 ? null : [x + x1, y + y1, x2 - x1 + 1, y2 - y1 + 1];
  }

  graphBox(buffer) {
    for (let y = 64; y < 208; y++) {
      for (let x = 168; x < 224; x++) {
        if (buffer[y * 256 + x] & 0xffffff) return [168, y, 56, 224 - y];
      }
    }
    return [168, 208, 56, 16];
  }

  blit(rect, x, y, width, height) {
    if (!rect || width <= 0 || height <= 0) return;
    const x1 = round(x), y1 = round(y);
    this.ctx.drawImage(this.source, ...rect, x1, y1, round(x + width) - x1, round(y + height) - y1);
  }

  fit(rect, cx, y, scale, maxWidth = Infinity) {
    if (!rect) return;
    const size = Math.min(scale, maxWidth / rect[2]);
    this.blit(rect, cx - rect[2] * size / 2, y, rect[2] * size, rect[3] * size);
  }

  drawCpuLabel(cx, y, small, labelWidth) {
    const glyphs = {
      C: ['..###', '.#...', '#....', '#....', '#....', '.#...', '..###'],
      P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
      U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.']
    };
    const ctx = this.ctx;
    const unit = Math.max(1, (small * 8) / 7);
    const width = 3 * 5 * unit + 2 * unit;
    let x = cx + labelWidth / 2 + small;
    if (x + width > this.width - 2) x = cx - labelWidth / 2 - width - small;
    ctx.save();
    ctx.fillStyle = '#bef2ff';
    ctx.imageSmoothingEnabled = false;
    let offset = 0;
    for (const ch of 'CPU') {
      const glyph = glyphs[ch];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] !== '#') continue;
          ctx.fillRect(Math.round(x + offset + col * unit), Math.round(y + 0.5 * small + row * unit), Math.ceil(unit), Math.ceil(unit));
        }
      }
      offset += 5 * unit + unit;
    }
    ctx.restore();
  }

  metric(key, cx, y, width, scale, previewHeight = Infinity, previewOverride = null, cpu = false) {
    let label = this.labels[key];
    // У подписи NEXT в оригинальном кадре слева есть белая кромка — срезаем.
    if (key === 'next' && label[2] > 8) label = [label[0] + 1, label[1], label[2] - 1, label[3]];
    const small = Math.min(scale, width / label[2]);
    this.fit(label, cx, y, small);
    if (cpu) this.drawCpuLabel(cx, y, small, label[2] * small);
    const top = y + 8 * small + 4 * scale;
    const preview = previewOverride ?? this.preview;
    if (key === 'next') {
      if (preview) this.fit(preview, cx, top, Math.min(scale * 1.4, previewHeight / preview[3]), width);
    } else {
      this.fit(numberBox(this.nes.ppu, key), cx, top, scale * 1.4, width);
    }
  }

  stats(cx, y, width, height, scale) {
    this.fit(this.labels.stats, cx, y, scale, width);
    const top = y + 11 * scale;
    this.chart(cx, top, width, height - 11 * scale, scale * 1.3);
  }

  chart(cx, y, width, height, scale, bottomAlign = false) {
    const graph = this.graph;
    const designRows = bottomAlign ? 30 : 20;
    const zoom = Math.min(scale, width / 56, Math.max(.5, height / designRows));
    const keyHeight = 16 * zoom;
    const bars = graph[3] - 16;
    const barHeight = Math.max(0, Math.min(bars * zoom, height - keyHeight));
    const top = y + (bottomAlign ? height - barHeight - keyHeight : 0);
    if (bars) this.blit([168, graph[1], 56, bars], cx - 28 * zoom, top, 56 * zoom, barHeight);
    this.blit([168, 208, 56, 16], cx - 28 * zoom, top + barHeight, 56 * zoom, keyHeight);
    return top + barHeight + keyHeight;
  }

  // Наш собственный бортик колодца: у нас нет вырезанной из игры рамки,
  // поэтому вокруг оригинального кадра рисуем простой нейтральный контур.
  bezel(left, top, width, height, k) {
    const line = Math.max(1, round(1.6 * k));
    this.ctx.strokeStyle = BORDER_INK;
    this.ctx.lineWidth = line;
    this.ctx.strokeRect(round(left) + line / 2, round(top) + line / 2,
      round(width) - line, round(height) - line);
  }

  /** Режим игры: 'solo', 'vs' (соперник) или 'with' (общий колодец). */
  setGameMode(mode) {
    this.opponent = mode === 'vs';
    this.shared = mode === 'with';
  }

  /** Общий колодец режима WITH COMPUTER: 12×18 клеток, два игрока. */
  sharedWell(left, top, k) {
    const border = 8 * k;
    const width = 96 * k + border * 2;
    // 32 px спавна + 144 px поля = 176 px; рамка по 8 px с каждой стороны.
    const height = 176 * k + border * 2;
    const x = round(left), y = round(top);
    this.wellRect = [x, y, round(width), round(height)];
    this.frameRect(x, y, round(width), round(height), Math.max(6, round(border)));
    const innerX = x + Math.round(border), innerY = y + Math.round(border);
    const innerW = round(width) - Math.round(border) * 2;
    const innerH = round(height) - Math.round(border) * 2;
    if (innerW > 1 && innerH > 1) {
      // Внутри рамки: 4 клетки спавна сверху + 18 клеток поля, единый масштаб.
      this.blit([80, 80, 96, 144], innerX, innerY + 32 * k, innerW, 144 * k);
      if (this.sharedSpawn) {
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.drawImage(this.sharedSpawn, innerX, innerY, innerW, 32 * k);
      }
    }
  }

  /** Маленький колодец компьютера: тот же кадр игры, но из правого колодца. */
  miniWell(left, top, unit, borderPx) {
    const x = round(left), y = round(top);
    const width = WELL_W * unit, height = WELL_H * unit;
    const previous = this.wellRect;
    this.wellRect = [x, y, width, height];
    this.frameRect(x, y, width, height, round(borderPx));
    const border = round(borderPx);
    const innerX = x + border, innerY = y + border;
    const innerW = width - border * 2, innerH = height - border * 2;
    if (innerW > 1 && innerH > 1) {
      const spawnH = round(16 * unit);
      this.blit([160, 240, 80, 16], innerX, innerY, innerW, spawnH);
      this.blit([160, 64, 80, 160], innerX, innerY + spawnH, innerW, innerH - spawnH);
    }
    this.wellRect = previous;
  }

  // Игровая рамка (40×40, как frame.png): ею обводим колодец и панели HUD.
  setFrameImage(url) {
    if (!url) return;
    const image = new Image();
    image.onload = () => {
      this.frameImage = image;
      this.frameReady = true;
    };
    image.src = url;
  }

  /** 9-slice из игровой рамки: углы 16×16, кромки нативными тайлами. */
  frameRect(left, top, width, height, border) {
    const x = round(left), y = round(top), w = round(width), h = round(height);
    const b = Math.max(2, Math.round(border));
    if (w < 4 * b || h < 4 * b) return false;
    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000';
    ctx.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
    if (!this.frameReady || !this.frameImage) {
      ctx.strokeStyle = BORDER_INK;
      ctx.lineWidth = Math.max(2, b / 3);
      ctx.strokeRect(x + b / 2, y + b / 2, w - b, h - b);
      ctx.restore();
      return true;
    }
    const img = this.frameImage;
    const slice = img.width >= 48 ? 16 : 16;
    const middle = img.width - slice * 2;
    const tile = b;
    // углы
    ctx.drawImage(img, 0, 0, slice, slice, x, y, b, b);
    ctx.drawImage(img, img.width - slice, 0, slice, slice, x + w - b, y, b, b);
    ctx.drawImage(img, 0, img.height - slice, slice, slice, x, y + h - b, b, b);
    ctx.drawImage(img, img.width - slice, img.height - slice, slice, slice, x + w - b, y + h - b, b, b);
    // кромки: нативный тайл игровой рамки, без растяжения
    for (let cx = b; cx < w - b - 0.5; cx += tile) {
      const cw = Math.min(tile, w - b - cx);
      ctx.drawImage(img, slice, 0, middle, slice, x + cx, y, cw, b);
      ctx.drawImage(img, slice, img.height - slice, middle, slice, x + cx, y + h - b, cw, b);
    }
    for (let cy = b; cy < h - b - 0.5; cy += tile) {
      const ch = Math.min(tile, h - b - cy);
      ctx.drawImage(img, 0, slice, slice, middle, x, y + cy, b, ch);
      ctx.drawImage(img, img.width - slice, slice, slice, middle, x + w - b, y + cy, b, ch);
    }
    ctx.restore();
    return true;
  }

  well(left, top, k) {
    const width = round(WELL_W * k), height = round(WELL_H * k);
    // Нативная рамка 16 px из игры: не сжимаем её, чтобы узор оставался чётким.
    const border = this.frameReady && this.frameImage && this.frameImage.width >= 48
      ? 16
      : Math.max(4, Math.round(WELL_BORDER * k));
    const x = round(left), y = round(top);
    this.wellRect = [x, y, width, height];
    this.frameRect(x, y, width, height, border);
    const innerX = x + border, innerY = y + border;
    const innerW = width - border * 2, innerH = height - border * 2;
    if (this.scene === 'dance') {
      this.dance(innerX, innerY, k);
      return;
    }
    if (innerW > 1 && innerH > 1) {
      // Верхние 2 ряда — зона спавна, которую draw() собрал из игровых
      // спрайтов (без фонового мусора), остальные 20 рядов — само поле.
      const spawnH = round(innerH / 11);
      this.blit([0, 240, 80, 16], innerX, innerY, innerW, spawnH);
      this.blit([16, 64, 80, 160], innerX, innerY + spawnH, innerW, innerH - spawnH);
    }
    if (this.scene === 'pause') this.fit([96, 64, 64, 16], innerX + (innerW - 64 * k) / 2, innerY + 70 * k, k);
  }

  thumbnail() {
    if (!this.wellRect || this.wellRect[2] < 1 || this.wellRect[3] < 1) return null;
    const preview = document.createElement('canvas');
    preview.width = WELL_W;
    preview.height = WELL_H;
    const ctx = preview.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.canvas, ...this.wellRect, 0, 0, WELL_W, WELL_H);
    return preview.toDataURL('image/png');
  }

  dance(x, y, k) {
    const tally = [88, 120, 152, 184, 208];
    this.fit([16, 64, 80, 16], x + 40 * k, y + 3 * k, .9 * k);
    for (let i = 0; i < tally.length; i++) {
      this.fit([16, tally[i], 80, 16], x + 40 * k, y + (21 + 16.5 * i) * k, .86 * k);
    }
    const count = SOLO_DANCERS - this.firstFloor;
    const cols = count >= 3 ? 2 : 1;
    const rows = Math.ceil(count / cols);
    const s = Math.min(72 / (cols * STAGE_WIDTH + (cols - 1) * 4), 69 / (rows * 24 + (rows - 1) * 2));
    const sceneTop = 104 + (69 - (rows * 24 + (rows - 1) * 2) * s) / 2;
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, count - row * cols);
      const start = 40 - ((STAGE_WIDTH * inRow + (inRow - 1) * 4) * s) / 2;
      const floor = this.firstFloor + i;
      this.blit([112, 85 + 24 * floor, STAGE_WIDTH, 24], x + (start + (i % cols) * (STAGE_WIDTH + 4) * s) * k,
        y + (sceneTop + row * 26 * s) * k, STAGE_WIDTH * s * k, 24 * s * k);
    }
  }

  sideHUD(x, top, width, height, keys, framed = false) {
    if (this.scene === 'dance') keys = keys.filter(key => key !== 'next');
    const cx = x + width / 2;
    const slots = keys.map(key => key === 'next' || key === 'next2' || key === 'stats' ? 38 : 25);
    const slotTotal = slots.reduce((a, b) => a + b, 0);
    const gaps = keys.length - 1;
    const scale = Math.min(width / 50, height / (slotTotal + 6 * gaps), 2.6);
    const gap = gaps ? Math.min((framed ? 12 : 24) * scale, (height - slotTotal * scale) / gaps) : 0;
    const total = slotTotal * scale + gap * gaps;
    let y = top + (framed ? 0 : Math.max(0, (height - total) / 2));
    if (framed) this.hudPanel(x - 3, y - 4, width + 6, total + 8);
    keys.forEach((key, i) => {
      const slot = slots[i] * scale;
      if (key === 'stats') this.stats(cx, y, width, slot, scale);
      else if (key === 'next2') this.metric('next', cx, y, width, scale, slot - 12 * scale, this.preview2, true);
      else this.metric(key, cx, y, width, scale, slot - 12 * scale);
      y += slot + gap;
    });
  }

  scores(w, h) {
    const gap = Math.min(20, w * .035);
    const wide = this.landscape && w > h * 1.22;
    const rail = wide ? Math.min(140, w * .27) : 0;
    const designHeight = wide ? 164 : 202;
    const cx = wide ? (w + rail) / 2 : w / 2;
    const k = Math.min(3.5, (w - 2 * gap - rail) / 144, (h - 2 * gap) / designHeight);
    const listW = 144 * k;
    const top = (h - designHeight * k) / 2;
    this.fit(this.labels.ranking, cx, top, k);
    if (wide) {
      const x = cx - listW / 2 - gap - rail;
      this.sideHUD(x, top, rail, 164 * k, ['score', 'lines', 'level']);
    } else {
      const slot = listW / 3;
      ['score', 'lines', 'level'].forEach((key, i) => {
        this.metric(key, cx + (i - 1) * slot, top + 18 * k, slot - 3, k * .78);
      });
    }
    const first = top + (wide ? 16 : 54) * k;
    for (let i = 0; i < 15; i++) this.fit([56, 96 + 8 * i, 144, 8], cx, first + 10 * i * k, k);
  }

  // Панели HUD как в самой игре: чёрная заливка и тонкие синие линии.
  hudPanel(x, y, w, h, border = 4) {
    x = round(x); y = round(y); w = round(w); h = round(h);
    if (w < 3 || h < 3) return;
    const ctx = this.ctx;
    ctx.fillStyle = '#000';
    ctx.fillRect(x, y, w, h);
    const outer = Math.max(2, Math.round(border * 0.55));
    const inner = Math.max(1, Math.round(border * 0.25));
    ctx.strokeStyle = '#3cabff';
    ctx.lineWidth = outer;
    ctx.strokeRect(x + outer / 2, y + outer / 2, w - outer, h - outer);
    if (w > outer * 2 + inner * 2 + 2 && h > outer * 2 + inner * 2 + 2) {
      ctx.strokeStyle = '#0000b4';
      ctx.lineWidth = inner;
      const inset = outer + inner / 2 + 1;
      ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
    }
  }

  portrait(w, h) {
    const pad = Math.max(4, Math.round(w * .012));
    // Инфо-колонка: на телефонах узкая, на планшетах шире, чтобы текст был
    // читаемым и не терялся на большом экране.
    let infoW = Math.round(Math.min(180, Math.max(88, w * .25)));
    let fieldW = w - infoW;
    // Свежие метрики: safe-area из зонда, резерв — по нижнему ряду.
    const gameRect = this.game.getBoundingClientRect();
    const probe = document.getElementById('safe-probe');
    const probeStyle = probe ? getComputedStyle(probe) : null;
    const rowRect = document.querySelector('.pad .moves')?.getBoundingClientRect();
    const safeTop = probeStyle ? Math.round(parseFloat(probeStyle.paddingTop) || 0) : (this.safeTop || 0);
    // На экране проигрыша/рекордов нижний ряд скрыт (высота 0) — нельзя
    // считать по нему резерв, иначе колодец уезжает и картинка «зумится».
    const rowVisible = rowRect && rowRect.height > 1;
    if (rowVisible) {
      this.controlsHeight = Math.max(40, Math.round(gameRect.bottom - rowRect.top + 4));
    }
    const controlsHeight = this.controlsHeight || 120;
    const fieldBottom = h - controlsHeight;
    // Верхняя линия: под кнопкой паузы. Колодец и информация начинаются
    // с одной линии, пауза — выше.
    // Нижняя граница кнопки паузы — это линия, с которой начинаются колодец
    // и информационная колонка (NEXT/линии/уровень).
    const pauseEl = document.getElementById('pause-key');
    const measured = pauseEl ? Math.round(pauseEl.getBoundingClientRect().height) : 0;
    const pauseReserve = measured > 0 ? measured : (this.pauseSize || 46);
    // Линия верха колодца; пауза стоит прямо над ней, инфо-блок — ниже неё.
    const contentTop = safeTop + pad + pauseReserve + Math.round(Math.max(8, w * .028));
    let wellGeom = null;
    if (this.shared) {
      // Общий колодец слева, NEXT/NEXT CPU/счёт/линии — правой колонкой,
      // начиная с линии верхней границы колодца (как в одиночной игре).
      const k = Math.min((fieldW - 2 * pad) / 112, (fieldBottom - contentTop - pad) / 192);
      const wellW = 112 * k;
      const wellX = (fieldW - wellW) / 2;
      this.sharedWell(wellX, contentTop, k);
      wellGeom = { left: wellX, top: contentTop, width: wellW };
      infoW = Math.max(60, w - (wellX + wellW + pad));
    } else if (!this.opponent) {
      const k = Math.min((fieldW - 2 * pad) / WELL_W, (fieldBottom - contentTop - pad) / WELL_H);
      const wellW = WELL_W * k;
      const wellX = (fieldW - wellW) / 2;
      this.well(wellX, contentTop, k);
      wellGeom = { left: wellX, top: contentTop, width: wellW };
    } else {
      const k = Math.min((fieldW - 2 * pad) / WELL_W, (fieldBottom - contentTop - pad) / WELL_H);
      const wellW = WELL_W * k;
      const wellX = (fieldW - wellW) / 2;
      this.well(wellX, contentTop, k);
      wellGeom = { left: wellX, top: contentTop, width: wellW };
    }

    const colX = w - infoW + pad;
    const colW = infoW - 2 * pad;
    const centerX = colX + colW / 2;
    const textCap = w >= 600 ? 2.2 : 1.45;
    const fitScale = (heightLeft) => Math.min(textCap, colW / 46, Math.max(.8, heightLeft / 120));
    let scale = fitScale(fieldBottom - (wellGeom?.top ?? contentTop) - 4 * (18 + 8));
    // Пауза — прямо над линией верха колодца; блок информации — ниже неё.
    const wellTopLine = wellGeom?.top ?? contentTop;
    const pauseTop = Math.max(safeTop + pad, wellTopLine - pauseReserve - 8);
    const infoTop = wellTopLine + 10;
    if (this.game) {
      this.game.style.setProperty('--pause-top', pauseTop + 'px');
      this.game.style.setProperty('--portrait-top-line', infoTop + 'px');
    }
    let y = infoTop;
    if (this.game && wellGeom) {
      this.game.style.setProperty('--well-left', wellGeom.left + 'px');
      this.game.style.setProperty('--well-width', wellGeom.width + 'px');
      this.game.style.setProperty('--high-left', wellGeom.left + 'px');
      this.game.style.setProperty('--high-width', wellGeom.width + 'px');
      this.game.style.setProperty('--high-top', Math.max(2, wellGeom.top - 32) + 'px');
      // Кнопка «вниз» — от правого края колодца до края экрана, с зазором 8 px
      // (в WITH общий колодец шире, поэтому ширина тоже динамическая).
      const gap = Math.max(64, w - (wellGeom.left + wellGeom.width));
      this.game.style.setProperty('--down-width', Math.max(56, Math.round(gap - 16)) + 'px');
      this.game.style.setProperty('--down-right', '8px');
    }

    // Колодец врага — в правом верхнем углу колонки, тонкая рамка.
    if (this.opponent) {
      const unit = (colW * 0.78) / WELL_W;
      const mh = WELL_H * unit;
      this.miniWell(colX + (colW - WELL_W * unit) / 2, y, unit, Math.max(3, Math.round(3 * unit)));
      y += mh + pad;
    }
    const gap = Math.max(6, Math.round(8 * scale));
    const next = () => {
      this.metric('next', centerX, y, colW, scale);
      y += 8 * scale + 24 * scale * 1.4 + gap;
    };
    const metric = (key) => {
      this.metric(key, centerX, y, colW, scale);
      y += (8 + 8 * 1.4) * scale + gap;
    };
    next();
    if (this.shared && this.preview2) {
      this.metric('next', centerX, y, colW, scale, 40, this.preview2, true);
      y += 8 * scale + 40 * scale * 1.4 + gap;
    }
    metric('score');
    metric('lines');
    if (!this.shared) metric('level');
    // Статистика выпавших фигур — под очками (в обычном режиме; для
    // мультирежимов пока не рисуем, чтобы не показывать чужие панели).
    let infoBottom = y;
    if (!this.opponent && !this.shared) {
      const statsTop = y + pad;
      const statsHeight = fieldBottom - statsTop - pad;
      // На коротких экранах не растягиваем график на всю высоту: иначе
      // он съедает место для кнопки «вниз».
      const chartHeight = Math.min(statsHeight, Math.max(40, Math.round(h * .2)));
      if (chartHeight > 50) {
        const statsHeight2 = chartHeight;
        const chartBottom = this.chart(centerX, statsTop, colW, statsHeight2, Math.min(scale * 1.1, colW / 56));
        infoBottom = Math.max(infoBottom, chartBottom ?? (statsTop + statsHeight2));
      }
    }
    this.infoBottom = infoBottom;
    if (this.game) {
      // «Вниз» не должна наезжать на информационную колонку: переменная для CSS.
      this.game.style.setProperty('--down-avoid-top', Math.round(infoBottom + 8) + 'px');
    }
  }

  landscapeGame(w, h) {
    const pad = Math.min(9, Math.max(3, h * .012));
    // Резерв под кнопку «вниз» справа: панели не должны под неё заезжать.
    const keyH = Math.min(72, Math.max(44, h * .13));
    const downH = Math.min(96, Math.max(56, h * .20));
    const downTop = h - keyH - 22 - downH;
    const panelBottomLimit = downTop - 12;
    // Полоса под HIGH SCORE слева (safe-area + зазор).
    const highGutter = Math.min(92, Math.max(60, Math.round(w * .07)));
    if (this.shared) {
      const soloK = Math.min((h - 2 * pad) / WELL_H, (w - 2 * (58 + pad)) / WELL_W);
      const k = Math.min(soloK, (w - 2 * (58 + pad)) / 112);
      const fieldW = 112 * k, left = (w - fieldW) / 2;
      this.sharedWell(left, pad + Math.max(0, (h - 2 * pad - 192 * k) / 2), k);
      const gap = Math.min(38, Math.max(10, left * .09));
      const sideMax = Math.min(260, Math.max(180, w * .17));
      const side = Math.max(20, Math.min(sideMax, left - gap - pad - highGutter));
      const top = Math.min(38, Math.max(9, h * .05));
      const bottom = Math.min(h - 96, h * .72);
      const leftW = Math.max(20, Math.min(side, left - gap - pad - highGutter));
      this.sideHUD(left - gap - leftW, top, leftW, Math.max(48, bottom - top), ['score', 'lines'], true);
      const rightX = left + fieldW + gap;
      const rightW = Math.max(20, Math.min(side, w - PAUSE_CORNER - rightX));
      const rightBottom = Math.min(bottom, panelBottomLimit);
      this.sideHUD(rightX, top, rightW, Math.max(48, rightBottom - top), ['next', 'next2'], true);
      if (this.game) {
        // Левая полоса: отступ от края = safe-area + зазор.
        const edge = pad + 8;
        const panelX = left - gap - leftW;
        const highWidth = Math.max(40, panelX - edge - 6);
        this.game.style.setProperty('--high-left', `calc(var(--device-safe-left, 0px) + ${edge}px)`);
        this.game.style.setProperty('--high-width', `max(30px, calc(${highWidth}px - var(--device-safe-left, 0px)))`);
        this.game.style.setProperty('--high-top', `calc(var(--ui-safe-top, 0px) + ${top}px)`);
      }
      return;
    }
    const k = Math.min((h - 2 * pad) / WELL_H, (w - 2 * (58 + pad)) / WELL_W);
    const fieldW = WELL_W * k, left = (w - fieldW) / 2;
    this.well(left, (h - WELL_H * k) / 2, k);

    const gap = Math.min(38, Math.max(10, left * .09));
    const sideMax = Math.min(260, Math.max(180, w * .17));
    const side = Math.max(20, Math.min(sideMax, left - gap - pad - highGutter));
    const rightX = left + fieldW + gap;
    const clearRight = w - (this.scene === 'dance' ? pad : PAUSE_CORNER) - rightX;
    const safeRightEdge = w - (this.safeRight || 0) - pad;
    const rightW = clearRight >= 66 ? Math.min(side, clearRight, safeRightEdge - rightX) : side;
    const y = Math.min(38, Math.max(9, h * .05));
    const rightY = clearRight < 66 ? Math.max(PAUSE_CORNER + 2, y) : y;
    const bottom = Math.min(h - 96, h * .72);
    const nearDrop = rightX + rightW > w * .87 - 18;
    const rightBottomBase = nearDrop && this.scene !== 'dance' ? Math.min(bottom, h * .60 - 18) : bottom;
    const rightBottom = Math.min(rightBottomBase, panelBottomLimit);
    const leftX = Math.max(left - gap - side, (this.safeLeft || 0) + pad);
    if (this.game) {
      // Левая полоса: отступ от края = safe-area + зазор.
      const edge = pad + 8;
      const highWidth = Math.max(40, leftX - edge - 6);
      this.game.style.setProperty('--high-left', `calc(var(--device-safe-left, 0px) + ${edge}px)`);
      this.game.style.setProperty('--high-width', `max(30px, calc(${highWidth}px - var(--device-safe-left, 0px)))`);
      this.game.style.setProperty('--high-top', `calc(var(--ui-safe-top, 0px) + ${y}px)`);
    }
    const leftHeight = Math.max(48, bottom - y);
    const rightHeight = Math.max(48, rightBottom - rightY);
    if (this.opponent) {
      // Слева — информация, справа — колодец компьютера (по возможности крупный).
      this.sideHUD(leftX, y, side, leftHeight, ['next', 'score', 'lines', 'level'], true);
      // Колодец врага — сразу справа от колодца игрока, по размеру как
      // левая информационная панель (а не у края экрана).
      const enemyAreaX = rightX;
      const enemyAreaW = Math.max(60, Math.min(side * 1.12, w - rightX - PAUSE_CORNER - 6));
      const enemyAreaH = Math.max(80, Math.min(leftHeight, panelBottomLimit - y));
      const unit = Math.min(enemyAreaW / WELL_W, enemyAreaH / WELL_H);
      const mw = WELL_W * unit, mh = WELL_H * unit;
      if (mw > 24 && mh > 48) {
        this.miniWell(enemyAreaX + (enemyAreaW - mw) / 2, y + (enemyAreaH - mh) / 2, unit, Math.max(4, round(3 * pad)));
      }
    } else {
      this.sideHUD(leftX, y, side, leftHeight, ['score', 'lines', 'level'], true);
      this.sideHUD(rightX, rightY, rightW, rightHeight, ['next', 'high', 'stats'], true);
    }
  }

  paint() {
    if (!this.nes) return;
    const w = this.canvas.width, h = this.canvas.height;
    if (w < 2 || h < 2) return;
    this.ctx.clearRect(0, 0, w, h);
    if (this.scene === 'scores') {
      if (!this.resultBar.hidden) {
        const available = this.resultBar.offsetTop - 14;
        this.hudPanel(3, 3, w - 6, available);
        this.scores(w, available);
      }
      return;
    }
    if (!GAME.has(this.scene)) {
      // Совместимый режим: показываем оригинальный кадр как есть.
      const k = Math.min(w / 256, h / 240);
      this.ctx.fillStyle = '#000';
      this.ctx.fillRect(0, 0, w, h);
      this.blit([0, 0, 256, 240], (w - 256 * k) / 2, (h - 240 * k) / 2, 256 * k, 240 * k);
      return;
    }

    if (this.landscape) this.landscapeGame(w, h);
    else this.portrait(w, h);
  }
}
