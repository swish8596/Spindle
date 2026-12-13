// Сводный ввод: клавиатура и тач.
import type { PlayerInput } from '../game/types';
import { bindKeyboard, keyboard } from './keyboard';
import { bindTouch, touch } from './touch';

// один объект на всю игру, чтобы не создавать его каждый кадр
const input: PlayerInput = { axis: 0, flip: false };

/** Подключает клавиатуру к окну и тач к элементу игры; возвращает отписку */
export function bindInput(el: HTMLElement): () => void {
  const unbindKeyboard = bindKeyboard();
  const unbindTouch = bindTouch(el);
  return () => {
    unbindKeyboard();
    unbindTouch();
  };
}

/** Было ли с прошлого вызова любое нажатие клавиши, касание или клик; сбрасывает его */
export function readPress(): boolean {
  const press = keyboard.press || touch.press;
  keyboard.press = false;
  touch.press = false;
  return press;
}

/** Ввод за кадр: побеждает больший по модулю axis, flip — из любого источника; сбрасывает нажатия */
export function readInput(): PlayerInput {
  input.axis = Math.abs(keyboard.axis) >= Math.abs(touch.axis) ? keyboard.axis : touch.axis;
  input.flip = keyboard.flip || touch.flip;
  keyboard.flip = false;
  touch.flip = false;
  return input;
}
