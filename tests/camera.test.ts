import { describe, expect, it } from 'vitest';
import { fovForAspect } from '../src/game/camera';
import { CAMERA_FOV, CAMERA_PORTRAIT_FOV_MAX } from '../src/game/constants';

describe('fovForAspect', () => {
  it('альбомная и квадратная ориентация — базовый угол', () => {
    expect(fovForAspect(16 / 9)).toBe(CAMERA_FOV);
    expect(fovForAspect(1)).toBe(CAMERA_FOV);
  });

  it('в портрете шире, горизонтальный обзор как на квадрате', () => {
    const aspect = 0.8;
    const fov = fovForAspect(aspect);
    expect(fov).toBeGreaterThan(CAMERA_FOV);
    const horizontal = (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * aspect);
    expect(horizontal).toBeCloseTo(CAMERA_FOV, 6);
  });

  it('узкий телефон упирается в предел, угол растёт монотонно', () => {
    expect(fovForAspect(390 / 844)).toBe(CAMERA_PORTRAIT_FOV_MAX);
    expect(fovForAspect(0.9)).toBeLessThan(fovForAspect(0.8));
  });

  it('вырожденный размер не ломает камеру', () => {
    expect(fovForAspect(0)).toBe(CAMERA_FOV);
    expect(fovForAspect(NaN)).toBe(CAMERA_FOV);
  });
});
