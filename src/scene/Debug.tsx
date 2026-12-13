// Режим ?debug: FPS, draw calls, скорость, сложность, зона, препятствия, статус и счёт забега, бот.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, type MutableRefObject } from 'react';
import { audio } from '../audio';
import { createBot } from '../game/bot';
import { difficultyAt, zoneAt } from '../game/difficulty';
import { runScore } from '../game/run';
import { benchCounters } from '../platform/bench';
import { feedbackBus } from '../platform/bus';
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
  const mineDeaths = useRef(0);
  // draw calls прошлого кадра целиком, со всеми проходами постобработки
  const calls = useRef(0);
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    // composer зовёт render на каждый проход, и авто-сброс оставил бы только последний
    gl.info.autoReset = false;
    return () => void (gl.info.autoReset = true);
  }, [gl]);

  // раньше всех подписчиков кадра: всё, что накопилось с прошлого сброса, — это прошлый кадр
  useFrame(() => {
    calls.current = gl.info.render.calls;
    gl.info.reset();
  }, -2);

  useEffect(
    () =>
      feedbackBus.on((f) => {
        if (typeof f === 'object' && f.kind === 'hit' && f.cause === 'mine') mineDeaths.current++;
      }),
    [],
  );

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

  useFrame((_, delta) => {
    const a = acc.current;
    a.frames++;
    a.time += delta;
    const text = els.current.text;
    if (a.time < REFRESH_INTERVAL || !text) return;
    const r = run.current;
    const w = r.world;
    const zone = zoneAt(w.distance);
    let rings = 0;
    let gates = 0;
    let mines = 0;
    for (const o of w.obstacles) {
      if (o.kind === 'mine') mines++;
      else if (o.gapSpin !== 0) gates++;
      else rings++;
    }
    const sound = audio.debug();
    text.textContent =
      `FPS    ${Math.round(a.frames / a.time)}\n` +
      `calls  ${calls.current}\n` +
      `speed  ${w.speed.toFixed(1)}\n` +
      `diff   ${difficultyAt(w.distance).toFixed(2)}\n` +
      `angle  ${w.player.angle.toFixed(2)}\n` +
      `zone   ${zone.index} ${zone.name} (tier ${zone.tier})\n` +
      `rings  ${rings}  gates ${gates}  mines ${mines}\n` +
      `mine deaths ${mineDeaths.current}\n` +
      `status ${r.status}\n` +
      `score  ${runScore(r)}\n` +
      `combo  ${r.combo} (max ${r.bestComboInRun})\n` +
      `audio  ${sound.state}${sound.muted ? ' muted' : ''}  voices ${sound.voices}\n` +
      `geom   ${gl.info.memory.geometries}  tex ${gl.info.memory.textures}  prog ${gl.info.programs?.length ?? 0}\n` +
      `react  ${benchCounters.commits} commits  listeners ${benchCounters.listeners}`;
    a.frames = 0;
    a.time = 0;
  });

  return null;
}
