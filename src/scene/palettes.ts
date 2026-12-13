// Цветовые палитры зон, вся графика без внешних текстур.

export interface Palette {
  /** Фон и цвет тумана */
  bg: string;
  /** Стена трубы */
  wall: string;
  /** Линии и акценты */
  accent: string;
  /** Опасность */
  danger: string;
  /** Светлый контур игрока */
  light: string;
  /** Вращающиеся врата */
  gate: string;
}

export const ICE: Palette = {
  bg: '#05070d',
  wall: '#1b2a41',
  accent: '#7fd1ff',
  danger: '#ff4d6d',
  light: '#eaf8ff',
  gate: '#ffd166',
};
