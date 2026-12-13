// Контраст текста интерфейса к фону панелей во всех палитрах всех тем, по значениям из ui.css.
import { describe, expect, it } from 'vitest';
import { THEMES, contrastRatio, hexToRgb } from '../src/scene/palettes';
import css from '../src/ui/ui.css?raw';

const match = (re: RegExp) => {
  const m = css.match(re);
  if (!m?.[1]) throw new Error(`нет ${re} в ui.css`);
  return m[1];
};
const TEXT = match(/--text:\s*(#[0-9a-f]{6})/i);
const PANEL_OPACITY = Number(match(/--panel:\s*color-mix\(in srgb, var\(--bg\) (\d+)%/)) / 100;
const MUTED = Number(match(/--muted:\s*([\d.]+)/));
const WHITE = '#ffffff';

/** a поверх b с непрозрачностью k */
const over = (a: string, b: string, k: number) => {
  const p = hexToRgb(a);
  const q = hexToRgb(b);
  return (
    '#' +
    p
      .map((v, i) => Math.round(v * k + q[i]! * (1 - k)))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
};

const MIN = 4.5;

describe('контраст интерфейса', () => {
  for (const theme of THEMES)
    theme.zones.forEach((zone, i) => {
      // худший случай: за полупрозрачной панелью белая вспышка сцены
      const panel = over(zone.bg, WHITE, PANEL_OPACITY);
      it(`${theme.id} зона ${i}: текст, подписи, акцент и опасность на панели ≥ ${MIN}`, () => {
        expect(contrastRatio(TEXT, panel)).toBeGreaterThanOrEqual(MIN);
        expect(contrastRatio(over(TEXT, panel, MUTED), panel)).toBeGreaterThanOrEqual(MIN);
        expect(contrastRatio(zone.accent, panel)).toBeGreaterThanOrEqual(MIN);
        expect(contrastRatio(zone.danger, panel)).toBeGreaterThanOrEqual(MIN);
      });
    });
});
