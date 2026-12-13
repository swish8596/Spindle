// Тексты интерфейса на русском и английском. Без зависимостей от React, чтобы тестировать в node.

export type Lang = 'ru' | 'en';

const ru = {
  tagline: 'Беги внутри трубы. Не касайся стен.',
  pressToStart: 'Нажми любую клавишу или коснись экрана',
  pressToStartTouch: 'Коснись экрана, чтобы начать',
  controlsRotate: 'вращение',
  controlsJump: 'прыжок через центр',
  controlsDrag: 'веди пальцем — вращение',
  controlsSwipe: 'свайп вверх или второй палец — прыжок',
  tipNearMiss: 'пролетай по точкам у края проёма — комбо и множитель',
  best: 'Рекорд',
  combo: 'Комбо {n} из {max}',
  score: 'Счёт',
  distance: 'Дистанция',
  settings: 'Настройки',
  pause: 'Пауза',
  resume: 'Продолжить',
  exitToMenu: 'Выйти в меню',
  jumpReady: 'Прыжок готов',
  nearMiss: 'NEAR MISS',
  flip: 'FLIP',
  comboLost: 'COMBO LOST',
  zoneBanner: 'ЗОНА {n} · {name}',
  newBest: 'NEW BEST',
  maxCombo: 'Макс. комбо',
  nearMisses: 'Near miss',
  flipThroughs: 'Flip-through',
  zoneReached: 'Зона',
  restartHint: 'R, пробел или тап — заново',
  restartHintTouch: 'Тап — заново',
  playAgain: 'Ещё раз',
  copyResult: 'Скопировать результат',
  copied: 'Скопировано',
  copyFailed: 'Не удалось скопировать: браузер не дал доступ к буферу обмена',
  volume: 'Громкость',
  sound: 'Звук',
  on: 'Вкл',
  off: 'Выкл',
  quality: 'Качество графики',
  qualityAuto: 'Авто',
  qualityHigh: 'Высокое',
  qualityMedium: 'Среднее',
  qualityLow: 'Низкое',
  reducedMotion: 'Меньше анимации',
  reducedMotionAuto: 'Как в системе',
  touchSensitivity: 'Чувствительность касаний',
  language: 'Язык',
  languageAuto: 'Как в системе',
  theme: 'Тема оформления',
  resetBest: 'Сбросить рекорд',
  bestReset: 'Рекорд сброшен',
  resetBestConfirm: 'Точно сбросить рекорд? Это нельзя отменить.',
  confirm: 'Да, сбросить',
  cancel: 'Отмена',
  close: 'Закрыть',
  meters: 'м',
  contextLost: 'Браузер сбросил графику. Ждём, пока он её вернёт, игра на паузе.',
  noWebglTitle: 'Нужен WebGL 2',
  noWebglText:
    'Этот браузер или устройство не поддерживает WebGL 2, а без него трубу не нарисовать. Попробуй свежий Chrome, Firefox или Safari либо включи аппаратное ускорение в настройках браузера.',
  errorTitle: 'Что-то пошло не так',
  errorText:
    'Игра наткнулась на ошибку. Обычно помогает перезапуск, рекорд и настройки сохранятся.',
  reload: 'Перезапустить',
  shareText:
    'SPINDLE · счёт {score} · {distance} м · зона {zone} {zoneName} · макс. комбо {combo} · near miss {nearMisses} · flip {flipThroughs}',
};

export type StringKey = keyof typeof ru;

const en: Record<StringKey, string> = {
  tagline: 'Run inside the tube. Don’t touch the walls.',
  pressToStart: 'Press any key or tap the screen',
  pressToStartTouch: 'Tap the screen to start',
  controlsRotate: 'rotate',
  controlsJump: 'jump through the centre',
  controlsDrag: 'drag to rotate',
  controlsSwipe: 'swipe up or second finger to jump',
  tipNearMiss: 'fly over the dots at the gap edge for combo and multiplier',
  best: 'Best',
  combo: 'Combo {n} of {max}',
  score: 'Score',
  distance: 'Distance',
  settings: 'Settings',
  pause: 'Pause',
  resume: 'Resume',
  exitToMenu: 'Exit to menu',
  jumpReady: 'Jump ready',
  nearMiss: 'NEAR MISS',
  flip: 'FLIP',
  comboLost: 'COMBO LOST',
  zoneBanner: 'ZONE {n} · {name}',
  newBest: 'NEW BEST',
  maxCombo: 'Max combo',
  nearMisses: 'Near misses',
  flipThroughs: 'Flip-throughs',
  zoneReached: 'Zone',
  restartHint: 'R, space or tap to restart',
  restartHintTouch: 'Tap to restart',
  playAgain: 'Play again',
  copyResult: 'Copy result',
  copied: 'Copied',
  copyFailed: 'Could not copy: the browser denied clipboard access',
  volume: 'Volume',
  sound: 'Sound',
  on: 'On',
  off: 'Off',
  quality: 'Graphics quality',
  qualityAuto: 'Auto',
  qualityHigh: 'High',
  qualityMedium: 'Medium',
  qualityLow: 'Low',
  reducedMotion: 'Reduced motion',
  reducedMotionAuto: 'System default',
  touchSensitivity: 'Touch sensitivity',
  language: 'Language',
  languageAuto: 'System default',
  theme: 'Theme',
  resetBest: 'Reset best score',
  bestReset: 'Best score reset',
  resetBestConfirm: 'Reset your best score? This cannot be undone.',
  confirm: 'Yes, reset',
  cancel: 'Cancel',
  close: 'Close',
  meters: 'm',
  contextLost: 'The browser reset the graphics. The game is paused until it comes back.',
  noWebglTitle: 'WebGL 2 is required',
  noWebglText:
    'This browser or device does not support WebGL 2, and the tube cannot be drawn without it. Try an up-to-date Chrome, Firefox or Safari, or turn on hardware acceleration in the browser settings.',
  errorTitle: 'Something went wrong',
  errorText:
    'The game hit an error. Restarting usually helps; your best score and settings are kept.',
  reload: 'Restart',
  shareText:
    'SPINDLE · score {score} · {distance} m · zone {zone} {zoneName} · max combo {combo} · near misses {nearMisses} · flips {flipThroughs}',
};

export const STRINGS: Record<Lang, Record<StringKey, string>> = { ru, en };

/** Язык из настройки; 'auto' — по navigator.language: ru для ru*, иначе en */
export function resolveLang(setting: 'auto' | Lang, navigatorLanguage: string): Lang {
  if (setting !== 'auto') return setting;
  return navigatorLanguage.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

/** Текст по ключу; {name} в строке заменяется значением из vars */
export function t(key: StringKey, lang: Lang, vars?: Record<string, string | number>): string {
  const s = STRINGS[lang][key];
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => String(vars[k] ?? m)) : s;
}

/** Итоги забега для экрана смерти и копирования */
export interface RunStats {
  score: number;
  distance: number;
  bestCombo: number;
  nearMisses: number;
  flipThroughs: number;
  /** Номер зоны с единицы */
  zone: number;
  zoneName: string;
}

/** Текст результата для буфера обмена */
export function formatShareText(stats: RunStats, lang: Lang): string {
  return t('shareText', lang, {
    score: stats.score,
    distance: Math.floor(stats.distance),
    zone: stats.zone,
    zoneName: stats.zoneName.toUpperCase(),
    combo: stats.bestCombo,
    nearMisses: stats.nearMisses,
    flipThroughs: stats.flipThroughs,
  });
}
