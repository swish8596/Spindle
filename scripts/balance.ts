// Симуляция баланса: боты с разной реакцией и манерой прыжков проходят забеги по многим seed.
// Запуск: npm run balance (vitest с флагом BALANCE, см. tests/balance.test.ts).
import { createBot, stepBot, type BotFlipMode } from '../src/game/bot';
import { ZONE_LENGTH } from '../src/game/constants';
import { zoneAt } from '../src/game/difficulty';
import { createRun, startRun, stepRun } from '../src/game/run';
import { createSpawner, spawnAhead } from '../src/game/spawner';

export const SIM_DT = 1 / 60;
export const SIM_SEEDS = 200;
export const SIM_DURATION = 120;

/** Реакции ботов: быстрый, обычный, медленный игрок (с) */
export const SIM_REACTIONS = [0.08, 0.15, 0.3] as const;

/** Разброс момента нажатия прыжка в долях реакции: человек ошибается тем больше, чем медленнее */
export const SIM_JITTER_SHARE = 1 / 3;

export interface Variant {
  delay: number;
  flips: BotFlipMode;
}

export type DeathCause = 'ring' | 'gate' | 'mine';

export interface RunResult {
  distance: number;
  time: number;
  cause: DeathCause | null;
  bestCombo: number;
  /** Пройденные кольца всего, near-miss, в прыжке; все кольца первой зоны и пройденные из них */
  rings: number;
  nearMisses: number;
  flipThroughs: number;
  zone0Rings: number;
  zone0Passed: number;
  /** Прыжки, за которые пройдено больше одного кольца */
  multiRingFlips: number;
}

/** Сколько колец seed ставит ближе until: расстановка не зависит от игрока */
export function ringsBefore(seed: number, until: number): number {
  let spawner = createSpawner(seed);
  let count = 0;
  for (let distance = 0; spawner.nextSpawnDistance < until; distance += 50) {
    const r = spawnAhead(spawner, { distance, obstacles: [] });
    spawner = r.spawner;
    for (const o of r.obstacles) if (o.kind === 'ring' && o.z + distance < until) count++;
  }
  return count;
}

export function simulate(seed: number, v: Variant, duration = SIM_DURATION): RunResult {
  const bot = createBot({
    delay: v.delay,
    flips: v.flips,
    flipJitter: v.delay * SIM_JITTER_SHARE,
    seed,
  });
  let run = startRun(createRun(seed));
  let cause: DeathCause | null = null;
  let rings = 0;
  let zone0Passed = 0;
  let ringsThisFlip = 0;
  let multiRingFlips = 0;
  while (run.status === 'running' && run.world.time < duration) {
    const axis = stepBot(bot, run.world);
    const r = stepRun(run, { axis, flip: bot.flip }, SIM_DT);
    run = r.run;
    for (const f of r.feedback) {
      if (typeof f === 'string') {
        rings++;
        if (f === 'flip-through' && ++ringsThisFlip === 2) multiRingFlips++;
      } else if (f.kind === 'hit') {
        if (f.cause === 'mine') cause = 'mine';
        else {
          const crossed = run.world.obstacles.find(
            (o) => o.kind === 'ring' && o.prevZ > 0 && o.z <= 0,
          );
          cause = crossed?.kind === 'ring' && crossed.gapSpin !== 0 ? 'gate' : 'ring';
        }
      }
    }
    // кольцо на дистанции distance + z (z ≤ 0 у только что пересечённых)
    if (run.status === 'running')
      for (const o of run.world.obstacles)
        if (o.kind === 'ring' && o.prevZ > 0 && o.z <= 0 && run.world.distance + o.z < ZONE_LENGTH)
          zone0Passed++;
    if (!run.world.player.flip) ringsThisFlip = 0;
  }
  return {
    distance: run.world.distance,
    time: run.world.time,
    cause,
    bestCombo: run.bestComboInRun,
    rings,
    nearMisses: run.nearMisses,
    flipThroughs: run.flipThroughs,
    zone0Rings: ringsBefore(seed, ZONE_LENGTH),
    zone0Passed,
    multiRingFlips,
  };
}

export interface Summary {
  label: string;
  meanDistance: number;
  medianDistance: number;
  /** Доля доживших до конца симуляции */
  survived: number;
  /** Доля доживших до 30 с */
  survived30: number;
  deaths: Record<DeathCause, number>;
  meanBestCombo: number;
  nearMissShare: number;
  flipShare: number;
  zone0PassShare: number;
  multiRingFlips: number;
  /** По зонам: сколько забегов дошло и какая доля дошедших погибла в зоне */
  zones: { reached: number; diedShare: number }[];
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

export function summarize(label: string, results: RunResult[]): Summary {
  const n = results.length;
  const dead = results.filter((r) => r.cause !== null);
  const rings = results.reduce((a, r) => a + r.rings, 0);
  const maxZone = Math.max(...results.map((r) => zoneAt(r.distance).index));
  const zones = [];
  for (let z = 0; z <= maxZone; z++) {
    const reached = results.filter((r) => zoneAt(r.distance).index >= z).length;
    const died = dead.filter((r) => zoneAt(r.distance).index === z).length;
    zones.push({ reached, diedShare: reached ? died / reached : 0 });
  }
  const share = (c: DeathCause) =>
    dead.filter((r) => r.cause === c).length / Math.max(1, dead.length);
  const zone0Rings = results.reduce((a, r) => a + r.zone0Rings, 0);
  return {
    label,
    meanDistance: mean(results.map((r) => r.distance)),
    medianDistance: median(results.map((r) => r.distance)),
    survived: results.filter((r) => r.cause === null).length / n,
    survived30: results.filter((r) => r.cause === null || r.time >= 30).length / n,
    deaths: { ring: share('ring'), gate: share('gate'), mine: share('mine') },
    meanBestCombo: mean(results.map((r) => r.bestCombo)),
    nearMissShare: results.reduce((a, r) => a + r.nearMisses, 0) / Math.max(1, rings),
    flipShare: results.reduce((a, r) => a + r.flipThroughs, 0) / Math.max(1, rings),
    zone0PassShare: results.reduce((a, r) => a + r.zone0Passed, 0) / Math.max(1, zone0Rings),
    multiRingFlips: results.reduce((a, r) => a + r.multiRingFlips, 0),
    zones,
  };
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const pad = (s: string, w: number) => s.padStart(w);

/** Основная таблица: строка на вариант бота */
export function formatTable(rows: Summary[]): string {
  const head = [
    'бот',
    'дист ср',
    'дист мед',
    'жив 30с',
    'жив 120с',
    'смерть кольцо',
    'врата',
    'мина',
    'комбо ср',
    'near miss',
    'в прыжке',
    'зона 0 пройдено',
    'прыжок >1 кольца',
  ];
  const lines = rows.map((r) => [
    r.label,
    r.meanDistance.toFixed(0),
    r.medianDistance.toFixed(0),
    pct(r.survived30),
    pct(r.survived),
    pct(r.deaths.ring),
    pct(r.deaths.gate),
    pct(r.deaths.mine),
    r.meanBestCombo.toFixed(2),
    pct(r.nearMissShare),
    pct(r.flipShare),
    pct(r.zone0PassShare),
    String(r.multiRingFlips),
  ]);
  return markdown(head, lines);
}

/** Доля погибших среди дошедших до зоны; ⚠ — скачок больше чем вдвое и больше чем на 5 п. п. */
export function formatZones(rows: Summary[]): string {
  const maxZone = Math.max(...rows.map((r) => r.zones.length)) - 1;
  const head = ['бот', ...Array.from({ length: maxZone + 1 }, (_, z) => `зона ${z}`)];
  const lines = rows.map((r) => [
    r.label,
    ...Array.from({ length: maxZone + 1 }, (_, z) => {
      const cell = r.zones[z];
      if (!cell || cell.reached === 0) return '—';
      const prev = r.zones[z - 1];
      const jump =
        prev !== undefined &&
        cell.diedShare > 2 * prev.diedShare &&
        cell.diedShare - prev.diedShare > 0.05;
      return `${pct(cell.diedShare)} (${cell.reached})${jump ? ' ⚠' : ''}`;
    }),
  ]);
  return markdown(head, lines);
}

function markdown(head: string[], lines: string[][]): string {
  const widths = head.map((h, i) => Math.max(h.length, ...lines.map((l) => l[i]!.length)));
  const row = (cells: string[]) => `| ${cells.map((c, i) => pad(c, widths[i]!)).join(' | ')} |`;
  return [row(head), `|${widths.map((w) => '-'.repeat(w + 2)).join('|')}|`, ...lines.map(row)].join(
    '\n',
  );
}

export const VARIANTS: Variant[] = SIM_REACTIONS.flatMap((delay) =>
  (['none', 'steer+flip', 'flip-only'] as const).map((flips) => ({ delay, flips })),
);

export const variantLabel = (v: Variant) => `${v.delay.toFixed(2)} ${v.flips}`;

/** Прогоняет все варианты на seed 1..seeds и печатает обе таблицы */
export function runBalance(seeds = SIM_SEEDS, variants = VARIANTS): Summary[] {
  return variants.map((v) => {
    const results: RunResult[] = [];
    for (let seed = 1; seed <= seeds; seed++) results.push(simulate(seed, v));
    return summarize(variantLabel(v), results);
  });
}
