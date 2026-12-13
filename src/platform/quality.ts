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

/**
 * Уровень качества: ?quality=low|medium|high в адресе важнее настройки игрока.
 * shortcut: 'auto' пока означает high, автоопределение по устройству появится в этапе 10.
 */
export function qualityFromSearch(search: string, setting: QualitySetting = 'auto'): QualityLevel {
  const q = new URLSearchParams(search).get('quality');
  if (q === 'low' || q === 'medium' || q === 'high') return q;
  return setting === 'auto' ? 'high' : setting;
}
