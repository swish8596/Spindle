// Мины в центре трубы: один InstancedMesh, тело-икосаэдр и каркасная оболочка в общей геометрии.
// В зимней теме мина — ёлочный шар: золотой поясок, колпачок и золотая проволока оболочки.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  DoubleSide,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  Object3D,
  ShaderMaterial,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  MAX_MINES_ALIVE,
  MINE_PULSE_AMPLITUDE,
  MINE_PULSE_SPEED,
  MINE_RADIUS,
  MINE_SHELL_SCALE,
  MINE_SPIN_SPEED,
  ORNAMENT_BAND,
  ORNAMENT_CAP,
  TUNNEL_FOG_FAR,
  TUNNEL_FOG_NEAR,
  WIRE_EDGE_PX,
} from '../game/constants';
import type { WorldRef } from './GameCanvas';
import type { PaletteColors } from './paletteController';
import { addBarycentric, WIRE_EDGE_GLSL } from './wire';

const vertexShader = /* glsl */ `
  attribute vec3 aBary;
  attribute float aShell;
  varying vec3 vBary;
  varying float vShell;
  varying float vDepth;
  varying vec3 vDir;

  void main() {
    vBary = aBary;
    vShell = aShell;
    // направление от центра в своих осях: поясок и колпачок вращаются вместе с шаром
    vDir = normalize(position);
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vBary;
  varying float vShell;
  varying float vDepth;
  varying vec3 vDir;
  uniform float uWinter;
  uniform float uBand;
  uniform float uCap;
  uniform vec3 uBg;
  uniform vec3 uDanger;
  uniform vec3 uAccent;
  uniform float uEdgePx;
  uniform float uFogNear;
  uniform float uFogFar;
  ${WIRE_EDGE_GLSL}

  // яркость граней тела относительно рёбер
  const float BODY_BRIGHTNESS = 0.55;
  // насколько светлее акцента рёбра оболочки
  const float LIGHT_MIX = 0.75;
  const vec3 GOLD = vec3(1.0, 0.62, 0.12);
  // яркость шара относительно цвета опасности и сила блика
  const float ORNAMENT_BRIGHTNESS = 0.75;
  const float GLINT = 0.8;

  void main() {
    float edge = wireEdge(vBary, uEdgePx);
    // от оболочки остаются только рёбра
    if (vShell > 0.5 && edge < 0.05) discard;
    vec3 col = vShell > 0.5 ? mix(uAccent, vec3(1.0), LIGHT_MIX) : mix(uDanger * BODY_BRIGHTNESS, uDanger, edge);
    if (uWinter > 0.0) {
      float aa = fwidth(vDir.y);
      float gold = max(
        1.0 - smoothstep(uBand - aa, uBand + aa, abs(vDir.y)),
        smoothstep(uCap - aa, uCap + aa, vDir.y)
      );
      // блик с одной стороны шара: стекло, а не плоская заливка
      float glint = pow(max(0.0, dot(vDir, normalize(vec3(-0.5, 0.6, 0.6)))), 12.0) * GLINT;
      vec3 ornament = mix(uDanger * ORNAMENT_BRIGHTNESS, GOLD, gold) + glint;
      col = mix(col, vShell > 0.5 ? GOLD : ornament, uWinter);
    }
    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(col, uBg, sqrt(fog)), 1.0);
    #include <colorspace_fragment>
  }
`;

/** Геометрия с меткой aShell: 0 — тело, 1 — оболочка */
function part(radius: number, shell: number) {
  const g = addBarycentric(new IcosahedronGeometry(radius, 1));
  g.setAttribute(
    'aShell',
    new Float32BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(shell), 1),
  );
  return g;
}

const dummy = new Object3D();

export function Mines({
  world,
  colors,
  winter,
}: {
  world: WorldRef;
  colors: PaletteColors;
  winter: { value: number };
}) {
  const mesh = useMemo(() => {
    const body = part(MINE_RADIUS, 0);
    const shell = part(MINE_RADIUS * MINE_SHELL_SCALE, 1);
    const geometry = mergeGeometries([body, shell]);
    body.dispose();
    shell.dispose();
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      uniforms: {
        uBg: { value: colors.bg },
        uDanger: { value: colors.danger },
        uAccent: { value: colors.accent },
        uEdgePx: { value: WIRE_EDGE_PX },
        uFogNear: { value: TUNNEL_FOG_NEAR },
        uFogFar: { value: TUNNEL_FOG_FAR },
        uWinter: winter,
        uBand: { value: ORNAMENT_BAND },
        uCap: { value: ORNAMENT_CAP },
      },
    });
    const m = new InstancedMesh(geometry, material, MAX_MINES_ALIVE);
    m.frustumCulled = false;
    m.count = 0;
    return m;
  }, [colors, winter]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as ShaderMaterial).dispose();
    },
    [mesh],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    let n = 0;
    for (const o of world.current.obstacles) {
      if (o.kind !== 'mine' || n >= MAX_MINES_ALIVE) continue;
      // игровое «z впереди» — это Three-координата -z; фаза пульсации своя у каждой мины
      dummy.position.set(0, 0, -o.z);
      dummy.rotation.set(t * MINE_SPIN_SPEED, t * MINE_SPIN_SPEED, 0);
      dummy.scale.setScalar(1 + MINE_PULSE_AMPLITUDE * Math.sin(t * MINE_PULSE_SPEED + o.id));
      dummy.updateMatrix();
      mesh.setMatrixAt(n++, dummy.matrix);
    }
    mesh.count = n;
    // без мин меш не рисуется и не тратит draw call
    mesh.visible = n > 0;
    mesh.instanceMatrix.needsUpdate = true;
  });

  return <primitive object={mesh} />;
}
