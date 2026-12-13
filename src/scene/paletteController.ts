// Текущие цвета сцены: один набор Color, на который ссылаются uniforms всех материалов и фон.
// Смена палитры меняет эти объекты на месте, поэтому материалы не пересоздаются.
import { Color, MathUtils } from 'three';
import { PALETTE_TRANSITION_TIME } from '../game/constants';
import { PALETTE_KEYS, PALETTES, type PaletteKey } from './palettes';

export type PaletteColors = Record<PaletteKey, Color>;

function toColors(p: (typeof PALETTES)[number]): PaletteColors {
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
  /** Переход к палитре index (за PALETTE_TRANSITION_TIME, smoothstep) и шаг по времени */
  update(index: number, dt: number): void;
}

export function createPaletteController(): PaletteController {
  // все Color создаются здесь один раз
  const targets = PALETTES.map(toColors);
  const colors = toColors(PALETTES[0]!);
  const from = toColors(PALETTES[0]!);
  let target = 0;
  let t = 1;

  return {
    colors,
    update(index, dt) {
      if (index !== target) {
        // переход начинается с текущего цвета, даже если прошлый не закончился
        for (const k of PALETTE_KEYS) from[k].copy(colors[k]);
        target = index;
        t = 0;
      }
      if (t >= 1) return;
      t = Math.min(1, t + dt / PALETTE_TRANSITION_TIME);
      const s = MathUtils.smoothstep(t, 0, 1);
      const to = targets[target]!;
      for (const k of PALETTE_KEYS) colors[k].lerpColors(from[k], to[k], s);
    },
  };
}
