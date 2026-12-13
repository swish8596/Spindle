// Корневой Canvas react-three-fiber, подключение сцены и игрового цикла.
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import type { Group } from 'three';
import { CAMERA_FOV, MAX_FRAME_DT } from '../game/constants';
import type { PlayerInput } from '../game/types';
import { createWorld, stepWorld, type WorldState } from '../game/world';
import { bindKeyboard } from '../input/keyboard';
import { CameraRig } from './CameraRig';
import { DebugPanel, DebugProbe, type DebugEls } from './Debug';
import { ICE } from './palettes';
import { Player } from './Player';
import { Tunnel } from './Tunnel';

export type WorldRef = MutableRefObject<WorldState>;

/** Держит состояние мира в ref и шагает его каждый кадр, не вызывая перерисовку React */
export function useSimulation(input: PlayerInput): WorldRef {
  const world = useRef(createWorld());
  // приоритет -1: шаг мира раньше остальных подписчиков кадра, авторендер при этом сохраняется
  useFrame((_, delta) => {
    world.current = stepWorld(world.current, input, Math.min(delta, MAX_FRAME_DT));
  }, -1);
  return world;
}

function Scene({ debugEls }: { debugEls: MutableRefObject<DebugEls> | null }) {
  const input = useMemo<PlayerInput>(() => ({ axis: 0, flip: false }), []);
  useEffect(() => bindKeyboard(input), [input]);
  const world = useSimulation(input);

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
      </group>
      <Player palette={ICE} />
      {debugEls && <DebugProbe world={world} els={debugEls} />}
    </>
  );
}

export function GameCanvas() {
  const debug = useMemo(() => new URLSearchParams(window.location.search).has('debug'), []);
  const debugEls = useRef<DebugEls>({ text: null, slider: null });

  return (
    <div style={{ position: 'fixed', inset: 0, background: ICE.bg }}>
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
