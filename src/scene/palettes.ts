// Цветовые палитры зон и чистые функции над цветами, без three: их можно тестировать.

export interface Palette {
  /** Фон и цвет тумана */
  bg: string;
  /** Стена трубы */
  wall: string;
  /** Линии, игрок, след и края проёмов */
  accent: string;
  /** Опасность: кольца и мины */
  danger: string;
  /** Вращающиеся врата */
  gate: string;
}

export type PaletteKey = keyof Palette;
export const PALETTE_KEYS: readonly PaletteKey[] = ['bg', 'wall', 'accent', 'danger', 'gate'];

export const ICE: Palette = {
  bg: '#05070d',
  wall: '#1b2a41',
  accent: '#7fd1ff',
  danger: '#ff5170',
  gate: '#ffd166',
};

export const EMBER: Palette = {
  bg: '#0d0605',
  wall: '#3a1d12',
  accent: '#ffb347',
  danger: '#ff3d81',
  gate: '#7df9ff',
};

export const MOSS: Palette = {
  bg: '#040a07',
  wall: '#123524',
  accent: '#9bf6a0',
  danger: '#ff5d8f',
  gate: '#ffd166',
};

export const VOID: Palette = {
  bg: '#07040d',
  wall: '#261447',
  accent: '#d0a2ff',
  danger: '#ff6b6b',
  gate: '#7fd1ff',
};

/** Тема оформления: по палитре на каждую зону, порядок совпадает с ZONE_NAMES */
export interface Theme {
  /** Ключ для хранилища */
  id: string;
  /** Название для игрока */
  name: string;
  zones: readonly Palette[];
  /** Зимний декор: гирлянды, кольца-леденцы, мины-шары, снегопад, конфетти */
  winter?: boolean;
}

export const THEMES: readonly Theme[] = [
  { id: 'classic', name: 'Классика', zones: [ICE, EMBER, MOSS, VOID] },
  {
    id: 'new-year',
    name: 'Новый год',
    winter: true,
    zones: [
      // снежная ночь
      { bg: '#060b18', wall: '#1d3357', accent: '#bcd9ff', danger: '#ff6a79', gate: '#ffd34d' },
      // ёлка с золотой гирляндой
      { bg: '#03110a', wall: '#0e3320', accent: '#ffd34d', danger: '#ff5871', gate: '#9ff3ff' },
      // тёплые огни в сумерках
      { bg: '#0b0614', wall: '#2c1a46', accent: '#ffe8a3', danger: '#ff3d6e', gate: '#7cffb2' },
      // северное сияние
      { bg: '#02090d', wall: '#0c3a44', accent: '#7dffcf', danger: '#ff6d83', gate: '#d3b5ff' },
    ],
  },
  {
    id: 'synthwave',
    name: 'Синтвейв',
    zones: [
      { bg: '#0d0221', wall: '#261447', accent: '#2de2e6', danger: '#ff3864', gate: '#f9c80e' },
      { bg: '#140318', wall: '#42104f', accent: '#f9c80e', danger: '#ff448e', gate: '#2de2e6' },
      { bg: '#03061a', wall: '#13236b', accent: '#ff6ad5', danger: '#ff5858', gate: '#f9c80e' },
      { bg: '#0b0012', wall: '#33094a', accent: '#9d7bff', danger: '#ff3864', gate: '#2de2e6' },
    ],
  },
];

/** Тема по умолчанию — первая */
export const DEFAULT_THEME = 0;

/** Индекс темы по id; неизвестный id (старое или испорченное хранилище) — тема по умолчанию */
export function themeIndexById(id: string | null): number {
  const i = THEMES.findIndex((t) => t.id === id);
  return i < 0 ? DEFAULT_THEME : i;
}

/** '#rrggbb' → [r, g, b] в 0..255 */
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Покомпонентное смешивание палитр в sRGB: t = 0 — a, t = 1 — b */
export function mixPalette(a: Palette, b: Palette, t: number): Palette {
  const mix = (x: string, y: string) => {
    const p = hexToRgb(x);
    const q = hexToRgb(y);
    const c = (i: number) => Math.round(p[i]! + (q[i]! - p[i]!) * t);
    return '#' + ((1 << 24) | (c(0) << 16) | (c(1) << 8) | c(2)).toString(16).slice(1);
  };
  return {
    bg: mix(a.bg, b.bg),
    wall: mix(a.wall, b.wall),
    accent: mix(a.accent, b.accent),
    danger: mix(a.danger, b.danger),
    gate: mix(a.gate, b.gate),
  };
}

/** Относительная яркость по WCAG 2 */
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Контраст двух цветов по WCAG 2: от 1 до 21, порядок аргументов не важен */
export function contrastRatio(hexA: string, hexB: string): number {
  const la = luminance(hexA);
  const lb = luminance(hexB);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
