import { describe, expect, it } from 'vitest';
import { stepFlipBuffer } from '../src/game/inputBuffer';
import { canFlip, createPlayer, stepPlayer } from '../src/game/player';

const dt = 1 / 60;

// Нажатие в первом кадре при оставшейся перезарядке cooldown; считает начатые прыжки за 0.6 с
function flipsAfterEarlyPress(cooldown: number, presses = [0]): number {
  let player = { ...createPlayer(), flipCooldown: cooldown };
  let buffer = 0;
  let flips = 0;
  for (let i = 0; i < 36; i++) {
    const r = stepFlipBuffer(buffer, presses.includes(i), canFlip(player), dt);
    buffer = r.buffer;
    const wasFlipping = player.flip !== null;
    player = stepPlayer(player, { axis: 0, flip: r.flip }, dt);
    if (!wasFlipping && player.flip) flips++;
  }
  return flips;
}

describe('stepFlipBuffer', () => {
  it('нажатие за 0.1 с до конца перезарядки срабатывает', () => {
    expect(flipsAfterEarlyPress(0.1)).toBe(1);
  });

  it('нажатие за 0.2 с до конца перезарядки пропадает', () => {
    expect(flipsAfterEarlyPress(0.2)).toBe(0);
  });

  it('одно нажатие даёт ровно один прыжок', () => {
    let buffer = 0;
    let flips = 0;
    for (let i = 0; i < 30; i++) {
      const r = stepFlipBuffer(buffer, i === 0, true, dt);
      buffer = r.buffer;
      if (r.flip) flips++;
    }
    expect(flips).toBe(1);
    expect(buffer).toBe(0);
  });

  it('без нажатия прыжка нет', () => {
    expect(stepFlipBuffer(0, false, true, dt)).toEqual({ buffer: 0, flip: false });
  });
});
