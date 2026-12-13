// Все числа баланса игры. Углы в радианах, расстояния в единицах мира, время в секундах.

/** Радиус трубы, по внутренней стенке которой бежит игрок (ед.) */
export const TUBE_RADIUS = 6;

/** Половина угловой ширины игрока (рад) */
export const PLAYER_HALF_WIDTH = 0.1;

/** Максимальная угловая скорость вращения игрока (рад/с) */
export const MAX_ANGULAR_SPEED = 3.2;

/** Угловое ускорение, когда игрок держит направление (рад/с²) */
export const ANGULAR_ACCEL = 14;

/** Угловое торможение, когда ввода нет (рад/с²) */
export const ANGULAR_DAMPING = 10;

/** Длительность прыжка через центр трубы (с) */
export const FLIP_DURATION = 0.38;

/** Кривая прыжка: доля smoothstep в смеси с линейной (0 — линейная, 1 — smoothstep). Меньше 1 — игрок сразу заметно отрывается от стены */
export const FLIP_EASE_SMOOTHNESS = 0.5;

/** Перезарядка прыжка, отсчёт начинается после приземления (с) */
export const FLIP_COOLDOWN = 1.15;

/** Сколько нажатие прыжка ждёт, пока прыжок станет доступен (с) */
export const FLIP_BUFFER_TIME = 0.12;

/** На сколько центр игрока приподнят над стенкой (ед.) */
export const PLAYER_HEIGHT_OFFSET = 0.45;

// Окна заданы по времени прыжка, а подобраны по положению игрока: на их границах он там же,
// где был при прежней кривой smoothstep (окна 0.2–0.8 и 0.3–0.7). Меняя FLIP_EASE_SMOOTHNESS, пересчитать.

/** Начало окна прогресса прыжка, в котором стены и кольца не опасны */
export const FLIP_WALL_SAFE_START = 0.15;

/** Конец окна прогресса прыжка, в котором стены и кольца не опасны */
export const FLIP_WALL_SAFE_END = 0.85;

/** Начало окна прогресса прыжка, в котором опасны мины в центре */
export const FLIP_MINE_DANGER_START = 0.26;

/** Конец окна прогресса прыжка, в котором опасны мины в центре */
export const FLIP_MINE_DANGER_END = 0.74;

/** Запас до края разрыва, при котором проход считается near miss (рад) */
export const NEAR_MISS_MARGIN = 0.12;

/** Начальная скорость движения по трубе (ед./с) */
export const SPEED_START = 16;

/** Максимальная скорость движения по трубе (ед./с) */
export const SPEED_MAX = 40;

/** Начальная ширина разрыва в кольце (рад) */
export const GAP_WIDTH_START = 1.9;

/** Минимальная ширина разрыва в кольце (рад) */
export const GAP_WIDTH_MIN = 0.75;

/** Длина одной зоны (ед.) */
export const ZONE_LENGTH = 500;

/** Допуск при сравнении накопленного времени, чтобы сумма шагов dt не «недотягивала» из-за погрешности (с) */
export const TIME_EPSILON = 1e-9;

// ---- Визуал и камера ----

/** Максимальный шаг симуляции за кадр, чтобы после переключения вкладки не было скачка (с) */
export const MAX_FRAME_DT = 1 / 20;

/** Ближний (за камерой) конец трубы по оси Z */
export const TUNNEL_NEAR_Z = 20;

/** Дальний конец трубы по оси Z */
export const TUNNEL_FAR_Z = -260;

/** Число сегментов трубы по окружности */
export const TUNNEL_RADIAL_SEGMENTS = 64;

/** Шаг кольцевых линий на стенке трубы (ед.) */
export const TUNNEL_RING_SPACING = 4;

/** Число продольных линий по окружности трубы */
export const TUNNEL_LONG_LINES = 24;

/** Высота камеры над дном трубы (ед.) */
export const CAMERA_HEIGHT = 2.2;

/** Положение камеры по оси Z */
export const CAMERA_Z = 6;

/** Точка, в которую смотрит камера: y и z */
export const CAMERA_LOOK_Y = -0.5;
export const CAMERA_LOOK_Z = -30;

/** Базовый угол обзора (градусы) */
export const CAMERA_FOV = 70;

/** Предел базового угла обзора в портрете (градусы): шире — сильные искажения */
export const CAMERA_PORTRAIT_FOV_MAX = 90;

/** Добавка к углу обзора на максимальной скорости (градусы) */
export const CAMERA_FOV_BOOST = 25;

/** Крен камеры на единицу угловой скорости (рад на рад/с) */
export const CAMERA_ROLL_FACTOR = 0.03;

/** Предельный крен камеры (рад) */
export const CAMERA_ROLL_MAX = 0.1;

/** Скорость сглаживания угла обзора и крена (лямбда для damp, 1/с) */
export const CAMERA_DAMPING = 4;

/** Масштаб веретена игрока поперёк трубы (X и Y) и вдоль неё (Z) */
export const PLAYER_SCALE_XY = 0.5;
export const PLAYER_SCALE_Z = 1.4;

/** Наклон веретена на максимальной угловой скорости (рад) */
export const PLAYER_LEAN_MAX = 0.35;

/** Скорость сглаживания наклона (лямбда для damp, 1/с) */
export const PLAYER_LEAN_DAMPING = 10;

/** Масштаб веретена в середине прыжка */
export const PLAYER_FLIP_SCALE = 1.25;

/** Дополнительные обороты веретена вокруг своей оси за прыжок */
export const PLAYER_FLIP_SPIN_TURNS = 1;

/** Число сэмплов следа */
export const TRAIL_SAMPLES = 48;

/** Ширина следа у игрока (ед.) */
export const TRAIL_WIDTH = 0.35;

/** Расширение угла обзора в середине прыжка (градусы) */
export const CAMERA_FLIP_FOV_BOOST = 10;

/** Глубина проседания камеры при приземлении (ед.) */
export const CAMERA_LAND_DIP = 0.12;

/** Собственная частота пружины проседания (1/с): пик через 1/ω */
export const CAMERA_LAND_SPRING = 18;

// ---- Сенсорное управление ----

/** Полный наклон оси — при смещении пальца на эту долю ширины экрана */
export const TOUCH_RANGE_FRACTION = 0.12;

/** Чувствительность тача по умолчанию */
export const TOUCH_SENSITIVITY = 1;

/** Границы множителя чувствительности тача в настройках */
export const TOUCH_SENSITIVITY_MIN = 0.5;
export const TOUCH_SENSITIVITY_MAX = 2;

/** Через сколько диапазонов якорь начинает следовать за пальцем */
export const TOUCH_ANCHOR_RANGES = 2;

/** Минимальный подъём пальца для свайпа прыжка (px) */
export const SWIPE_MIN_DY = 48;

/** Максимальное отношение |dx| / |dy| для свайпа прыжка */
export const SWIPE_MAX_SLOPE = 0.7;

/** Максимальная длительность свайпа прыжка (мс) */
export const SWIPE_MAX_MS = 300;

/** Толщина линий на стенке трубы в долях шага сетки */
export const TUNNEL_LINE_WIDTH = 0.03;

/** Расстояние от камеры, где начинается туман (ед.) */
export const TUNNEL_FOG_NEAR = 4;

/** Расстояние от камеры, где туман полностью скрывает трубу (ед.) */
export const TUNNEL_FOG_FAR = 240;

// ---- Сложность и спавнер колец ----

/** Дистанция, на которой сложность достигает 1 (ед.) */
export const DIFFICULTY_RAMP_DISTANCE = 3000;

/** Препятствия дальше этого расстояния позади игрока удаляются (ед.) */
export const CULL_BEHIND = 8;

/** Насколько далеко впереди игрока заранее ставятся кольца (ед.) */
export const SPAWN_HORIZON = 220;

/** Дистанция первого кольца от старта (ед.) */
export const FIRST_RING_DISTANCE = 80;

/** Минимальное расстояние между кольцами (ед.) */
export const MIN_RING_SPACING = 14;

/** Время между кольцами на старте и на максимальной сложности (с) */
export const RING_TIME_GAP_START = 1.6;
export const RING_TIME_GAP_MIN = 1.0;

/** Какую долю доступного поворота спавнер позволяет требовать от игрока */
export const REACH_SAFETY = 0.65;

/** Предел одновременно живых колец, под него выделяются буферы рендера */
export const MAX_RINGS_ALIVE = 16;

/** Случайный разброс ширины проёма, доля от базовой ширины */
export const GAP_WIDTH_JITTER = 0.05;

/** Смещение центра проёма при нулевой сложности, доля от максимально доступного */
export const GAP_OFFSET_MIN_FRACTION = 0.35;

// ---- Программный игрок (бот) ----

/** Задержка реакции бота: ввод исполняется с этим опозданием (с) */
export const BOT_REACTION_DELAY = 0.15;

/** Усиление бота: ось = (целевая скорость - текущая) * BOT_GAIN */
export const BOT_GAIN = 4;

// ---- Рендер колец ----

/** Толщина кольца внутрь от стенки трубы (ед.) */
export const RING_DEPTH = 1.4;

/** На сколько кольцо заходит за стенку трубы, чтобы не было щели (ед.) */
export const RING_OUTER_OVERLAP = 0.05;

/** Длина цилиндрической полосы кольца вдоль оси трубы (ед.) */
export const RING_BAND_LENGTH = 0.4;

/** Число сегментов кольца по окружности */
export const RING_SEGMENTS = 96;

/** Ширина светящегося края проёма (рад) */
export const RING_GAP_EDGE = 0.05;

/** Рост ширины края проёма с расстоянием от камеры (рад на ед.) и её предел (рад): издалека край не тоньше, чем на 20 ед. */
export const RING_GAP_EDGE_PER_DEPTH = 0.0025;
export const RING_GAP_EDGE_MAX = 0.2;

/** Подсказка near-miss: точки цвета игрока внутри проёма у каждого края, полоса шириной PLAYER_HALF_WIDTH + NEAR_MISS_MARGIN. Точек поперёк полосы */
export const NEAR_MISS_HINT_DOTS = 3;
/** Радиус точки подсказки, доля клетки */
export const NEAR_MISS_HINT_DOT_RADIUS = 0.22;
/** Яркость точек подсказки относительно цвета игрока */
export const NEAR_MISS_HINT_BRIGHTNESS = 0.8;

/** Ширина яркой кромки по внутреннему краю кольца (ед.) */
export const RING_RIM_WIDTH = 0.12;

/** Время реакции игрока: спавнер не считает его временем на поворот (с) */
export const SPAWN_REACTION_TIME = 0.15;

// ---- Очки и забег ----

/** Запас до края разрыва, до которого комбо сохраняется; дальше проход «слишком безопасный» (рад) */
export const COMBO_KEEP_MARGIN = 0.35;

/** Предел комбо */
export const COMBO_MAX = 8;

/** Прибавка к множителю за каждую единицу комбо */
export const COMBO_STEP = 0.5;

/** Базовые очки за проход кольца */
export const RING_BASE_POINTS = 10;

/** Очки за пролёт кольца в прыжке через центр */
export const FLIP_THROUGH_POINTS = 25;

/** Стоп-кадр после удара: осколки висят и тряска ждёт, потом разлетаются (с) */
export const HIT_STOP_TIME = 0.12;

/** Обратный отсчёт после паузы перед возвращением управления (с), по секунде на цифру */
export const RESUME_COUNTDOWN = 3;

/** Через сколько после смерти можно начать новый забег (с) */
export const DEATH_RESTART_DELAY = 0.35;

/** Длительность тряски камеры при ударе (с) */
export const CAMERA_SHAKE_TIME = 0.25;

/** Начальная амплитуда тряски камеры (ед.) */
export const CAMERA_SHAKE_AMPLITUDE = 0.25;

/** Прибавка к амплитуде тряски на максимальной скорости, доля: обзор там шире, и та же тряска выглядит слабее */
export const CAMERA_SHAKE_SPEED_GAIN = 0.6;

/** Частоты тряски камеры по X и Y, несоизмеримые, чтобы путь не повторялся (рад/с) */
export const CAMERA_SHAKE_FREQ_X = 47;
export const CAMERA_SHAKE_FREQ_Y = 61;

// ---- Зоны, мины и врата ----

/** Наибольший тир зоны: дальше правила спавна не усложняются */
export const MAX_TIER = 3;

/** Названия зон по кругу палитр */
export const ZONE_NAMES = ['Ice', 'Ember', 'Moss', 'Void'] as const;

/** Радиус мины в центре трубы (ед.) */
export const MINE_RADIUS = 1.2;

/** Вероятность мины в связке с кольцом, по тирам */
export const MINE_CHANCE_BY_TIER: readonly number[] = [0, 0.3, 0.35, 0.45];

/** Вероятность, что кольцо станет вращающимися вратами, по тирам */
export const GATE_CHANCE_BY_TIER: readonly number[] = [0, 0, 0.3, 0.4];

/** Вероятность одиночной мины посередине между кольцами, по тирам */
export const STANDALONE_MINE_CHANCE_BY_TIER: readonly number[] = [0, 0, 0.15, 0.2];

/** Модуль скорости вращения проёма врат (рад/с) */
export const GATE_SPIN_MIN = 0.5;
export const GATE_SPIN_MAX = 1.2;

/** На сколько уменьшается безопасная полуширина проёма врат при проверке честности (рад) */
export const GATE_FAIRNESS_PADDING = 0.08;

/** Предел одновременно живых мин, под него выделяется буфер рендера */
export const MAX_MINES_ALIVE = 8;

// ---- Рендер мин и врат ----

/** Во сколько раз каркасная оболочка мины больше её тела */
export const MINE_SHELL_SCALE = 1.25;

/** Размах и частота пульсации масштаба мины (масштаб 1 ± размах; рад/с) */
export const MINE_PULSE_AMPLITUDE = 0.08;
export const MINE_PULSE_SPEED = 5;

/** Скорость медленного вращения мины (рад/с) */
export const MINE_SPIN_SPEED = 0.6;

/** Толщина рёбер каркаса на экране (px) */
export const WIRE_EDGE_PX = 1.5;

/** Ширина полосы бегущих штрихов у краёв проёма врат (рад) */
export const GATE_DASH_BAND = 0.25;

/** Число штрихов на полный оборот */
export const GATE_DASH_COUNT = 48;

/** Скорость бега штрихов (периодов узора в секунду) */
export const GATE_DASH_SPEED = 1.5;

// ---- Визуал ----

/** Время плавной смены палитры при входе в новую зону (с) */
export const PALETTE_TRANSITION_TIME = 2;

/** Bloom: сила, порог яркости и радиус размытия */
export const BLOOM_INTENSITY = 0.9;
export const BLOOM_THRESHOLD = 0.25;
export const BLOOM_RADIUS = 0.6;

/** Уровни mipmap-размытия bloom: каждый уровень — два draw call, по умолчанию 8 не влезает в бюджет */
export const BLOOM_LEVELS = 5;

/** Виньетка: отступ и сила затемнения */
export const VIGNETTE_OFFSET = 0.3;
export const VIGNETTE_DARKNESS = 0.6;

/** Хроматическая аберрация на максимальной скорости (смещение в долях экрана) */
export const CHROMA_SPEED_OFFSET = 0.0012;

/** Всплеск аберрации при ударе и время его затухания (доли экрана; с) */
export const CHROMA_HIT_OFFSET = 0.004;
export const CHROMA_HIT_TIME = 0.25;

/** Скоростные линии: скорость относительно мира, размеры и отступ от стенки (ед.) */
export const SPEED_LINE_FACTOR = 1.6;
export const SPEED_LINE_LENGTH = 3;
export const SPEED_LINE_WIDTH = 0.04;
export const SPEED_LINE_INSET = 0.25;

/** Глубина, на которой живут скоростные линии: уйдя за камеру, линия перескакивает на столько вперёд (ед.) */
export const SPEED_LINE_SPAN = 140;

/** Прозрачность скоростных линий на старте и на максимальной скорости */
export const SPEED_LINE_OPACITY_MIN = 0.03;
export const SPEED_LINE_OPACITY_MAX = 0.55;

/** Волна смены зоны: скорость, время жизни, длина полосы (ед./с; с; ед.) и начальная прозрачность */
export const ZONE_WAVE_SPEED = 120;
export const ZONE_WAVE_TIME = 0.6;
export const ZONE_WAVE_LENGTH = 1.5;
export const ZONE_WAVE_OPACITY = 0.9;

/** Старт волны зоны впереди камеры: у самой камеры кольцо заняло бы края экрана целиком (ед.) */
export const ZONE_WAVE_START_AHEAD = 8;

/** Всплеск обзора при смене зоны: прибавка к FOV (градусы) и время туда и обратно (с) */
export const ZONE_FOV_BOOST = 6;
export const ZONE_FOV_TIME = 0.6;

/** Частицы: размер (ед.) и время жизни (с) */
export const PARTICLE_SIZE = 0.07;
export const PARTICLE_LIFE_MIN = 0.5;
export const PARTICLE_LIFE_MAX = 0.9;

/** Искры near miss: число и наибольшая скорость (ед./с) */
export const NEAR_MISS_SPARKS = 24;
/** Вспышка near-miss не чаще раза за столько секунд: безопасность для глаз, не больше 3 вспышек в секунду */
export const FLASH_MIN_INTERVAL = 0.25;
export const NEAR_MISS_SPARK_SPEED = 4;

/** Кольцо искр flip-through: число и скорость разлёта (ед./с) */
export const FLIP_SPARKS = 32;
export const FLIP_SPARK_SPEED = 5;

/** Осколки при ударе: число и наибольшая скорость (ед./с) */
export const HIT_SHARDS = 60;
export const HIT_SHARD_SPEED = 9;

/** Ударная волна при ударе: время, конечный радиус (ед.) и начальная прозрачность */
export const SHOCKWAVE_TIME = 0.4;
export const SHOCKWAVE_RADIUS = 4;
export const SHOCKWAVE_OPACITY = 0.8;

/** Прозрачность неподвижных скоростных линий при prefers-reduced-motion */
export const SPEED_LINE_REDUCED_OPACITY = 0.06;

// ---- Зимний декор новогодней темы ----

/** Доля пересечений сетки туннеля с огоньком и радиус огонька (ед.) */
export const WALL_BULB_SHARE = 0.4;
export const WALL_BULB_RADIUS = 0.13;

/** Глубина мерцания огоньков (0 — горят ровно) */
export const BULB_TWINKLE_DEPTH = 0.55;

/** Кольца-леденцы: число полос на оборот и их наклон (оборотов полосы на ед. радиуса) */
export const CANDY_STRIPES = 28;
export const CANDY_SLANT = 2.5;

/** Огоньки по краю кольца: число на оборот, отступ от внутреннего края и радиус (ед.) */
export const RING_BULBS = 36;
export const RING_BULB_OFFSET = 0.22;
export const RING_BULB_RADIUS = 0.13;

/** Ёлочный шар вместо мины: полуширина пояска и начало колпачка в долях радиуса */
export const ORNAMENT_BAND = 0.14;
export const ORNAMENT_CAP = 0.8;

/** Снегопад: размер хлопьев (ед.), скорость падения и бокового качания (ед./с), радиус области (ед.) */
export const SNOW_SIZE = 0.09;

/** Наибольший размер снежинки на экране (CSS px): у самой камеры хлопья не раздуваются в пятна */
export const SNOW_MAX_PX = 7;
export const SNOW_FALL_SPEED = 1.4;
export const SNOW_SWAY = 0.6;
export const SNOW_RADIUS = 5.6;

/** Глубина области снегопада перед камерой (ед.) и доля скорости мира, с которой снег летит навстречу */
export const SNOW_SPAN = 90;
export const SNOW_WORLD_FACTOR = 0.9;
