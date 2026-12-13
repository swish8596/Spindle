// Режим ?debug: FPS, draw calls, скорость, сложность, статус и счёт забега, включение бота.
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, type MutableRefObject } from 'react';
import { createBot } from '../game/bot';
import { difficultyAt } from '../game/difficulty';
import { runScore } from '../game/run';
import type { RunRef, SimRef } from './GameCanvas';

/** Как часто обновлять текст панели (с) */
const REFRESH_INTERVAL = 0.25;

/** DOM-элементы панели: панель живёт вне Canvas, зонд внутри пишет в них напрямую */
export interface DebugEls {
  text: HTMLPreElement | null;
  bot: HTMLButtonElement | null;
}

export function DebugPanel({ els }: { els: MutableRefObject<DebugEls> }) {
  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        left: 8,
        padding: 8,
        background: 'rgba(0, 0, 0, 0.6)',
        color: '#fff',
        font: '12px monospace',
      }}
    >
      <pre ref={(el) => void (els.current.text = el)} style={{ margin: 0 }} />
      {/* tabIndex -1: пробел остаётся прыжком и не жмёт кнопку */}
      <button ref={(el) => void (els.current.bot = el)} type="button" tabIndex={-1}>
        bot: выкл
      </button>
    </div>
  );
}

export function DebugProbe({
  run,
  sim,
  els,
}: {
  run: RunRef;
  sim: SimRef;
  els: MutableRefObject<DebugEls>;
}) {
  const acc = useRef({ frames: 0, time: 0 });

  useEffect(() => {
    const button = els.current.bot;
    if (!button) return;
    const onClick = () => {
      sim.current.bot = sim.current.bot ? null : createBot();
      button.textContent = sim.current.bot ? 'bot: вкл' : 'bot: выкл';
    };
    // нажатие на кнопку не должно доходить до тач-управления на контейнере
    const stop = (e: Event) => e.stopPropagation();
    button.addEventListener('click', onClick);
    button.addEventListener('pointerdown', stop);
    return () => {
      button.removeEventListener('click', onClick);
      button.removeEventListener('pointerdown', stop);
    };
  }, [sim, els]);

  useFrame((state, delta) => {
    const a = acc.current;
    a.frames++;
    a.time += delta;
    const text = els.current.text;
    if (a.time < REFRESH_INTERVAL || !text) return;
    const r = run.current;
    const w = r.world;
    // calls здесь — от прошлого кадра: рендер идёт после подписчиков useFrame
    text.textContent =
      `FPS    ${Math.round(a.frames / a.time)}\n` +
      `calls  ${state.gl.info.render.calls}\n` +
      `speed  ${w.speed.toFixed(1)}\n` +
      `diff   ${difficultyAt(w.distance).toFixed(2)}\n` +
      `angle  ${w.player.angle.toFixed(2)}\n` +
      `rings  ${w.obstacles.length}\n` +
      `status ${r.status}\n` +
      `score  ${runScore(r)}\n` +
      `combo  ${r.combo} (max ${r.bestComboInRun})`;
    a.frames = 0;
    a.time = 0;
  });

  return null;
}
