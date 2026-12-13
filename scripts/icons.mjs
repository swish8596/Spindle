// Иконки без зависимостей: кольцо с проёмом внизу (знак Spindle) в SVG и PNG 192 и 512.
// Одна геометрия для обоих форматов; PNG кодируется вручную через node:zlib.
// Запуск: node scripts/icons.mjs — пишет public/favicon.svg, public/icon-192.png, public/icon-512.png.
import { strict as assert } from 'node:assert';
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { deflateSync } from 'node:zlib';

// цвета палитры Ice: фон bg и акцент accent (src/scene/palettes.ts)
const BG = '#05070d';
const ACCENT = '#7fd1ff';
// в долях стороны: радиус средней линии кольца, толщина, полуширина проёма внизу (рад), скругление фона
const RING_R = 0.3;
const RING_W = 0.11;
const GAP_HALF = 0.55;
const CORNER = 0.22;
const SUPERSAMPLE = 4;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Покрыт ли кольцом пиксель (x, y) в долях стороны; угол отсчитывается от низа, как в игре */
function onRing(x, y) {
  const dx = x - 0.5;
  const dy = y - 0.5;
  const d = Math.hypot(dx, dy);
  const a = Math.atan2(dx, dy);
  return Math.abs(d - RING_R) <= RING_W / 2 && Math.abs(a) >= GAP_HALF;
}

function svg() {
  const p = (a) =>
    [0.5 + RING_R * Math.sin(a), 0.5 + RING_R * Math.cos(a)].map((v) => +(v * 100).toFixed(3));
  const [x1, y1] = p(GAP_HALF);
  const [x2, y2] = p(-GAP_HALF);
  const r = RING_R * 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="${CORNER * 100}" fill="${BG}"/>
  <path d="M ${x1} ${y1} A ${r} ${r} 0 1 0 ${x2} ${y2}" fill="none" stroke="${ACCENT}" stroke-width="${RING_W * 100}"/>
</svg>
`;
}

/** RGBA-пиксели квадратной иконки size × size: фон на весь квадрат, ОС сама скругляет маской */
function render(size) {
  const bg = rgb(BG);
  const fg = rgb(ACCENT);
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hits = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++)
        for (let sx = 0; sx < SUPERSAMPLE; sx++)
          if (onRing((x + (sx + 0.5) / SUPERSAMPLE) / size, (y + (sy + 0.5) / SUPERSAMPLE) / size))
            hits++;
      const k = hits / SUPERSAMPLE ** 2;
      const i = (y * size + x) * 4;
      for (let c = 0; c < 3; c++) px[i + c] = Math.round(bg[c] + (fg[c] - bg[c]) * k);
      px[i + 3] = 255;
    }
  }
  return px;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function png(size, px) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // 8 бит на канал
  header[9] = 6; // RGBA
  // строки с фильтром 0 (без предсказания)
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++)
    px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// самопроверка: CRC известной строки, кольцо сверху закрашено, проём внизу и центр — фон
assert.equal(crc32(Buffer.from('IEND', 'ascii')), 0xae426082);
const at = (px, size, x, y) => [...px.subarray((y * size + x) * 4, (y * size + x) * 4 + 3)];
for (const size of [192, 512]) {
  const px = render(size);
  const c = Math.floor(size / 2);
  assert.deepEqual(at(px, size, c, Math.round(size * (0.5 - RING_R))), rgb(ACCENT), 'верх кольца');
  assert.deepEqual(at(px, size, c, Math.round(size * (0.5 + RING_R))), rgb(BG), 'проём внизу');
  assert.deepEqual(at(px, size, c, c), rgb(BG), 'центр');
  const file = png(size, px);
  assert.equal(file.readUInt32BE(16), size);
  writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), file);
}
writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg());
