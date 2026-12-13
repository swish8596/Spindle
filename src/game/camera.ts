// Камера без three: базовый угол обзора под соотношение сторон экрана.
import { CAMERA_FOV, CAMERA_PORTRAIT_FOV_MAX } from './constants';

/**
 * Вертикальный угол обзора (градусы) для aspect = ширина / высота. В альбомной и квадратной — CAMERA_FOV;
 * в портрете шире, чтобы обзор по горизонтали не сужался относительно квадратного экрана,
 * но не больше CAMERA_PORTRAIT_FOV_MAX.
 */
export function fovForAspect(aspect: number): number {
  if (!(aspect > 0) || aspect >= 1) return CAMERA_FOV;
  const half = (CAMERA_FOV * Math.PI) / 360;
  const fov = (360 / Math.PI) * Math.atan(Math.tan(half) / aspect);
  return Math.min(fov, CAMERA_PORTRAIT_FOV_MAX);
}
