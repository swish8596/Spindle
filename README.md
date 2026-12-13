# Spindle

<!-- СКРИНШОТ 1: docs/media/run.gif — первые 5 секунд забега, 800 px по ширине -->

Играть: https://spindle-delta.vercel.app

Раннер внутри бесконечной трубы: бежишь по внутренней стенке, вместо полос — непрерывный угол, а через центр трубы можно перепрыгнуть на противоположную стену.

## Как играть

Мир вращается вокруг игрока, поэтому игрок всегда внизу экрана. Навстречу летят кольца с проёмом, позже мины в центре трубы и вращающиеся врата. Проход рядом с краем проёма (near miss) и пролёт кольца в прыжке поднимают комбо и множитель очков. Каждые 500 единиц начинается новая зона со своей палитрой и новыми препятствиями.

| Действие           | Клавиатура      | Тач                          |
| ------------------ | --------------- | ---------------------------- |
| Вращение           | ← → или A D     | вести пальцем влево и вправо |
| Прыжок через центр | Пробел, ↑ или W | свайп вверх или второй палец |
| Пауза              | Esc или P       | кнопка паузы                 |
| Звук вкл/выкл      | M               | окно настроек                |

<!-- СКРИНШОТ 2: docs/media/moss-mines.png — зона Moss, кольцо с миной в центре -->
<!-- СКРИНШОТ 3: docs/media/gate.png — вращающиеся врата крупным планом -->

## Запуск

Нужен Node 20.19+ (CI работает на Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # проверка типов и сборка в dist/
npm run preview    # раздача dist/ на http://localhost:4173
```

## Тесты и проверки

```bash
npm test           # vitest: логика, спавнер, бот, звук, интерфейс
npm run lint
npm run typecheck
npm run balance    # симуляция баланса: боты 0.08/0.15/0.30 с, 200 seed по 120 с
```

Режимы по адресу:

- `?debug` — панель с FPS, draw calls, памятью GPU, коммитами React и кнопкой бота. Код панели грузится отдельным файлом только в этом режиме.
- `?bench` — бессмертный забег с ботом на фиксированном seed: 2 с разогрева, 60 с замера, затем итог с кнопкой копирования. Мерить на production-сборке (`npm run build && npm run preview`).
- `?quality=high|medium|low` — фиксированный уровень графики вместо автоматического.

## Технологии

Vite, React 18, TypeScript (strict), three.js, @react-three/fiber, @react-three/postprocessing, zustand, vitest, eslint, prettier. Внешних ассетов нет: графика — шейдеры и геометрия в коде, звук — Web Audio.

## Структура

```
src/game/      чистая логика без three и react: игрок, столкновения, спавнер, сложность, очки, бот
src/scene/     сцена на react-three-fiber: тоннель, кольца, мины, частицы, постобработка
src/audio/     процедурный звук на Web Audio
src/input/     клавиатура и тач
src/ui/        интерфейс на DOM и CSS поверх canvas
src/platform/  хранилище, качество графики, замеры, мобильные функции
scripts/       симуляция баланса, генератор иконок
tests/         тесты vitest
docs/          журналы замеров и плейтестов, известные проблемы
```

## Что внутри

- **Честный спавнер.** Каждый следующий проём достижим из предыдущего: спавнер считает, на какой угол игрок успеет повернуться за время до кольца с учётом ускорения, предела угловой скорости и времени реакции, и берёт только долю этого запаса. У врат честность проверяется по положению проёма в момент пересечения. Тесты прогоняют тысячи колец по многим seed.
- **Бот-тесты.** Программный игрок с задержкой реакции проходит 3000 колец с минами и вратами без единого удара. Тот же бот в `npm run balance` с реакцией 0.08, 0.15 и 0.30 с и разной манерой прыжков даёт таблицу выживания по зонам, по ней подобраны числа баланса.
- **Шейдерный тоннель.** Сетка, туман, пульс в такт музыке и гирлянды зимней темы считаются во фрагментном шейдере. Кольца и мины — по одному InstancedMesh, проём вырезается в шейдере. Сцена без постобработки укладывается в 5 draw calls.
- **Процедурный звук.** Дрон и арпеджио в пентатонике от корня зоны, темп растёт со скоростью, нота near miss поднимается с комбо. Ни одного аудиофайла.
- **Качество под устройство.** Стартовый уровень по железу, дальше автоматика только понижает его по p5 FPS без пересоздания сцены.

<!-- СКРИНШОТ 4: docs/media/game-over.png — экран смерти со статистикой -->
<!-- СКРИНШОТ 5: docs/media/mobile.png — телефон в портрете, HUD и кнопка паузы -->

## Деплой

Сайт статический, деплой через Vercel: он собирает Vite-проект без настроек и раздаёт его с корня домена.

1. Залить репозиторий на GitHub.
2. На vercel.com: Add New → Project → выбрать репозиторий. Vercel сам определит Vite: build `npm run build`, output `dist`. В Settings → General выбрать Node 24.
3. Каждый push в main публикуется, у pull request появляется превью. Перед слиянием GitHub Actions (`.github/workflows/ci.yml`) прогоняет lint, typecheck, test и build.
4. Адрес сайта https://spindle-delta.vercel.app прописан в `index.html` (`og:url`, `og:image`, `twitter:image`); при смене домена заменить его там. Картинка превью `public/og.png` — см. `docs/og-todo.md`.

## Ограничения и планы

- Нужен WebGL 2; без него показывается экран с объяснением.
- Нет таблицы рекордов: рекорд хранится только в localStorage.
- Баланс подобран по ботам; ощущения людей собираются в `docs/playtest-log.md`.
- Открытые вопросы по ощущениям и читаемости — в `docs/known-issues.md`: кривая начала прыжка, неиспользуемый hit stop, тряска без учёта скорости, контраст мин в зимней теме.

---

## English

Spindle is an endless runner inside a tube: you run on the inner wall, steer by a continuous angle instead of lanes, and can jump across the centre to the opposite wall. Rings with gaps, mines and rotating gates come at you; near misses and mid-air passes build a combo.

- Controls: ←/→ or A/D to rotate, Space/↑/W to jump, Esc/P to pause, M to mute. Touch: drag to rotate, swipe up or tap with a second finger to jump.
- Run: `npm install`, `npm run dev`. Build: `npm run build`. Tests: `npm test`. Balance simulation: `npm run balance`.
- Modes: `?debug` (stats panel, lazy-loaded), `?bench` (immortal bot run, 60 s measurement), `?quality=high|medium|low`.
- Stack: Vite, React, TypeScript, three.js, react-three-fiber, zustand, vitest. No external assets: graphics are shaders, sound is Web Audio.
- Deploy: Vercel, zero config (build `npm run build`, output `dist`); CI on pull requests runs lint, typecheck, test and build.
