// Текущие цвета сцены: один набор Color, на который ссылаются uniforms всех материалов и фон.
// Смена палитры меняет эти объекты на месте, поэтому материалы не пересоздаются.
import { Color, MathUtils } from 'three';
import { PALETTE_TRANSITION_TIME } from '../game/constants';
import { DEFAULT_THEME, PALETTE_KEYS, THEMES, type Palette, type PaletteKey } from './palettes';

export type PaletteColors = Record<PaletteKey, Color>;

function toColors(p: Palette): PaletteColors {
  return {
    bg: new Color(p.bg),
    wall: new Color(p.wall),
    accent: new Color(p.accent),
    danger: new Color(p.danger),
    gate: new Color(p.gate),
  };
}

export interface PaletteController {
  /** Текущие цвета; объекты постоянны, меняются только их значения */
  readonly colors: PaletteColors;
  /** Доля зимнего декора 0..1, плавно меняется вместе с цветами; объект — общий uniform шейдеров */
  readonly winter: { value: number };
  /** Переход к палитре зоны zone в теме theme (за PALETTE_TRANSITION_TIME, smoothstep) и шаг по времени */
  update(theme: number, zone: number, dt: number): void;
}

/**
 * theme — стартовая тема: её первая зона ставится сразу, без перехода.
 * onChange вызывается при создании и в каждом кадре перехода, но не в покое (CSS-переменные интерфейса).
 */
export function createPaletteController(
  theme = DEFAULT_THEME,
  onChange?: (colors: PaletteColors) => void,
): PaletteController {
  // все Color создаются здесь один раз
  const targets = THEMES.map((th) => th.zones.map(toColors));
  const first = THEMES[theme]!.zones[0]!;
  const colors = toColors(first);
  const from = toColors(first);
  const winterOf = (th: number) => (THEMES[th]!.winter ? 1 : 0);
  const winter = { value: winterOf(theme) };
  let fromWinter = winter.value;
  let targetTheme = theme;
  let targetZone = 0;
  let t = 1;
  onChange?.(colors);

  return {
    colors,
    winter,
    update(theme, zone, dt) {
      if (theme !== targetTheme || zone !== targetZone) {
        // переход начинается с текущего цвета, даже если прошлый не закончился
        for (const k of PALETTE_KEYS) from[k].copy(colors[k]);
        fromWinter = winter.value;
        targetTheme = theme;
        targetZone = zone;
        t = 0;
      }
      if (t >= 1) return;
      t = Math.min(1, t + dt / PALETTE_TRANSITION_TIME);
      const s = MathUtils.smoothstep(t, 0, 1);
      const to = targets[targetTheme]![targetZone]!;
      for (const k of PALETTE_KEYS) colors[k].lerpColors(from[k], to[k], s);
      winter.value = fromWinter + (winterOf(targetTheme) - fromWinter) * s;
      onChange?.(colors);
    },
  };
}
