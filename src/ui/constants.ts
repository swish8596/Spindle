// Тайминги интерфейса (мс). Числа баланса игры живут в src/game/constants.ts.

/** Экран смерти появляется не сразу, чтобы не закрыть эффект удара */
export const GAME_OVER_DELAY_MS = 500;

/** Анимация набора счёта на экране смерти */
export const SCORE_COUNT_MS = 600;

/** Сколько держится баннер новой зоны, вместе с появлением и исчезанием */
export const ZONE_BANNER_MS = 2000;

/** Время жизни всплывающего текста NEAR MISS, FLIP, COMBO LOST */
export const POPUP_MS = 900;

/** Сколько всплывающих текстов одновременно; элементы переиспользуются по кругу */
export const POPUP_POOL = 3;

/** Скрытая aria-live область со счётом и зонами обновляется не чаще этого интервала */
export const LIVE_REGION_INTERVAL_MS = 2000;
