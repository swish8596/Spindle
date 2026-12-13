import { describe, expect, it } from 'vitest';
import { createBus } from '../src/platform/bus';

describe('createBus', () => {
  it('доставляет события подписчикам и перестаёт после off', () => {
    const bus = createBus<string>();
    const got: string[] = [];
    const fn = (e: string) => got.push(e);
    bus.on(fn);
    bus.emit('a');
    bus.off(fn);
    bus.emit('b');
    expect(got).toEqual(['a']);
  });

  it('on возвращает отписку', () => {
    const bus = createBus<number>();
    let n = 0;
    const off = bus.on(() => n++);
    bus.emit(1);
    off();
    bus.emit(2);
    expect(n).toBe(1);
  });
});
