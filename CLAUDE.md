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
    bot.ts            программный игрок с задержкой реакции (тест проходимости и ?debug)
    math.ts           clamp, lerp
    scoring.ts        очки: multiplier, applyRingPass, totalScore, тип Feedback
    run.ts            состояние забега ready → running → dead: createRun, startRun, stepRun, canRestart, runScore
    store.ts          zustand-стор интерфейса: status, score, combo, multiplier, best, newBest
  scene/              3D-сцена на react-three-fiber (труба, камера, игрок, препятствия, эффекты, палитры)
    Player.tsx        веретено игрока внутри вращающейся группы
    Trail.tsx         след-лента игрока (кольцевой буфер сэмплов)
    Rings.tsx         кольца и врата одним InstancedMesh, проём вырезается шейдером
    Mines.tsx         мины одним InstancedMesh: тело и каркасная оболочка в общей геометрии
    wire.ts           каркас в шейдере по барицентрическим координатам (игрок, мины)
    palettes.ts       палитры (bg, wall, accent, danger, gate) и темы THEMES: Классика (Ice, Ember, Moss, Void, по умолчанию), Новый год, Синтвейв — по палитре на зону; hexToRgb, mixPalette, contrastRatio, themeIndexById без three
    paletteController.ts  общий набор Color текущей палитры: uniforms всех материалов и фон ссылаются на него, смена за PALETTE_TRANSITION_TIME
    Effects.tsx       EffectComposer: Bloom, Vignette, ChromaticAberration по скорости и всплеск при ударе
    SpeedLines.tsx    скоростные линии у стен одним InstancedMesh
    ZoneWave.tsx      светящаяся волна по трубе при смене зоны
    Particles.tsx     частицы near-miss, flip-through, hit и ударная волна; один InstancedMesh на пул
    pool.ts           кольцевой пул индексов: acquire отдаёт самый старый слот, размер не растёт
    festive.ts        GLSL огоньков гирлянды (цвет, мерцание, круг) для туннеля и колец
    Snow.tsx          снегопад зимней темы: Points, один draw call
  input/              ввод
    index.ts          bindInput(el) и readInput(): слияние клавиатуры и тача
    keyboard.ts       стрелки, A/D, прыжок на пробел, ArrowUp, W
    touch.ts          Pointer Events: палец тянет ось, свайп вверх или второй палец — прыжок
    gestures.ts       чистые функции жестов: touchAxis, isFlipSwipe
  audio/              Web Audio без файлов: все числа в constants.ts
    index.ts          единственный движок audio = createAudioEngine()
    theory.ts         чистая музыкальная математика: noteFrequency, scaleNote, ZONE_ROOTS, tempoFromSpeed, comboNote, cutoffForSpeed, scheduleBeats
    engine.ts         ленивый AudioContext после жеста, шины music/sfx → master → компрессор, голоса (voice, лимит MAX_VOICES), mute на M, заглушка без Web Audio
    music.ts          дрон корня зоны через lowpass, пульс восьмыми (кик, хэт, арпеджио на createRng), риз на смене зоны, закрытие фильтра на смерти
    sfx.ts            эффекты на Feedback, прыжок и приземление, ветер с панорамой по angularVelocity
  ui/                 экраны и HUD (Hud, StartScreen, GameOver пока временные, до этапа 9)
    theme.ts          zustand-стор выбранной темы, запоминается в localStorage (spindle:theme)
    ThemePicker.tsx   кнопки выбора темы на стартовом экране и после смерти
  platform/           localStorage, качество графики, определение устройства
    quality.ts        уровни high | medium | low из ?quality, settingsFor(level) → dprMax, bloom, vignette, chroma, particles, speedLines
    device.ts         prefersReducedMotion
    storage.ts        createStorage(backend): loadBest/saveBest по ключу spindle:best, loadTheme/saveTheme по spindle:theme, loadAudio/saveAudio ({ volume, muted }) по spindle:audio, ошибки хранилища глушатся
    bus.ts            типизированная шина on/off/emit; feedbackBus раздаёт Feedback звуку, частицам и UI
tests/                тесты vitest
```

## Правила

- Вся игровая логика живёт в `src/game/` как чистые функции. Файлы в `src/game/` (кроме `store.ts`) не импортируют three, react и zustand.
- Комментарии в коде на русском, идентификаторы и названия файлов на английском.
- Все числа баланса только в `src/game/constants.ts`, никаких магических чисел в компонентах.
- Каждая новая функция логики покрывается тестами в `tests/`.
- В `useFrame` и игровом цикле не создавать новые объекты и векторы: переиспользовать их, для повторяющихся объектов применять InstancedMesh и пулы.
- Не добавлять внешние ассеты (модели, текстуры, аудиофайлы, шрифты с CDN) и новые зависимости без согласия владельца.
- Углы и координаты: ось трубы — Z, камера смотрит к -Z, игровое «z впереди» — это Three-координата -z. Угол 0 — дно трубы (0, -R), положительный угол — вправо по взгляду камеры; точка на стенке `wallPosition(a, R)` = (R·sin a, -R·cos a). Игрок всегда внизу экрана: вращается мир (группа трубы и препятствий, rotation.z = -player.angle), а не камера и не игрок.
- Состояние мира живёт в ref и обновляется в `useFrame`, оно не должно вызывать перерисовку React. Сцена без постобработки — не больше 5 draw calls (без частиц и волн), всего на high — не больше 25 (сейчас 17–20). Счётчик в ?debug суммирует все проходы кадра.
- Очки: счёт = floor(дистанция) + floor(бонус). Кольцо в полёте (airborne) — flip-through: combo + 1, FLIP_THROUGH_POINTS × множитель. margin < NEAR_MISS_MARGIN — near-miss: combo + 1, RING_BASE_POINTS × множитель. margin < COMBO_KEEP_MARGIN — safe-pass, combo не меняется. Иначе combo = 0 и RING_BASE_POINTS без множителя (combo-break, если combo был больше 0). Множитель = 1 + combo · COMBO_STEP от уже обновлённого combo, combo не выше COMBO_MAX. Удар в кадре отменяет очки за все остальные события этого кадра.
- Зоны: каждые ZONE_LENGTH единиц новая зона, `zoneAt` даёт index, tier = min(index, MAX_TIER), paletteIndex = index % 4 и имя из ZONE_NAMES. Тир 0 — только кольца; тир 1 — мины в связке с кольцом (на его z); тир 2 — ещё врата и одиночные мины ровно посередине между кольцами; тир 3 и дальше — те же правила с большими вероятностями (`*_BY_TIER`). Тир каждого препятствия считается по его собственной дистанции.
- Врата: кольцо с gapSpin, плановый центр проёма в момент пересечения берётся из обычной честной генерации, начальный центр = plannedCenter − gapSpin · timeToReach(distance, ringDistance). Честность проверяется по плановым центрам, у врат безопасная полуширина меньше на GATE_FAIRNESS_PADDING. Мины опасны только в полёте, поэтому игрок без прыжков проходит всё. Мин одновременно не больше MAX_MINES_ALIVE.
- Feedback: строки для проходов колец (`near-miss`, `flip-through`, `safe-pass`, `combo-break`) и объекты `{ kind: 'hit', cause: 'ring' | 'mine' }`, `{ kind: 'zone', index, name }` при смене зоны.
- Игровой цикл: `useSimulation` держит RunState в ref, шлёт Feedback в `feedbackBus` и вызывает `useGame.sync`, который обновляет стор только при смене целой части счёта, combo или статуса. Рекорд определяет стор в момент смерти, сцена только сохраняет его. Seed (`Date.now()`) задаёт сцена, в `src/game/` его нет.
- Цвета: материалы не создают свои Color, а берут объекты из PaletteController (uniform `{ value: colors.accent }` или `material.color = colors.accent`). Палитра следует за темой из `useTheme` и `run.zoneIndex % 4`, поэтому при рестарте возвращается к первой зоне темы. Новая тема — запись в THEMES с 4 палитрами; тесты контраста проверяют все темы. Тема с `winter: true` включает зимний декор: контроллер плавно ведёт общий uniform `winter` 0..1, шейдеры по нему рисуют гирлянды на стенах, кольца-леденцы с огоньками, мины-ёлочные шары; при нём же идут снегопад и конфетти из искр. Огоньки мерцают медленнее 3 Гц, при reduced motion горят ровно, снега нет. Контраст accent и danger к bg по WCAG не меньше 4.5.
- Качество: всё, что зависит от мощности (dpr, постобработка, размер пулов), читается из `settingsFor`, а не из констант.
- Безопасность для глаз: никаких полноэкранных вспышек ярче 25% и чаще 3 раз в секунду. При prefers-reduced-motion нет тряски, всплесков FOV, хроматической аберрации и волн зон, скоростные линии стоят и тусклы, частиц вдвое меньше.
- Туннель берёт uBeat = (1 − audio.getBeatPhase())³ · BEAT_PULSE каждый кадр; без музыки фаза 1, uBeat 0.
- Звук: только Web Audio, никаких аудиофайлов. AudioContext создаётся только в обработчике жеста (keydown/pointerdown на window, capture), музыка стартует на startRun. Цепочка: musicBus и sfxBus → master → DynamicsCompressor → destination. Сцена подписывает `audio.feedback(f, combo)` на feedbackBus (feedback рассылается после записи run.current, чтобы combo был свежим), а прыжок и приземление звук замечает сам по смене `player.flip`. `audio.update(speedRatio, angularVelocity)` в кадре меняет параметры только через setTargetAtTime и не создаёт нод; новые ноды появляются лишь на события и в планировщике долей (setInterval, lookahead). Каждый звук — голос `core.voice` с fade FADE на входе и выходе, по onended все его ноды отключаются; голосов не больше MAX_VOICES, low-приоритет пропускается раньше. Пока контекст не running (mute, скрытая вкладка), голоса не создаются. Любая ошибка звука глушится: без AudioContext движок — заглушка с теми же методами.
- После каждой задачи запускать lint, typecheck, test, build и чинить всё, что упало.
- Визуальные изменения делать маленькими шагами, коммиты мелкие, сообщения на русском в формате «этап N: что сделано».

## Команды

```bash
npm run dev         # дев-сервер
npm run build       # tsc --noEmit && vite build
npm test            # vitest run
npm run test:watch  # vitest в режиме наблюдения
npm run lint        # eslint
npm run typecheck   # tsc --noEmit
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
- [ ] 9. Интерфейс
- [ ] 10. Мобильные и оптимизация
- [ ] 11. Баланс и деплой
