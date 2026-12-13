// Кольца с разрывом: один InstancedMesh (плоский annulus + полоса), проём вырезается в шейдере точно до угла.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  Color,
  CylinderGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  RingGeometry,
  ShaderMaterial,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  MAX_RINGS_ALIVE,
  RING_BAND_LENGTH,
  RING_DEPTH,
  RING_GAP_EDGE,
  RING_OUTER_OVERLAP,
  RING_RIM_WIDTH,
  RING_SEGMENTS,
  TUBE_RADIUS,
  TUNNEL_FOG_FAR,
  TUNNEL_FOG_NEAR,
} from '../game/constants';
import type { WorldRef } from './GameCanvas';
import type { Palette } from './palettes';

const INNER_RADIUS = TUBE_RADIUS - RING_DEPTH;

const vertexShader = /* glsl */ `
  attribute vec2 aGap;
  varying vec2 vLocal;
  varying vec2 vGap;
  varying float vDepth;

  void main() {
    vLocal = position.xy;
    vGap = aGap;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vLocal;
  varying vec2 vGap;
  varying float vDepth;
  uniform vec3 uBg;
  uniform vec3 uAccent;
  uniform vec3 uDanger;
  uniform float uInnerRadius;
  uniform float uRimWidth;
  uniform float uGapEdge;
  uniform float uFogNear;
  uniform float uFogFar;

  const float PI = 3.141592653589793;
  // яркость тела кольца относительно цвета опасности
  const float BODY_BRIGHTNESS = 0.3;

  void main() {
    // угол как в логике: 0 — дно (0, -R), положительный — вправо
    float a = atan(vLocal.x, -vLocal.y);
    float d = abs(mod(a - vGap.x + PI, 2.0 * PI) - PI);
    float beyond = d - vGap.y * 0.5;
    if (beyond < 0.0) discard;

    float rim = 1.0 - smoothstep(0.0, uRimWidth, length(vLocal) - uInnerRadius);
    vec3 col = mix(uDanger * BODY_BRIGHTNESS, uDanger, rim);
    col = mix(col, uAccent, 1.0 - smoothstep(0.0, uGapEdge, beyond));

    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(col, uBg, sqrt(fog)), 1.0);
    #include <colorspace_fragment>
  }
`;

export function Rings({ world, palette }: { world: WorldRef; palette: Palette }) {
  const mesh = useMemo(() => {
    const disc = new RingGeometry(INNER_RADIUS, TUBE_RADIUS + RING_OUTER_OVERLAP, RING_SEGMENTS);
    // полоса по внутреннему краю, ось цилиндра Y → ось трубы Z
    const band = new CylinderGeometry(
      INNER_RADIUS,
      INNER_RADIUS,
      RING_BAND_LENGTH,
      RING_SEGMENTS,
      1,
      true,
    ).rotateX(-Math.PI / 2);
    const geometry = mergeGeometries([disc.toNonIndexed(), band.toNonIndexed()]);
    disc.dispose();
    band.dispose();
    geometry.setAttribute(
      'aGap',
      new InstancedBufferAttribute(new Float32Array(MAX_RINGS_ALIVE * 2), 2),
    );

    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      uniforms: {
        uBg: { value: new Color(palette.bg) },
        uAccent: { value: new Color(palette.accent) },
        uDanger: { value: new Color(palette.danger) },
        uInnerRadius: { value: INNER_RADIUS },
        uRimWidth: { value: RING_RIM_WIDTH },
        uGapEdge: { value: RING_GAP_EDGE },
        uFogNear: { value: TUNNEL_FOG_NEAR },
        uFogFar: { value: TUNNEL_FOG_FAR },
      },
    });

    // матрицы экземпляров единичные, в кадре меняется только сдвиг по z
    const m = new InstancedMesh(geometry, material, MAX_RINGS_ALIVE);
    m.frustumCulled = false;
    m.count = 0;
    return m;
  }, [palette]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as ShaderMaterial).dispose();
    },
    [mesh],
  );

  useFrame(() => {
    const matrices = mesh.instanceMatrix.array;
    const gap = mesh.geometry.getAttribute('aGap') as InstancedBufferAttribute;
    const gaps = gap.array;
    let n = 0;
    for (const o of world.current.obstacles) {
      if (o.kind !== 'ring' || n >= MAX_RINGS_ALIVE) continue;
      // игровое «z впереди» — это Three-координата -z
      matrices[n * 16 + 14] = -o.z;
      gaps[n * 2] = o.gapCenter;
      gaps[n * 2 + 1] = o.gapWidth;
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    gap.needsUpdate = true;
  });

  return <primitive object={mesh} />;
}
