# Spindle

## Концепция

Spindle — раннер внутри бесконечной трубы. Игрок бежит по внутренней стенке (радиус трубы 6 ед.). Весь мир вращается вокруг игрока, поэтому игрок всегда визуально внизу экрана. Вместо полос — непрерывный угол 0..2π. Игрок вращается вокруг оси трубы с инерцией и может перелететь через центр на противоположную стену (прыжок 0.38 с). Препятствия: кольца с разрывом, мины в центре, вращающиеся врата. Награда — комбо за near miss (проход близко к краю разрыва). Внешних ассетов нет: вся графика кодом, весь звук через Web Audio.

## Стек

- Vite + React 18 + TypeScript (strict, noUncheckedIndexedAccess, noUnusedLocals, noUnusedParameters)
- three, @react-three/fiber 8, @react-three/drei 9, @react-three/postprocessing 2, postprocessing
- zustand — состояние
- vitest — тесты; eslint + typescript-eslint; prettier

## Структура папок

```
src/
  main.tsx, App.tsx   точка входа и корневой компонент
  game/               чистая игровая логика (угол, игрок, столкновения, спавн, сложность, очки, rng) + store.ts
    inputBuffer.ts    буфер нажатия прыжка (FLIP_BUFFER_TIME)
    difficulty.ts     difficultyAt, speedAt, zoneAt, timeToReach: сложность, скорость и зоны по дистанции
    spawner.ts        честный генератор колец, мин и врат: проём всегда достижим из предыдущего
    bot.ts            программный игрок: задержка реакции, режимы прыжков none | steer+flip | flip-only, разброс нажатия (тест проходимости, ?debug, симуляция баланса)
    math.ts           clamp, lerp
    scoring.ts        очки: multiplier, applyRingPass, totalScore, тип Feedback
    run.ts            состояние забега ready → running → dead: createRun, startRun, stepRun, canRestart, runScore; счётчики bestComboInRun, nearMisses, flipThroughs; immortal только для ?bench
    pause.ts          пауза play → paused → resuming (отсчёт RESUME_COUNTDOWN) → play: pause, requestResume, stepPause, isSimActive
    store.ts          zustand-стор интерфейса: status, score, combo, multiplier, best, newBest, pause, contextLost и команды циклу (command: 'menu' | 'restart')
    camera.ts         fovForAspect: базовый FOV под соотношение сторон, в портрете шире (до CAMERA_PORTRAIT_FOV_MAX)
    flash.ts          flashAllowed(lastTime, now): вспышки не чаще FLASH_MIN_INTERVAL
  scene/              3D-сцена на react-three-fiber (труба, камера, игрок, препятствия, эффекты, палитры)
    Player.tsx        веретено игрока внутри вращающейся группы
    Trail.tsx         след-лента игрока (кольцевой буфер сэмплов)
    Rings.tsx         кольца и врата одним InstancedMesh, проём вырезается шейдером; в проёме у краёв точки цвета игрока отмечают полосу near-miss
    Mines.tsx         мины одним InstancedMesh: тело и каркасная оболочка в общей геометрии
    wire.ts           каркас в шейдере по барицентрическим координатам (игрок, мины)
    palettes.ts       палитры (bg, wall, accent, danger, gate) и темы THEMES: Классика (Ice, Ember, Moss, Void, по умолчанию), Новый год, Синтвейв — по палитре на зону; hexToRgb, mixPalette, contrastRatio, themeIndexById без three
    paletteController.ts  общий набор Color текущей палитры: uniforms всех материалов и фон ссылаются на него, смена за PALETTE_TRANSITION_TIME по оттенку (lerpColorHsl), без серого посередине
    Effects.tsx       EffectComposer: Bloom, Vignette, ChromaticAberration по скорости и всплеск при ударе
    SpeedLines.tsx    скоростные линии у стен одним InstancedMesh
    ZoneWave.tsx      светящаяся волна по трубе при смене зоны
    Particles.tsx     частицы near-miss, flip-through, hit и ударная волна; один InstancedMesh на пул
    pool.ts           кольцевой пул индексов: acquire отдаёт самый старый слот, размер не растёт
    festive.ts        GLSL огоньков гирлянды (цвет, мерцание, круг) для туннеля и колец
    Snow.tsx          снегопад зимней темы: Points, один draw call
    AutoQuality.tsx   автокачество: окна по AUTO_QUALITY_WINDOW с забега, nextQuality, колбэк понижения
    Bench.tsx         ?bench: BenchProbe собирает FrameStats и renderer.info, BenchPanel показывает итог и копирует его
    Debug.tsx         ?debug: FPS, draw calls, мир, звук, память GPU, коммиты React и слушатели, кнопка бота; грузится через React.lazy только при ?debug
  input/              ввод
    index.ts          bindInput(el) и readInput(): слияние клавиатуры и тача
    keyboard.ts       стрелки, A/D, прыжок на пробел, ArrowUp, W; M, Esc, Tab и модификаторы не считаются нажатием старта
    touch.ts          Pointer Events: палец тянет ось, свайп вверх или второй палец — прыжок; touchSettings.sensitivity из настроек; touchstart и touchmove отменяются, иначе iOS показывает лупу
    gestures.ts       чистые функции жестов: touchAxis, isFlipSwipe
  audio/              Web Audio без файлов: все числа в constants.ts
    index.ts          единственный движок audio = createAudioEngine()
    theory.ts         чистая музыкальная математика: noteFrequency, scaleNote, ZONE_ROOTS, tempoFromSpeed, comboNote, cutoffForSpeed, scheduleBeats
    engine.ts         ленивый AudioContext после жеста, шины music/sfx → master → компрессор, голоса (voice, лимит MAX_VOICES), setVolume/setMuted из настроек, setPaused, stop, заглушка без Web Audio
    music.ts          дрон корня зоны через lowpass, пульс восьмыми (кик, хэт, арпеджио на createRng), риз на смене зоны, закрытие фильтра на смерти
    sfx.ts            эффекты на Feedback, прыжок и приземление, ветер с панорамой по angularVelocity
  ui/                 интерфейс на DOM и CSS поверх Canvas, корень #ui в App.tsx
    ui.css            все стили интерфейса; цвета палитры в --accent, --danger, --bg, приглушённые подписи --muted
    constants.ts      тайминги интерфейса (мс): задержка экрана смерти, набор счёта, баннер, попапы, aria-live
    strings.ts        словари ru и en, t(key, lang, vars), resolveLang, formatShareText
    settingsStore.ts  zustand-стор настроек (useSettings, open), bindSettings применяет их к звуку, тачу, анимации и языку, M — звук; useLang, useT
    live.ts           ссылка на текущий RunState для DOM-обновлений в requestAnimationFrame (пишет только useSimulation)
    useDialog.ts      модальное окно: фокус внутрь (data-autofocus), ловушка Tab, Esc, возврат фокуса
    StartScreen.tsx   название, подсказки управления по устройству, рекорд, кнопка настроек
    Hud.tsx           дистанция, счёт, рекорд (побитый растёт вместе со счётом, подпись NEW BEST), множитель и точки комбо, кольцо перезарядки прыжка
    Popups.tsx        пул всплывающих текстов NEAR MISS, FLIP, COMBO LOST и баннер зоны
    LiveRegion.tsx    скрытая aria-live область со счётом и зонами
    GameOver.tsx      экран смерти в нижней части: счёт, рекорд, статистика, «Ещё раз», копирование результата
    Pause.tsx         кнопка паузы, панель паузы, отсчёт; пауза по Esc, P, кнопке, blur и скрытию вкладки
    Settings.tsx      окно настроек и SettingsButton
    theme.ts          zustand-стор выбранной темы, запоминается в localStorage (spindle:theme)
    ThemePicker.tsx   кнопки выбора темы в окне настроек
    ContextLost.tsx   сообщение при потере WebGL-контекста и экран NoWebGL, если WebGL 2 нет
    ErrorBoundary.tsx глобальный перехват ошибок React: экран «Что-то пошло не так» и перезапуск
  platform/           localStorage, качество графики, определение устройства
    quality.ts        уровни high | medium | low: explicitQuality(search, setting) — ?quality важнее настройки, null — авто; nextQuality(current, sample) — только вниз; settingsFor(level) → dprMax, bloom, vignette, chroma, particles, speedLines, snow
    perf.ts           FrameStats: кольцевой буфер длительностей кадров, p50, p5Fps, avgFps, droppedRatio без аллокаций
    bench.ts          ?bench: константы замера, счётчики коммитов React и слушателей (?bench и ?debug), heapMb
    mobile.ts         bindMobile: Wake Lock на время забега, вибрация vibrationFor на near-miss и удар
    device.ts         prefersReducedMotion (система или настройка игрока), isTouchDevice, hasWebGL2
    settings.ts       Settings { volume, muted, quality, reducedMotion, touchSensitivity, language }, validateSettings никогда не бросает, loadSettings переносит старый spindle:audio
    storage.ts        createStorage(backend): loadBest/saveBest по ключу spindle:best, loadTheme/saveTheme по spindle:theme, loadSettings/saveSettings по spindle:settings, loadAudio только для переноса старого spindle:audio, ошибки хранилища глушатся
    bus.ts            типизированная шина on/off/emit; feedbackBus раздаёт Feedback звуку, частицам и UI
scripts/icons.mjs     генератор public/favicon.svg, icon-192.png, icon-512.png на чистом Node (node scripts/icons.mjs)
scripts/balance.ts    симуляция баланса: боты 0.08/0.15/0.30 с × режимы прыжков, 200 seed по 120 с, таблицы по ботам и зонам; запуск npm run balance (там же бот без задержки на 200 seed по 3000 колец)
tests/                тесты vitest
public/               favicon.svg, icon-192.png, icon-512.png (генерирует scripts/icons.mjs), manifest.webmanifest; og.png — кадр игры 1200×630 (как переснять: docs/og-todo.md)
.github/workflows/ci.yml  CI на pull request: lint, typecheck, test, build на Node 24
README.md             описание, управление, запуск, деплой; места под скриншоты помечены <!-- СКРИНШОТ -->
docs/perf-log.md      журнал замеров: дата, окружение, FPS p50 и p5, draw calls, треугольники, память до и после
docs/playtest-log.md  журнал плейтестов владельца: устройство, управление, время, причина смерти, ощущение
docs/known-issues.md  то, что нельзя поправить числом в константах: что видно, почему, что сделать
docs/og-todo.md       как переснять public/og.png 1200×630
```

## Правила

- Вся игровая логика живёт в `src/game/` как чистые функции. Файлы в `src/game/` (кроме `store.ts`) не импортируют three, react и zustand.
- Комментарии в коде на русском, идентификаторы и названия файлов на английском.
- Все числа баланса только в `src/game/constants.ts`, никаких магических чисел в компонентах.
- Каждая новая функция логики покрывается тестами в `tests/`.
- В `useFrame` нет `new`, объектов и массивов-литералов: переиспользовать заготовки, для повторяющихся объектов InstancedMesh и пулы. Чистая логика `src/game/` иммутабельна и создаёт мелкие объекты в шаге; это измерено (perf-log) и не переделывается без замера, который покажет просадку.
- Производительность: сначала замер (`?bench` на production-сборке), потом оптимизация, потом повторный замер; каждый пункт записывается в docs/perf-log.md (что нашёл, что изменил, результат). Оптимизировать только то, что видно в замерах.
- Не добавлять внешние ассеты (модели, текстуры, аудиофайлы, шрифты с CDN) и новые зависимости без согласия владельца.
- Углы и координаты: ось трубы — Z, камера смотрит к -Z, игровое «z впереди» — это Three-координата -z. Угол 0 — дно трубы (0, -R), положительный угол — вправо по взгляду камеры; точка на стенке `wallPosition(a, R)` = (R·sin a, -R·cos a). Игрок всегда внизу экрана: вращается мир (группа трубы и препятствий, rotation.z = -player.angle), а не камера и не игрок.
- Состояние мира живёт в ref и обновляется в `useFrame`, оно не должно вызывать перерисовку React. Сцена без постобработки — не больше 5 draw calls (без частиц и волн), всего на high — не больше 25 (сейчас 17–20). Счётчик в ?debug суммирует все проходы кадра.
- Очки: счёт = floor(дистанция) + floor(бонус). Кольцо в полёте (airborne) — flip-through: combo + 1, FLIP_THROUGH_POINTS × множитель. margin < NEAR_MISS_MARGIN — near-miss: combo + 1, RING_BASE_POINTS × множитель. margin < COMBO_KEEP_MARGIN — safe-pass, combo не меняется. Иначе combo = 0 и RING_BASE_POINTS без множителя (combo-break, если combo был больше 0). Множитель = 1 + combo · COMBO_STEP от уже обновлённого combo, combo не выше COMBO_MAX. Удар в кадре отменяет очки за все остальные события этого кадра.
- Зоны: каждые ZONE_LENGTH единиц новая зона, `zoneAt` даёт index, tier = min(index, MAX_TIER), paletteIndex = index % 4 и имя из ZONE_NAMES. Тир 0 — только кольца; тир 1 — мины в связке с кольцом (на его z); тир 2 — ещё врата и одиночные мины ровно посередине между кольцами; тир 3 и дальше — те же правила с большими вероятностями (`*_BY_TIER`). Тир каждого препятствия считается по его собственной дистанции.
- Врата: кольцо с gapSpin, плановый центр проёма в момент пересечения берётся из обычной честной генерации, начальный центр = plannedCenter − gapSpin · timeToReach(distance, ringDistance). Честность проверяется по плановым центрам, у врат безопасная полуширина меньше на GATE_FAIRNESS_PADDING. Мины опасны только в полёте, поэтому игрок без прыжков проходит всё. Траектория прыжка — `flipEase` (смесь линейной и smoothstep), окна FLIP_WALL_SAFE_* и FLIP_MINE_DANGER_* подобраны по положению игрока на этой кривой: меняя кривую, пересчитать окна (тест в player.test.ts). Мин одновременно не больше MAX_MINES_ALIVE.
- Feedback: строки для проходов колец (`near-miss`, `flip-through`, `safe-pass`, `combo-break`) и объекты `{ kind: 'hit', cause: 'ring' | 'mine' }`, `{ kind: 'zone', index, name }` при смене зоны.
- Игровой цикл: `useSimulation` держит RunState в ref, шлёт Feedback в `feedbackBus` и вызывает `useGame.sync`, который обновляет стор только при смене целой части счёта, combo или статуса. Рекорд определяет стор в момент смерти, сцена только сохраняет его. Seed (`Date.now()`) задаёт сцена, в `src/game/` его нет.
- Цвета: материалы не создают свои Color, а берут объекты из PaletteController (uniform `{ value: colors.accent }` или `material.color = colors.accent`). Палитра следует за темой из `useTheme` и `run.zoneIndex % 4`, поэтому при рестарте возвращается к первой зоне темы. Новая тема — запись в THEMES с 4 палитрами; тесты контраста проверяют все темы. Тема с `winter: true` включает зимний декор: контроллер плавно ведёт общий uniform `winter` 0..1, шейдеры по нему рисуют гирлянды на стенах, кольца-леденцы с огоньками, мины-ёлочные шары; при нём же идут снегопад и конфетти из искр. Огоньки мерцают медленнее 3 Гц, при reduced motion горят ровно, снега нет. Контраст accent и danger к bg и danger к wall (мины видны на фоне стен) по WCAG не меньше 4.5.
- Интерфейс: только DOM и CSS из `src/ui/ui.css`, без UI-библиотек и внешних шрифтов, шрифт ui-monospace, цифры tabular-nums. Корень `#ui` с pointer-events: none, события получают только кнопки, поля и панели; игровое управление интерфейс не перекрывает. Отступы через env(safe-area-inset-*), размеры шрифтов через clamp(), раскладка от 320 px. Все тексты через `t()` из strings.ts, у ru и en одинаковые ключи. Числа интерфейса — в `src/ui/constants.ts`.
- DOM-обновления: часто меняющиеся значения (дистанция, счёт в HUD, кольцо перезарядки, набор счёта) пишутся через textContent и style.setProperty в requestAnimationFrame из `live.run`, а не через setState; пишется только изменившееся. Всплывающие тексты — пул из POPUP_POOL элементов, анимация перезапускается сменой класса. Цвета палитры попадают в CSS через колбэк PaletteController только во время перехода.
- Пауза: машина в `game/pause.ts`, состояние в сторе. Пока `isSimActive` ложно, мир не шагает, а прочитанный ввод выбрасывается; во время отсчёта звук молчит (`audio.setPaused`). Интерфейс управляет циклом только через стор: pauseGame, resumeGame, exitToMenu, restart.
- Настройки: единственный источник — `useSettings`, каждое изменение проходит validateSettings, сохраняется в spindle:settings и применяется без перезагрузки через bindSettings. Смена анимации пересоздаёт визуальные компоненты сцены по key, смена качества — нет (см. «Качество»); забег в useSimulation не сбрасывается. Пока окно настроек открыто, нажатия не запускают забег.
- Доступность: модальные окна через useDialog (role=dialog, aria-modal, фокус внутрь и обратно, Tab не выходит, Esc закрывает), видимое кольцо :focus-visible, aria-label у иконок. aria-live область обновляется не чаще LIVE_REGION_INTERVAL_MS. Метка `data-reduced-motion` на `<html>` (система или настройка) оставляет в интерфейсе только плавное появление и исчезание. Состояния не передаются только цветом. Контраст текста, подписей, accent и danger к панели во всех палитрах не ниже 4.5 (tests/uiContrast.test.ts читает ui.css).
- Качество: всё, что зависит от мощности (dpr, постобработка, размер пулов), читается из `settingsFor`, а не из констант. Явный выбор в настройках или `?quality=` главнее автоматики. Авто стартует с high на любом устройстве (на low игра выглядит мылом, а игрок не ищет настройку) и за сессию только падает: `nextQuality` понижает на уровень, если за окно 3 с p5 FPS < 40 или просевших кадров > 15%, не чаще раза в 4 с, первые 2 с после старта и паузы не оцениваются. Смена уровня не пересоздаёт сцену: dpr меняет react-three-fiber, пулы пересобираются по count, EffectComposer — по флагам; `ComposerDisposer` освобождает буферы composer и материалы снятых проходов.
- Режимы: `?bench` — бессмертный забег с ботом на BENCH_SEED, 60 с замера после 2 с разогрева, без оверлеев; `?debug` — панель с FPS, draw calls, памятью GPU, коммитами React и слушателями.
- Мобильные: viewport-fit=cover и user-scalable=no, theme-color следует за bg палитры, без резинки, выделения и контекстного меню; зоны касания не меньше 44 px. Потеря WebGL-контекста ставит паузу с сообщением (продолжить нельзя), восстановление запускает отсчёт; без WebGL 2 — экран NoWebGL. Wake Lock держится, пока status = running, и берётся заново при возврате на вкладку. Вибрация 10 мс на near-miss и 40 мс на удар, при reduced motion выключена.
- Надёжность: каждый ресурс (геометрия, материал, текстура, рендер-таргет, слушатель, таймер) освобождается в cleanup; проверка — 10 забегов подряд в ?debug, geometries, textures и слушатели не растут. Ошибки React ловит ErrorBoundary.
- Безопасность для глаз: никаких полноэкранных вспышек ярче 25% и чаще 3 раз в секунду. Вспышка near-miss не чаще `flashAllowed` (раз в 0.25 с), несколько near-miss в кадре дают одну. При prefers-reduced-motion нет тряски, всплесков FOV, хроматической аберрации и волн зон, скоростные линии стоят и тусклы, частиц вдвое меньше.
- Туннель берёт uBeat = (1 − audio.getBeatPhase())³ · BEAT_PULSE каждый кадр; без музыки фаза 1, uBeat 0.
- Звук: только Web Audio, никаких аудиофайлов. AudioContext создаётся только в обработчике жеста (keydown/pointerdown на window, capture), музыка стартует на startRun. Цепочка: musicBus и sfxBus → master → DynamicsCompressor → destination. Сцена подписывает `audio.feedback(f, combo)` на feedbackBus (feedback рассылается после записи run.current, чтобы combo был свежим), а прыжок и приземление звук замечает сам по смене `player.flip`. `audio.update(speedRatio, angularVelocity)` в кадре меняет параметры только через setTargetAtTime и не создаёт нод; новые ноды появляются лишь на события и в планировщике долей (setInterval, lookahead). Каждый звук — голос `core.voice` с fade FADE на входе и выходе, по onended все его ноды отключаются; голосов не больше MAX_VOICES, low-приоритет пропускается раньше. Пока контекст не running (mute, скрытая вкладка), голоса не создаются. Любая ошибка звука глушится: без AudioContext движок — заглушка с теми же методами.
- После каждой задачи запускать lint, typecheck, test, build и чинить всё, что упало.
- Баланс: числа меняются только по таблице `npm run balance` (старая и новая рядом), тесты спавнера на честность и тест бота на 3000 колец (5 seed в npm test, 200 seed в npm run balance) остаются зелёными. Ощущения, которые не правятся числом, — в docs/known-issues.md.
- Деплой: Vercel без конфигурации (build `npm run build`, output `dist`, сайт с корня, поэтому `base` в vite.config.ts не задаётся). Pull request проходит CI (.github/workflows/ci.yml). Отладочный код (?debug) подключается только динамическим import, в основной бандл не попадает. Размер сборки после заметных изменений записывается в docs/perf-log.md; если основной JS больше 700 кБ gzip — разделять код (порог предупреждения Vite поднят под это правило в vite.config.ts). Иконки меняются через scripts/icons.mjs, а не руками. og:url, og:image и twitter:image в index.html указывают на настоящий адрес сайта.
- Визуальные изменения делать маленькими шагами, коммиты мелкие, сообщения на русском в формате «этап N: что сделано».

## Команды

```bash
npm run dev         # дев-сервер
npm run build       # tsc --noEmit && vite build
npm test            # vitest run
npm run test:watch  # vitest в режиме наблюдения
npm run lint        # eslint
npm run typecheck   # tsc --noEmit
npm run balance     # симуляция баланса и бот на 200 seed (vitest с BALANCE=1), печатает таблицы
```

## Порядок этапов

- [x] 0. Каркас проекта
- [x] 1. Ядро логики
- [x] 2. Тоннель и камера
- [x] 3. Игрок и управление
- [x] 4. Препятствия и спавнер
- [x] 5. Игровой цикл и очки
- [x] 6. Мины, врата и зоны
- [x] 7. Визуал
- [x] 8. Звук
- [x] 9. Интерфейс
- [x] 10. Мобильные и оптимизация
- [x] 11. Баланс и деплой
