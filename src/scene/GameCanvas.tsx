// Корневой Canvas react-three-fiber, подключение сцены и игрового цикла.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Fragment,
  lazy,
  Profiler,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import type { Group } from 'three';
import { audio } from '../audio';
import { CAMERA_FOV, MAX_FRAME_DT } from '../game/constants';
import { createBot, stepBot, type BotState } from '../game/bot';
import { stepFlipBuffer } from '../game/inputBuffer';
import { isSimActive, stepPause } from '../game/pause';
import { canFlip } from '../game/player';
import {
  canRestart,
  createRun,
  runScore,
  startRun,
  stepRun,
  type RunState,
  type RunStatus,
} from '../game/run';
import type { Feedback } from '../game/scoring';
import { useGame, type GameSnapshot } from '../game/store';
import { speedRatio, type WorldState } from '../game/world';
import { bindInput, readInput, readPress } from '../input';
import { feedbackBus } from '../platform/bus';
import { prefersReducedMotion } from '../platform/device';
import {
  explicitQuality,
  settingsFor,
  type QualityLevel,
  type QualitySettings,
} from '../platform/quality';
import { AutoQuality } from './AutoQuality';
import { createStorage } from '../platform/storage';
import { countCommit, isBench } from '../platform/bench';
import { BENCH_SEED, BenchPanel, BenchProbe, type BenchEls } from './Bench';
import { CameraRig } from './CameraRig';
import type { DebugEls } from './Debug';
import { Effects } from './Effects';
import { Mines } from './Mines';
import { Particles } from './Particles';
import { createPaletteController, type PaletteColors } from './paletteController';
import { live } from '../ui/live';
import { useSettings } from '../ui/settingsStore';
import { useTheme } from '../ui/theme';
import { ICE, THEMES } from './palettes';
import { Snow } from './Snow';
import { Player } from './Player';
import { Rings } from './Rings';
import { SpeedLines } from './SpeedLines';
import { Trail } from './Trail';
import { Tunnel } from './Tunnel';
import { ZoneWave } from './ZoneWave';

export type WorldRef = MutableRefObject<WorldState>;
export type RunRef = MutableRefObject<RunState>;

/** Бот вместо человека (null — играет человек) */
export interface SimState {
  bot: BotState | null;
}
export type SimRef = MutableRefObject<SimState>;

const storage = createStorage();

const themeColor = document.querySelector('meta[name="theme-color"]');

/** Цвета палитры в CSS-переменные интерфейса и цвет панели браузера; только во время перехода палитры */
function setCssColors(colors: PaletteColors): void {
  const style = document.documentElement.style;
  const bg = '#' + colors.bg.getHexString();
  style.setProperty('--accent', '#' + colors.accent.getHexString());
  style.setProperty('--danger', '#' + colors.danger.getHexString());
  style.setProperty('--bg', bg);
  themeColor?.setAttribute('content', bg);
}

/** Потеря и восстановление WebGL-контекста: пауза и сообщение, после возврата — отсчёт.
 *  Ресурсы после восстановления three.js загружает в GPU заново сам */
function ContextGuard() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    const onLost = (e: Event) => {
      // без preventDefault браузер не попытается вернуть контекст
      e.preventDefault();
      useGame.getState().setContextLost(true);
    };
    const onRestored = () => useGame.getState().setContextLost(false);
    el.addEventListener('webglcontextlost', onLost);
    el.addEventListener('webglcontextrestored', onRestored);
    return () => {
      el.removeEventListener('webglcontextlost', onLost);
      el.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [gl]);
  return null;
}

const NO_FEEDBACK: readonly Feedback[] = [];

/**
 * Держит забег в ref и шагает его каждый кадр, не вызывая перерисовку React.
 * world — зеркало run.world для компонентов, которым нужен только мир.
 */
// панель ?debug грузится отдельным чанком только по запросу и не утяжеляет основной бандл
const DebugProbe = lazy(() => import('./Debug').then((m) => ({ default: m.DebugProbe })));
const DebugPanel = lazy(() => import('./Debug').then((m) => ({ default: m.DebugPanel })));

export function useSimulation(bench = false): { run: RunRef; world: WorldRef; sim: SimRef } {
  // seed забега задаёт сцена: логика сама случайность не берёт.
  // В ?bench забег сразу идёт, бессмертен и с фиксированным seed, играет бот
  const run = useRef(
    bench ? { ...startRun(createRun(BENCH_SEED)), immortal: true } : createRun(Date.now()),
  );
  const world = useRef(run.current.world);
  const sim = useRef<SimState>({ bot: bench ? createBot() : null });
  const flipBuffer = useRef(0);
  const snapshot = useRef<GameSnapshot>({ status: 'ready', score: 0, combo: 0 });

  useEffect(() => {
    useGame.getState().setBest(storage.loadBest());
    // стор сам решает при смерти, побит ли рекорд; здесь только сохранение
    return useGame.subscribe((s, prev) => {
      if (s.newBest && !prev.newBest) storage.saveBest(s.best);
    });
  }, []);

  // приоритет -1: шаг мира раньше остальных подписчиков кадра, авторендер при этом сохраняется
  useFrame((_, delta) => {
    const dt = Math.min(delta, MAX_FRAME_DT);
    // ввод читается каждый кадр, чтобы нажатие старта не превратилось в прыжок позже
    const input = readInput();
    const game = useGame.getState();
    // пока открыты настройки, нажатия не запускают забег; кнопка «Ещё раз» работает как нажатие
    // без графики забег тоже не стартует
    const press =
      (readPress() && !useSettings.getState().open && !game.contextLost) ||
      game.command === 'restart';
    if (game.command) useGame.setState({ command: null });
    const s = sim.current;
    let r = run.current;
    let feedback = NO_FEEDBACK;
    if (game.command === 'menu') {
      r = createRun(Date.now());
      flipBuffer.current = 0;
    } else if (!isSimActive(game.pause)) {
      // пауза и отсчёт: мир стоит, прочитанный выше ввод выбрасывается
      if (game.pause.mode === 'resuming') useGame.setState({ pause: stepPause(game.pause, dt) });
    } else if (press && (r.status === 'ready' || canRestart(r))) {
      // в кадре старта мир не шагает: та же клавиша не должна стать прыжком
      r = startRun(r.status === 'ready' ? r : createRun(Date.now()));
      flipBuffer.current = 0;
      if (s.bot) s.bot = createBot();
    } else if (r.status === 'running') {
      const buffered = stepFlipBuffer(flipBuffer.current, input.flip, canFlip(r.world.player), dt);
      flipBuffer.current = buffered.buffer;
      input.flip = buffered.flip;
      if (s.bot) {
        input.axis = stepBot(s.bot, r.world);
        input.flip = false;
      }
      const step = stepRun(r, input, dt);
      r = step.run;
      feedback = step.feedback;
    } else {
      r = stepRun(r, input, dt).run;
    }
    run.current = r;
    world.current = r.world;
    live.run = r;
    // после записи run: подписчики (нота near-miss) читают уже обновлённый combo
    for (const f of feedback) feedbackBus.emit(f);

    const snap = snapshot.current;
    snap.status = r.status;
    snap.score = runScore(r);
    snap.combo = r.combo;
    useGame.getState().sync(snap);
  }, -1);
  return { run, world, sim };
}

function Scene({
  debugEls,
  benchEls,
  settings,
  level,
  onQualityDrop,
}: {
  debugEls: MutableRefObject<DebugEls> | null;
  benchEls: MutableRefObject<BenchEls> | null;
  settings: QualitySettings;
  level: QualityLevel;
  /** Автокачество включено: колбэк понижения уровня */
  onQualityDrop: ((level: QualityLevel) => void) | null;
}) {
  const { run, world, sim } = useSimulation(benchEls !== null);

  // мир вращается вокруг игрока, чтобы тот всегда был внизу экрана
  const rotor = useRef<Group>(null);
  const palette = useMemo(
    () => createPaletteController(useTheme.getState().theme, setCssColors),
    [],
  );
  useFrame((_, delta) => {
    if (rotor.current) rotor.current.rotation.z = -world.current.player.angle;
    // zoneIndex забега, а не только событие 'zone': при рестарте события нет, а цвет должен вернуться
    // тема читается из стора без подписки: смена темы не перерисовывает сцену
    const theme = useTheme.getState().theme;
    palette.update(theme, run.current.zoneIndex % THEMES[theme]!.zones.length, delta);
  });
  const { colors, winter } = palette;

  // звук: события забега, старт музыки, прыжок и приземление по смене player.flip
  useEffect(() => feedbackBus.on((f) => audio.feedback(f, run.current.combo)), [run]);
  // звук молчит на паузе и во время отсчёта, возвращается вместе с управлением
  useEffect(
    () =>
      useGame.subscribe((g, prev) => {
        if (g.pause.mode !== prev.pause.mode) audio.setPaused(g.pause.mode !== 'play');
      }),
    [],
  );
  const heard = useRef<{ status: RunStatus; flip: boolean }>({ status: 'ready', flip: false });
  useFrame(() => {
    const r = run.current;
    const p = r.world.player;
    const h = heard.current;
    const flip = p.flip !== null;
    if (r.status === 'running') {
      // забег стартует только по нажатию, поэтому контекст уже разблокирован жестом
      if (h.status !== 'running') audio.start(r.world.spawner.rngState);
      else if (flip && !h.flip) audio.flip();
      else if (!flip && h.flip) audio.land();
    } else if (r.status === 'ready' && h.status === 'running') {
      // выход в меню посреди забега
      audio.stop();
    }
    h.status = r.status;
    h.flip = flip;
    audio.update(speedRatio(r.world.speed), p.angularVelocity);
  });
  // настройка читается здесь, чтобы смена перерисовала сцену; сам флаг уже выставлен в bindSettings
  const reducedMotionSetting = useSettings((st) => st.settings.reducedMotion);
  // при reduced motion частиц вдвое меньше
  const particles = useMemo(
    () => (prefersReducedMotion() ? Math.floor(settings.particles / 2) : settings.particles),
    [settings, reducedMotionSetting],
  );

  return (
    <>
      {/* фон — тот же объект Color, что у материалов */}
      <primitive object={colors.bg} attach="background" />
      {/* смена анимации пересоздаёт визуальные компоненты: они читают её при создании.
          Смена качества сцену не пересоздаёт: пулы пересобираются по count, эффекты по флагам.
          Забег живёт в useSimulation выше и не сбрасывается */}
      <Fragment key={String(reducedMotionSetting)}>
        <CameraRig world={world} />
        <group ref={rotor}>
          <Tunnel world={world} colors={colors} winter={winter} />
          <SpeedLines world={world} colors={colors} count={settings.speedLines} />
          <Rings world={world} colors={colors} winter={winter} />
          <Mines world={world} colors={colors} winter={winter} />
          <Trail world={world} colors={colors} />
          <Player world={world} colors={colors} />
          <Particles world={world} colors={colors} winter={winter} count={particles} />
        </group>
        <Snow world={world} winter={winter} count={settings.snow} />
        <ZoneWave colors={colors} />
        <Effects world={world} settings={settings} />
      </Fragment>
      <ContextGuard />
      {debugEls && (
        <Suspense fallback={null}>
          <DebugProbe run={run} sim={sim} els={debugEls} />
        </Suspense>
      )}
      {benchEls && <BenchProbe els={benchEls} level={level} />}
      {onQualityDrop && <AutoQuality run={run} level={level} onDrop={onQualityDrop} />}
    </>
  );
}

export function GameCanvas() {
  const bench = useMemo(() => isBench(window.location.search), []);
  // оба зонда сбрасывают renderer.info, поэтому в ?bench панели отладки нет
  const debug = useMemo(
    () => !bench && new URLSearchParams(window.location.search).has('debug'),
    [bench],
  );
  const qualitySetting = useSettings((s) => s.settings.quality);
  // автоуровень за сессию только падает; явный выбор в настройках или ?quality= главнее
  // авто стартует с high: на low игра выглядит мылом, а слабое устройство автокачество понизит за пару секунд
  const [autoLevel, setAutoLevel] = useState<QualityLevel>('high');
  const explicit = useMemo(
    () => explicitQuality(window.location.search, qualitySetting),
    [qualitySetting],
  );
  const level = explicit ?? autoLevel;
  const settings = settingsFor(level);
  const debugEls = useRef<DebugEls>({ text: null, bot: null });
  const benchEls = useRef<BenchEls>({ text: null, copy: null });
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => (container.current ? bindInput(container.current) : undefined), []);
  useEffect(() => audio.bind(), []);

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
      // долгое нажатие на телефоне не открывает меню
      onContextMenu={(e) => e.preventDefault()}
    >
      <Canvas
        dpr={[1, settings.dprMax]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: CAMERA_FOV }}
      >
        {/* коммиты React внутри сцены: во время забега их не должно быть вовсе */}
        <Profiler id="scene" onRender={countCommit}>
          <Scene
            debugEls={debug ? debugEls : null}
            benchEls={bench ? benchEls : null}
            settings={settings}
            level={level}
            onQualityDrop={explicit === null && !bench ? setAutoLevel : null}
          />
        </Profiler>
      </Canvas>
      {debug && (
        <Suspense fallback={null}>
          <DebugPanel els={debugEls} />
        </Suspense>
      )}
      {bench && <BenchPanel els={benchEls} />}
    </div>
  );
}
