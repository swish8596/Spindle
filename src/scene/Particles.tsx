// Частицы событий: один InstancedMesh на кольцевой пул, плюс ударная волна при ударе.
// near-miss — искры у игрока на краю проёма, flip-through — кольцо искр, hit — осколки и волна.
// Частицы лежат во вращающейся группе трубы, летят от точки события без гравитации и гаснут.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  OctahedronGeometry,
  RingGeometry,
} from 'three';
import {
  FLIP_SPARKS,
  FLIP_SPARK_SPEED,
  HIT_SHARDS,
  HIT_SHARD_SPEED,
  HIT_STOP_TIME,
  NEAR_MISS_SPARKS,
  NEAR_MISS_SPARK_SPEED,
  PARTICLE_LIFE_MAX,
  PARTICLE_LIFE_MIN,
  PARTICLE_SIZE,
  SHOCKWAVE_OPACITY,
  SHOCKWAVE_RADIUS,
  SHOCKWAVE_TIME,
} from '../game/constants';
import { flashAllowed } from '../game/flash';
import { playerPosition } from '../game/player';
import { feedbackBus } from '../platform/bus';
import type { WorldRef } from './GameCanvas';
import type { PaletteColors } from './paletteController';
import { acquire, createPool } from './pool';

// толщина кольца ударной волны в долях радиуса
const SHOCKWAVE_RING_INNER = 0.85;
const SHOCKWAVE_SEGMENTS = 48;

// цвет частицы: индекс в списке [accent, gate, danger]
const ACCENT = 0;
const GATE = 1;
const DANGER = 2;

const dummy = new Object3D();
const tint = new Color();
const pos = { x: 0, y: 0 };

function createState(count: number, colors: PaletteColors) {
  return {
    pool: createPool(count),
    px: new Float32Array(count),
    py: new Float32Array(count),
    pz: new Float32Array(count),
    vx: new Float32Array(count),
    vy: new Float32Array(count),
    vz: new Float32Array(count),
    // возраст и время жизни (с); age >= life — частица мертва
    age: new Float32Array(count).fill(1),
    life: new Float32Array(count).fill(1),
    tone: new Uint8Array(count),
    palette: [colors.accent, colors.gate, colors.danger],
  };
}
type State = ReturnType<typeof createState>;

/** Частица из точки pos; confetti — случайный цвет из палитры вместо tone */
function spawn(s: State, tone: number, vx: number, vy: number, vz: number, confetti = false) {
  const i = acquire(s.pool);
  s.px[i] = pos.x;
  s.py[i] = pos.y;
  s.pz[i] = 0;
  s.vx[i] = vx;
  s.vy[i] = vy;
  s.vz[i] = vz;
  s.age[i] = 0;
  s.life[i] = PARTICLE_LIFE_MIN + Math.random() * (PARTICLE_LIFE_MAX - PARTICLE_LIFE_MIN);
  s.tone[i] = confetti ? Math.floor(Math.random() * s.palette.length) : tone;
}

/** n частиц в случайных направлениях со скоростью от половины до max */
function burst(s: State, tone: number, n: number, max: number, confetti = false) {
  for (let k = 0; k < n; k++) {
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    const v = max * (0.5 + 0.5 * Math.random());
    spawn(s, tone, v * r * Math.cos(phi), v * r * Math.sin(phi), v * u, confetti);
  }
}

export function Particles({
  world,
  colors,
  winter,
  count,
}: {
  world: WorldRef;
  colors: PaletteColors;
  winter: { value: number };
  count: number;
}) {
  // события копятся в обработчике шины и рождают частицы в кадре:
  // так позиция игрока берётся из мира того же шага, что и событие
  const pending = useRef({ near: 0, flip: 0, hit: 0 });
  const sinceHit = useRef(Infinity);
  // оставшийся стоп-кадр удара: осколки уже видны, но ещё не летят (с)
  const hitStop = useRef(0);

  const state = useMemo(() => createState(count, colors), [count, colors]);

  const { mesh, wave } = useMemo(() => {
    const material = new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const mesh = new InstancedMesh(new OctahedronGeometry(PARTICLE_SIZE, 0), material, count);
    mesh.frustumCulled = false;
    mesh.visible = false;
    // атрибут цвета экземпляров создаётся здесь один раз
    for (let i = 0; i < count; i++) mesh.setColorAt(i, tint.setScalar(0));

    const waveMaterial = new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      // волна в плоскости кольца, о которое ударились: без теста глубины кольцо её не закроет
      depthTest: false,
    });
    waveMaterial.color = colors.danger;
    const wave = new Mesh(
      new RingGeometry(SHOCKWAVE_RING_INNER, 1, SHOCKWAVE_SEGMENTS),
      waveMaterial,
    );
    wave.frustumCulled = false;
    wave.visible = false;
    return { mesh, wave };
  }, [count, colors]);

  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      wave.geometry.dispose();
      wave.material.dispose();
    },
    [mesh, wave],
  );

  useEffect(
    () =>
      feedbackBus.on((f) => {
        const p = pending.current;
        if (f === 'near-miss') p.near++;
        else if (f === 'flip-through') p.flip++;
        else if (typeof f === 'object' && f.kind === 'hit') p.hit++;
      }),
    [],
  );

  // время последней вспышки near-miss (с)
  const lastNear = useRef(-Infinity);

  useFrame(({ clock }, delta) => {
    const s = state;
    const p = pending.current;

    if (p.near + p.flip + p.hit > 0) {
      playerPosition(world.current.player, pos);
      // зимой искры — разноцветное конфетти; осколки удара остаются цвета опасности
      const confetti = winter.value > 0.5;
      // несколько near-miss подряд дают одну вспышку, и не чаще FLASH_MIN_INTERVAL
      if (p.near > 0 && flashAllowed(lastNear.current, clock.elapsedTime)) {
        lastNear.current = clock.elapsedTime;
        burst(s, ACCENT, NEAR_MISS_SPARKS, NEAR_MISS_SPARK_SPEED, confetti);
      }
      p.near = 0;
      for (; p.flip > 0; p.flip--) {
        // ровное кольцо в плоскости сечения трубы
        for (let k = 0; k < FLIP_SPARKS; k++) {
          const a = (k / FLIP_SPARKS) * Math.PI * 2;
          spawn(
            s,
            GATE,
            FLIP_SPARK_SPEED * Math.cos(a),
            FLIP_SPARK_SPEED * Math.sin(a),
            0,
            confetti,
          );
        }
      }
      if (p.hit > 0) {
        p.hit = 0;
        burst(s, DANGER, HIT_SHARDS, HIT_SHARD_SPEED);
        sinceHit.current = 0;
        hitStop.current = HIT_STOP_TIME;
        wave.position.set(pos.x, pos.y, 0);
      }
    }

    // в стоп-кадре время частиц и волны стоит
    const step = hitStop.current > 0 ? 0 : delta;
    hitStop.current = Math.max(0, hitStop.current - delta);

    let alive = 0;
    for (let i = 0; i < count; i++) {
      const life = s.life[i]!;
      const age = Math.min(life, s.age[i]! + step);
      s.age[i] = age;
      // аддитивное смешивание: погасить — значит затемнить цвет
      const fade = 1 - age / life;
      if (fade > 0) alive++;
      s.px[i] = s.px[i]! + s.vx[i]! * step;
      s.py[i] = s.py[i]! + s.vy[i]! * step;
      s.pz[i] = s.pz[i]! + s.vz[i]! * step;
      dummy.position.set(s.px[i]!, s.py[i]!, s.pz[i]!);
      dummy.scale.setScalar(fade);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tint.copy(s.palette[s.tone[i]!]!).multiplyScalar(fade));
    }
    // без живых частиц меш не рисуется и не тратит draw call
    mesh.visible = alive > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    sinceHit.current += step;
    const k = sinceHit.current / SHOCKWAVE_TIME;
    wave.visible = k < 1;
    if (wave.visible) {
      // быстрый старт и плавное торможение
      wave.scale.setScalar(SHOCKWAVE_RADIUS * (1 - (1 - k) * (1 - k)));
      wave.material.opacity = SHOCKWAVE_OPACITY * (1 - k);
    }
  });

  return (
    <>
      <primitive object={mesh} />
      <primitive object={wave} />
    </>
  );
}
