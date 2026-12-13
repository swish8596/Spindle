// Кольца с разрывом: один InstancedMesh (плоский annulus + полоса), проём вырезается в шейдере точно до угла.
// Внутри проёма у краёв точки цвета игрока отмечают полосу near-miss.
// Врата (aSpin != 0) окрашены цветом gate, у краёв проёма бегут штрихи в сторону вращения.
// В зимней теме кольца — леденцы в косую полоску, по внутреннему краю горит гирлянда.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  CylinderGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  RingGeometry,
  ShaderMaterial,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BULB_TWINKLE_DEPTH,
  CANDY_SLANT,
  CANDY_STRIPES,
  GATE_DASH_BAND,
  GATE_DASH_COUNT,
  GATE_DASH_SPEED,
  MAX_RINGS_ALIVE,
  NEAR_MISS_HINT_BRIGHTNESS,
  NEAR_MISS_HINT_DOT_RADIUS,
  NEAR_MISS_HINT_DOTS,
  NEAR_MISS_MARGIN,
  PLAYER_HALF_WIDTH,
  RING_BAND_LENGTH,
  RING_BULB_OFFSET,
  RING_BULB_RADIUS,
  RING_BULBS,
  RING_DEPTH,
  RING_GAP_EDGE,
  RING_GAP_EDGE_MAX,
  RING_GAP_EDGE_PER_DEPTH,
  RING_OUTER_OVERLAP,
  RING_RIM_WIDTH,
  RING_SEGMENTS,
  TUBE_RADIUS,
  TUNNEL_FOG_FAR,
  TUNNEL_FOG_NEAR,
} from '../game/constants';
import { prefersReducedMotion } from '../platform/device';
import { FESTIVE_GLSL } from './festive';
import type { WorldRef } from './GameCanvas';
import type { PaletteColors } from './paletteController';

const INNER_RADIUS = TUBE_RADIUS - RING_DEPTH;
// центр веретена в этой полосе у края проёма — near-miss
const NEAR_BAND = PLAYER_HALF_WIDTH + NEAR_MISS_MARGIN;

const vertexShader = /* glsl */ `
  attribute vec2 aGap;
  attribute float aSpin;
  varying vec2 vLocal;
  varying vec2 vGap;
  varying float vSpin;
  varying float vDepth;

  void main() {
    vLocal = position.xy;
    vGap = aGap;
    vSpin = aSpin;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vLocal;
  varying vec2 vGap;
  varying float vSpin;
  varying float vDepth;
  uniform vec3 uBg;
  uniform vec3 uAccent;
  uniform vec3 uDanger;
  uniform vec3 uGate;
  uniform float uTime;
  uniform float uDashBand;
  uniform float uDashCount;
  uniform float uDashSpeed;
  uniform float uInnerRadius;
  uniform float uRimWidth;
  uniform float uGapEdge;
  uniform float uGapEdgePerDepth;
  uniform float uGapEdgeMax;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uWinter;
  uniform float uTwinkle;
  uniform float uCandyStripes;
  uniform float uCandySlant;
  uniform float uBulbs;
  uniform float uBulbOffset;
  uniform float uBulbRadius;
  uniform float uNearBand;
  uniform float uNearCell;
  uniform float uNearDots;
  uniform float uNearDot;
  uniform float uNearBrightness;

  const float PI = 3.141592653589793;
  // яркость тела кольца относительно цвета опасности
  const float BODY_BRIGHTNESS = 0.3;
  // яркость тела леденца: светлее обычного, белые полосы видны издалека
  const float CANDY_BRIGHTNESS = 0.5;
  const vec3 SNOW = vec3(1.0);
  ${FESTIVE_GLSL}

  void main() {
    // угол как в логике: 0 — дно (0, -R), положительный — вправо
    float a = atan(vLocal.x, -vLocal.y);
    float d = abs(mod(a - vGap.x + PI, 2.0 * PI) - PI);
    float beyond = d - vGap.y * 0.5;
    float r = length(vLocal);
    if (beyond < 0.0) {
      // в проёме только точки подсказки near-miss у края, остальное прозрачно
      if (beyond < -uNearBand) discard;
      vec2 cell = vec2(-beyond / uNearBand * uNearDots, r / uNearCell);
      if (length(fract(cell) - 0.5) > uNearDot) discard;
      float nearFog = smoothstep(uFogNear, uFogFar, vDepth);
      gl_FragColor = vec4(mix(uAccent * uNearBrightness, uBg, sqrt(nearFog)), 1.0);
      #include <colorspace_fragment>
      return;
    }

    float rim = 1.0 - smoothstep(0.0, uRimWidth, r - uInnerRadius);
    float gate = vSpin != 0.0 ? 1.0 : 0.0;
    vec3 base = mix(uDanger, uGate, gate);
    vec3 col = mix(base * BODY_BRIGHTNESS, base, rim);
    if (uWinter > 0.0) {
      // леденец: косые полосы цвета кольца и белого
      float stripe = step(0.5, fract(a / (2.0 * PI) * uCandyStripes + r * uCandySlant));
      vec3 candy = mix(base, SNOW, stripe) * mix(CANDY_BRIGHTNESS, 1.0, rim);
      col = mix(col, candy, uWinter);
    }
    // штрихи у краёв проёма бегут по углу в сторону вращения
    float dash = step(0.5, fract(a / (2.0 * PI) * uDashCount - uTime * uDashSpeed * sign(vSpin)));
    col = mix(col, uGate, gate * dash * (1.0 - smoothstep(0.0, uDashBand, beyond)));
    // ширина края в радианах растёт с расстоянием, чтобы на экране он не становился тоньше
    float gapEdge = clamp(uGapEdgePerDepth * vDepth, uGapEdge, uGapEdgeMax);
    col = mix(col, uAccent, 1.0 - smoothstep(0.0, gapEdge, beyond));

    if (uWinter > 0.0) {
      // гирлянда по внутреннему краю; цвета свои у каждого кольца (по центру проёма)
      float stepA = 2.0 * PI / uBulbs;
      float k = floor(a / stepA + 0.5);
      vec2 off = vec2((a - k * stepA) * r, r - uInnerRadius - uBulbOffset);
      float h = festiveHash(vec2(mod(k, uBulbs), vGap.x));
      col = mix(col, bulbLight(h, uTime, uTwinkle), bulb(length(off), uBulbRadius) * uWinter);
    }

    float fog = smoothstep(uFogNear, uFogFar, vDepth);
    gl_FragColor = vec4(mix(col, uBg, sqrt(fog)), 1.0);
    #include <colorspace_fragment>
  }
`;

export function Rings({
  world,
  colors,
  winter,
}: {
  world: WorldRef;
  colors: PaletteColors;
  winter: { value: number };
}) {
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
    geometry.setAttribute(
      'aSpin',
      new InstancedBufferAttribute(new Float32Array(MAX_RINGS_ALIVE), 1),
    );

    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      uniforms: {
        uBg: { value: colors.bg },
        uAccent: { value: colors.accent },
        uDanger: { value: colors.danger },
        uGate: { value: colors.gate },
        uTime: { value: 0 },
        uDashBand: { value: GATE_DASH_BAND },
        uDashCount: { value: GATE_DASH_COUNT },
        uDashSpeed: { value: GATE_DASH_SPEED },
        uInnerRadius: { value: INNER_RADIUS },
        uRimWidth: { value: RING_RIM_WIDTH },
        uGapEdge: { value: RING_GAP_EDGE },
        uGapEdgePerDepth: { value: RING_GAP_EDGE_PER_DEPTH },
        uGapEdgeMax: { value: RING_GAP_EDGE_MAX },
        uFogNear: { value: TUNNEL_FOG_NEAR },
        uFogFar: { value: TUNNEL_FOG_FAR },
        uWinter: winter,
        // при reduced motion огоньки горят ровно
        uTwinkle: { value: prefersReducedMotion() ? 0 : BULB_TWINKLE_DEPTH },
        uCandyStripes: { value: CANDY_STRIPES },
        uCandySlant: { value: CANDY_SLANT },
        uBulbs: { value: RING_BULBS },
        uBulbOffset: { value: RING_BULB_OFFSET },
        uBulbRadius: { value: RING_BULB_RADIUS },
        uNearBand: { value: NEAR_BAND },
        // клетка по радиусу того же размера, что поперёк полосы у стенки
        uNearCell: { value: (NEAR_BAND * TUBE_RADIUS) / NEAR_MISS_HINT_DOTS },
        uNearDots: { value: NEAR_MISS_HINT_DOTS },
        uNearDot: { value: NEAR_MISS_HINT_DOT_RADIUS },
        uNearBrightness: { value: NEAR_MISS_HINT_BRIGHTNESS },
      },
    });

    // матрицы экземпляров единичные, в кадре меняется только сдвиг по z
    const m = new InstancedMesh(geometry, material, MAX_RINGS_ALIVE);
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
    const matrices = mesh.instanceMatrix.array;
    const gap = mesh.geometry.getAttribute('aGap') as InstancedBufferAttribute;
    const gaps = gap.array;
    const spin = mesh.geometry.getAttribute('aSpin') as InstancedBufferAttribute;
    (mesh.material as ShaderMaterial).uniforms.uTime!.value = clock.elapsedTime;
    let n = 0;
    for (const o of world.current.obstacles) {
      if (o.kind !== 'ring' || n >= MAX_RINGS_ALIVE) continue;
      // игровое «z впереди» — это Three-координата -z
      matrices[n * 16 + 14] = -o.z;
      gaps[n * 2] = o.gapCenter;
      gaps[n * 2 + 1] = o.gapWidth;
      spin.array[n] = o.gapSpin;
      n++;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    gap.needsUpdate = true;
    spin.needsUpdate = true;
  });

  return <primitive object={mesh} />;
}
