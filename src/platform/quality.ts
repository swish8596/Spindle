// Уровни качества графики: из ?quality=low|medium|high или из настроек игрока.
import type { QualitySetting } from './settings';

export type QualityLevel = 'high' | 'medium' | 'low';

export interface QualitySettings {
  /** Верхняя граница devicePixelRatio */
  dprMax: number;
  bloom: boolean;
  vignette: boolean;
  /** Хроматическая аберрация */
  chroma: boolean;
  /** Размер пула частиц */
  particles: number;
  /** Число скоростных линий */
  speedLines: number;
  /** Число снежинок в зимней теме */
  snow: number;
}

const SETTINGS: Record<QualityLevel, QualitySettings> = {
  high: {
    dprMax: 2,
    bloom: true,
    vignette: true,
    chroma: true,
    particles: 200,
    speedLines: 80,
    snow: 400,
  },
  medium: {
    dprMax: 1.5,
    bloom: true,
    vignette: true,
    chroma: false,
    particles: 100,
    speedLines: 50,
    snow: 250,
  },
  low: {
    dprMax: 1,
    bloom: false,
    vignette: false,
    chroma: false,
    particles: 40,
    speedLines: 24,
    snow: 120,
  },
};

export function settingsFor(level: QualityLevel): QualitySettings {
  return SETTINGS[level];
}

/** Явно выбранный уровень: ?quality=low|medium|high в адресе важнее настройки; null — авто */
export function explicitQuality(search: string, setting: QualitySetting): QualityLevel | null {
  const q = new URLSearchParams(search).get('quality');
  if (q === 'low' || q === 'medium' || q === 'high') return q;
  return setting === 'auto' ? null : setting;
}

/** Окно оценки автокачества (с) */
export const AUTO_QUALITY_WINDOW = 3;
/** Пропуск после старта забега и после паузы (с) */
export const AUTO_QUALITY_GRACE = 2;
/** Минимальный промежуток между понижениями (с) */
export const AUTO_QUALITY_COOLDOWN = 4;
/** Понижать, если p5 FPS за окно ниже */
export const AUTO_QUALITY_MIN_P5_FPS = 40;
/** Понижать, если доля просевших кадров за окно выше */
export const AUTO_QUALITY_MAX_DROPPED = 0.15;
/** Ширина экрана, ниже которой тач-устройство считается телефоном (px) */
const PHONE_WIDTH = 480;
/** Ядер и гигабайт памяти у слабого устройства — не больше */
const WEAK_CORES = 4;
const WEAK_MEMORY_GB = 4;

export interface FrameSample {
  p5Fps: number;
  droppedRatio: number;
  /** Сколько идёт забег без паузы (с) */
  sinceActive: number;
  /** Сколько прошло с прошлого понижения (с) */
  sinceDrop: number;
}

/** Следующий уровень автокачества: только вниз и не чаще AUTO_QUALITY_COOLDOWN */
export function nextQuality(current: QualityLevel, s: FrameSample): QualityLevel {
  if (s.sinceActive < AUTO_QUALITY_GRACE || s.sinceDrop < AUTO_QUALITY_COOLDOWN) return current;
  if (s.p5Fps >= AUTO_QUALITY_MIN_P5_FPS && s.droppedRatio <= AUTO_QUALITY_MAX_DROPPED)
    return current;
  return current === 'high' ? 'medium' : 'low';
}

export interface DeviceInfo {
  /** navigator.hardwareConcurrency; undefined — браузер не сообщает */
  cores?: number;
  /** navigator.deviceMemory (ГБ) */
  memoryGb?: number;
  touch: boolean;
  screenWidth: number;
}

/** Начальный уровень автокачества по устройству */
export function initialQuality(d: DeviceInfo): QualityLevel {
  const weak =
    (d.cores !== undefined && d.cores <= WEAK_CORES) ||
    (d.memoryGb !== undefined && d.memoryGb <= WEAK_MEMORY_GB) ||
    (d.touch && d.screenWidth < PHONE_WIDTH);
  return weak ? 'low' : 'high';
}
