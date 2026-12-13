// Игрок-веретено: граненый вытянутый октаэдр с контуром, внутри вращающейся группы трубы.
// Контур рисует шейдер по барицентрическим координатам: тело и контур — один draw call.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Color, MathUtils, OctahedronGeometry, ShaderMaterial, type Group } from 'three';
import {
  MAX_ANGULAR_SPEED,
  PLAYER_FLIP_SCALE,
  PLAYER_FLIP_SPIN_TURNS,
  PLAYER_LEAN_DAMPING,
  PLAYER_LEAN_MAX,
  PLAYER_SCALE_XY,
  PLAYER_SCALE_Z,
  WIRE_EDGE_PX,
} from '../game/constants';
import { flipProgress, playerPosition } from '../game/player';
import type { WorldRef } from './GameCanvas';
import type { Palette } from './palettes';
import { addBarycentric, WIRE_EDGE_GLSL } from './wire';

const pos = { x: 0, y: 0 };

const vertexShader = /* glsl */ `
  attribute vec3 aBary;
  varying vec3 vBary;

  void main() {
    vBary = aBary;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vBary;
  uniform vec3 uBody;
  uniform vec3 uEdge;
  uniform float uEdgePx;
  ${WIRE_EDGE_GLSL}

  void main() {
    gl_FragColor = vec4(mix(uBody, uEdge, wireEdge(vBary, uEdgePx)), 1.0);
    #include <colorspace_fragment>
  }
`;

export function Player({ world, palette }: { world: WorldRef; palette: Palette }) {
  const group = useRef<Group>(null);
  const lean = useRef(0);

  const geometry = useMemo(
    () =>
      addBarycentric(
        new OctahedronGeometry(1, 0).scale(PLAYER_SCALE_XY, PLAYER_SCALE_XY, PLAYER_SCALE_Z),
      ),
    [],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          uBody: { value: new Color(palette.accent) },
          uEdge: { value: new Color(palette.light) },
          uEdgePx: { value: WIRE_EDGE_PX },
        },
      }),
    [palette],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const p = world.current.player;
    playerPosition(p, pos);
    g.position.set(pos.x, pos.y, 0);

    // наклон в сторону поворота, пропорционально угловой скорости
    const targetLean = (p.angularVelocity / MAX_ANGULAR_SPEED) * PLAYER_LEAN_MAX;
    lean.current = MathUtils.damp(lean.current, targetLean, PLAYER_LEAN_DAMPING, delta);

    // в прыжке веретено крутится вокруг своей оси и чуть раздувается
    const t = flipProgress(p);
    const spin = Math.PI * 2 * PLAYER_FLIP_SPIN_TURNS * MathUtils.smoothstep(t, 0, 1);
    // низом к стенке: rotation.z = angle компенсирует поворот группы трубы
    g.rotation.z = p.angle - lean.current + spin;
    g.scale.setScalar(1 + (PLAYER_FLIP_SCALE - 1) * Math.sin(Math.PI * t));
  });

  return (
    <group ref={group}>
      <mesh geometry={geometry} material={material} />
    </group>
  );
}
