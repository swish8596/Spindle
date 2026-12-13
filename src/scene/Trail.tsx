// След игрока: лента из TRAIL_SAMPLES сэмплов, один меш, сужается и гаснет к хвосту.
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  MeshBasicMaterial,
} from 'three';
import { TRAIL_SAMPLES, TRAIL_WIDTH } from '../game/constants';
import { playerPosition } from '../game/player';
import type { WorldRef } from './GameCanvas';
import type { PaletteColors } from './paletteController';

const N = TRAIL_SAMPLES;
const pos = { x: 0, y: 0 };

export function Trail({ world, colors }: { world: WorldRef; colors: PaletteColors }) {
  // кольцевой буфер сэмплов: центр и боковой вектор (касательная к стенке)
  const ring = useMemo(
    () => ({
      cx: new Float32Array(N),
      cy: new Float32Array(N),
      cz: new Float32Array(N),
      sx: new Float32Array(N),
      sy: new Float32Array(N),
    }),
    [],
  );
  const head = useRef(-1);

  // вершины упорядочены по возрасту сэмпла, поэтому индексы и затухание постоянны;
  // в вершинах только яркость, цвет даёт материал
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const position = new BufferAttribute(new Float32Array(N * 2 * 3), 3);
    const color = new Float32Array(N * 2 * 3);
    const index: number[] = [];
    for (let i = 0; i < N; i++) {
      const fade = 1 - i / (N - 1);
      color.fill(fade, i * 6, i * 6 + 6);
      if (i < N - 1) {
        const a = i * 2;
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    g.setAttribute('position', position);
    g.setAttribute('color', new BufferAttribute(color, 3));
    g.setIndex(index);
    return g;
  }, []);
  const material = useMemo(() => {
    const m = new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      // прозрачный двусторонний материал three рисует в два прохода; аддитивному смешиванию порядок не важен
      forceSinglePass: true,
    });
    // ссылка на общий цвет, а не копия: смена палитры видна сразу
    m.color = colors.accent;
    return m;
  }, [colors]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const w = world.current;
    const { cx, cy, cz, sx, sy } = ring;
    playerPosition(w.player, pos);
    const side = w.player.angle;

    if (head.current < 0) {
      // первый кадр: все сэмплы в игроке, след вырастет сам
      cx.fill(pos.x);
      cy.fill(pos.y);
      cz.fill(0);
      sx.fill(Math.cos(side));
      sy.fill(Math.sin(side));
      head.current = 0;
    }

    // старые сэмплы уезжают к камере вместе с миром
    const shift = w.speed * delta;
    for (let i = 0; i < N; i++) cz[i] = cz[i]! + shift;

    const h = (head.current + 1) % N;
    head.current = h;
    cx[h] = pos.x;
    cy[h] = pos.y;
    cz[h] = 0;
    sx[h] = Math.cos(side);
    sy[h] = Math.sin(side);

    const arr = geometry.attributes.position!.array as Float32Array;
    for (let i = 0; i < N; i++) {
      const s = (h - i + N) % N;
      const half = (TRAIL_WIDTH / 2) * (1 - i / (N - 1));
      const o = i * 6;
      arr[o] = cx[s]! - sx[s]! * half;
      arr[o + 1] = cy[s]! - sy[s]! * half;
      arr[o + 2] = cz[s]!;
      arr[o + 3] = cx[s]! + sx[s]! * half;
      arr[o + 4] = cy[s]! + sy[s]! * half;
      arr[o + 5] = cz[s]!;
    }
    geometry.attributes.position!.needsUpdate = true;
  });

  return (
    <mesh geometry={geometry} material={material} frustumCulled={false} />
  );
}
