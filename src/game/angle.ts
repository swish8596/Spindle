// Работа с углом на окружности трубы.

const TAU = 2 * Math.PI;

/** Приводит угол к диапазону [-π, π) */
export function normalizeAngle(a: number): number {
  const r = a - TAU * Math.floor((a + Math.PI) / TAU);
  // из-за погрешности округления результат может оказаться ровно π
  return r >= Math.PI ? r - TAU : r;
}

/** Кратчайшая знаковая разница to - from, в [-π, π) */
export function angleDiff(from: number, to: number): number {
  return normalizeAngle(to - from);
}

/** Кратчайшее расстояние между углами, [0, π] */
export function angularDistance(a: number, b: number): number {
  return Math.abs(angleDiff(a, b));
}

/** Запас игрока внутри проёма: > 0 — внутри с запасом, < 0 — касается стены */
export function gapMargin(
  playerAngle: number,
  halfWidth: number,
  gapCenter: number,
  gapWidth: number,
): number {
  return gapWidth / 2 - (angularDistance(gapCenter, playerAngle) + halfWidth);
}

/** Точка на стенке трубы: угол 0 — дно (0, -R), положительный угол — вправо по взгляду камеры */
export function wallPosition(angle: number, radius: number): { x: number; y: number } {
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) };
}
