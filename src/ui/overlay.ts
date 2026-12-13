// Общий стиль временных экранов: поверх Canvas и прозрачен для касаний игры.
// TODO(этап 9): заменить вместе с временным интерфейсом.
import type { CSSProperties } from 'react';
import { ICE } from '../scene/palettes';

export const overlay: CSSProperties = {
  position: 'fixed',
  inset: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 12,
  pointerEvents: 'none',
  // светлый текст прежнего ICE.light; палитры этот цвет больше не хранят
  color: '#eaf8ff',
  font: '16px system-ui, sans-serif',
  textAlign: 'center',
  textShadow: `0 0 8px ${ICE.bg}`,
};
