// Корневой Canvas react-three-fiber, подключение сцены и игрового цикла.
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import type { Group } from 'three';
import { CAMERA_FOV, MAX_FRAME_DT } from '../game/constants';
import { stepBot, type BotState } from '../game/bot';
import { stepFlipBuffer } from '../game/inputBuffer';
import { canFlip } from '../game/player';
import { createWorld, stepWorld, type WorldState } from '../game/world';
import { bindInput, readInput } from '../input';
import { CameraRig } from './CameraRig';
import { DebugPanel, DebugProbe, type DebugEls } from './Debug';
import { ICE } from './palettes';
import { Player } from './Player';
import { Rings } from './Rings';
import { Trail } from './Trail';
import { Tunnel } from './Tunnel';

export type WorldRef = MutableRefObject<WorldState>;

/** Счётчики событий для debug-панели и бот вместо человека (null — играет человек) */
export interface SimState {
  hits: number;
  passes: number;
  lastMargin: number;
  bot: BotState | null;
}
export type SimRef = MutableRefObject<SimState>;

/** Держит состояние мира в ref и шагает его каждый кадр, не вызывая перерисовку React */
export function useSimulation(): { world: WorldRef; sim: SimRef } {
  // seed забега задаёт сцена: логика сама случайность не берёт
  const world = useRef(createWorld(Date.now()));
  const sim = useRef<SimState>({ hits: 0, passes: 0, lastMargin: 0, bot: null });
  const flipBuffer = useRef(0);
  // приоритет -1: шаг мира раньше остальных подписчиков кадра, авторендер при этом сохраняется
  useFrame((_, delta) => {
    const dt = Math.min(delta, MAX_FRAME_DT);
    const input = readInput();
    const buffered = stepFlipBuffer(
      flipBuffer.current,
      input.flip,
      canFlip(world.current.player),
      dt,
    );
    flipBuffer.current = buffered.buffer;
    input.flip = buffered.flip;
    const s = sim.current;
    if (s.bot) {
      input.axis = stepBot(s.bot, world.current);
      input.flip = false;
    }
    const step = stepWorld(world.current, input, dt);
    world.current = step.world;
    // смерти пока нет: события только считаются для debug-панели
    for (const e of step.events) {
      if (e.kind !== 'ring') continue;
      if (e.hit) s.hits++;
      else s.passes++;
      s.lastMargin = e.margin;
    }
  }, -1);
  return { world, sim };
}

function Scene({ debugEls }: { debugEls: MutableRefObject<DebugEls> | null }) {
  const { world, sim } = useSimulation();

  // мир вращается вокруг игрока, чтобы тот всегда был внизу экрана
  const rotor = useRef<Group>(null);
  useFrame(() => {
    if (rotor.current) rotor.current.rotation.z = -world.current.player.angle;
  });

  return (
    <>
      <color attach="background" args={[ICE.bg]} />
      <CameraRig world={world} />
      <group ref={rotor}>
        <Tunnel world={world} palette={ICE} />
        <Rings world={world} palette={ICE} />
        <Trail world={world} palette={ICE} />
        <Player world={world} palette={ICE} />
      </group>
      {debugEls && <DebugProbe world={world} sim={sim} els={debugEls} />}
    </>
  );
}

export function GameCanvas() {
  const debug = useMemo(() => new URLSearchParams(window.location.search).has('debug'), []);
  const debugEls = useRef<DebugEls>({ text: null, bot: null });
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => (container.current ? bindInput(container.current) : undefined), []);

  return (
    <div
      ref={container}
      // без скролла, выделения и зума двойным тапом
      style={{
        position: 'fixed',
        inset: 0,
        background: ICE.bg,
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
    >
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: CAMERA_FOV }}
      >
        <Scene debugEls={debug ? debugEls : null} />
      </Canvas>
      {debug && <DebugPanel els={debugEls} />}
    </div>
  );
}
