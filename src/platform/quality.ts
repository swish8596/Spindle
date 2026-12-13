// Уровни качества графики. Уровень берётся из ?quality=low|medium|high, по умолчанию high.
// shortcut: без автоопределения по устройству, оно появится в этапе 10.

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

/** Уровень из строки запроса вида '?quality=low'; неизвестное значение — high */
export function qualityFromSearch(search: string): QualityLevel {
  const q = new URLSearchParams(search).get('quality');
  return q === 'low' || q === 'medium' ? q : 'high';
}
