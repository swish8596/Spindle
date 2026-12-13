// Снегопад зимней темы: облако точек (один draw call) внутри трубы.
// Снег вне вращающейся группы, поэтому падает к низу экрана, туда, где игрок,
// и летит навстречу вместе с миром. Без зимы и при reduced motion не рисуется.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';
import {
  CAMERA_Z,
  SNOW_FALL_SPEED,
  SNOW_MAX_PX,
  SNOW_RADIUS,
  SNOW_SIZE,
  SNOW_SPAN,
  SNOW_SWAY,
  SNOW_WORLD_FACTOR,
} from '../game/constants';
import { prefersReducedMotion } from '../platform/device';
import type { WorldRef } from './GameCanvas';

const vertexShader = /* glsl */ `
  uniform float uSize;
  uniform float uScale;
  uniform float uSpan;
  uniform float uMaxPx;
  varying float vFade;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // размер в пикселях по перспективе: projectionMatrix[1][1] = 1 / tan(fov / 2)
    gl_PointSize = min(uSize * uScale * projectionMatrix[1][1] / -mv.z, uMaxPx);
    // дальние хлопья тают, а не обрываются
    vFade = 1.0 - smoothstep(uSpan * 0.6, uSpan, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uWinter;
  varying float vFade;
  // яркость хлопьев: чуть выше порога bloom, мягко светятся
  const float FLAKE_BRIGHTNESS = 0.85;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.15, 0.5, d);
    gl_FragColor = vec4(vec3(FLAKE_BRIGHTNESS * a * vFade * uWinter), 1.0);
  }
`;

export function Snow({
  world,
  winter,
  count,
}: {
  world: WorldRef;
  winter: { value: number };
  count: number;
}) {
  const reducedMotion = useMemo(prefersReducedMotion, []);

  const { points, pos, phase } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // равномерно по кругу сечения и по глубине
      const r = SNOW_RADIUS * Math.sqrt(Math.random());
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = r * Math.cos(a);
      pos[i * 3 + 1] = r * Math.sin(a);
      pos[i * 3 + 2] = CAMERA_Z - Math.random() * SNOW_SPAN;
      phase[i] = Math.random() * Math.PI * 2;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(pos, 3));
    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uSize: { value: SNOW_SIZE },
        uScale: { value: 1 },
        uSpan: { value: SNOW_SPAN },
        uMaxPx: { value: SNOW_MAX_PX },
        uWinter: winter,
      },
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    points.visible = false;
    return { points, pos, phase };
  }, [count, winter]);

  useEffect(
    () => () => {
      points.geometry.dispose();
      points.material.dispose();
    },
    [points],
  );

  useFrame(({ gl, clock }, delta) => {
    points.visible = !reducedMotion && winter.value > 0;
    if (!points.visible) return;
    // половина высоты буфера кадра в пикселях: перевод размера из единиц в пиксели
    points.material.uniforms.uScale!.value = gl.domElement.height / 2;
    points.material.uniforms.uMaxPx!.value = SNOW_MAX_PX * gl.getPixelRatio();
    const t = clock.elapsedTime;
    const dz = world.current.speed * SNOW_WORLD_FACTOR * delta;
    const R2 = SNOW_RADIUS * SNOW_RADIUS;
    for (let i = 0; i < count; i++) {
      const o = i * 3;
      let x = pos[o]! + Math.sin(t * 1.3 + phase[i]!) * SNOW_SWAY * delta;
      let y = pos[o + 1]! - SNOW_FALL_SPEED * delta;
      let z = pos[o + 2]! + dz;
      if (x * x + y * y > R2) {
        // выпал за стенку — снова сверху; не у самого края, иначе застрянет на боку
        x = (Math.random() * 2 - 1) * SNOW_RADIUS * 0.8;
        y = Math.sqrt(R2 - x * x);
      }
      if (z > CAMERA_Z) z -= SNOW_SPAN;
      pos[o] = x;
      pos[o + 1] = y;
      pos[o + 2] = z;
    }
    points.geometry.attributes.position!.needsUpdate = true;
  });

  return <primitive object={points} />;
}
