// Поведение модального окна: фокус заходит внутрь, Tab не выходит за его пределы,
// Esc вызывает onEscape, после закрытия фокус возвращается на открывший элемент.
import { useEffect, type RefObject } from 'react';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea, [tabindex]:not([tabindex="-1"])';

/** Начальный фокус — элемент с data-autofocus, иначе первый фокусируемый */
export function useDialog(ref: RefObject<HTMLElement>, onEscape?: () => void): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // окно открывается по клику или клавише, фокус в этот момент ещё на открывшем элементе
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const items = () => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)];
    (el.querySelector<HTMLElement>('[data-autofocus]') ?? items()[0] ?? el).focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const list = items();
      const first = list[0];
      const last = list[list.length - 1];
      if (!first || !last) return e.preventDefault();
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !el.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !el.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onEscape?.();
    };
    el.addEventListener('keydown', onKeyDown);
    window.addEventListener('keydown', onEsc);
    return () => {
      el.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keydown', onEsc);
      if (opener?.isConnected) opener.focus();
    };
    // окно настраивается один раз при открытии; onEscape берётся из первого рендера
  }, [ref]);
}
