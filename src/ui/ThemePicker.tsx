// Выбор темы оформления на временных экранах. Сцена сразу плавно перекрашивается.
// TODO(этап 9): перенести в настройки финального интерфейса.
import { THEMES } from '../scene/palettes';
import { useTheme } from './theme';

export function ThemePicker() {
  const theme = useTheme((s) => s.theme);
  const setTheme = useTheme((s) => s.setTheme);
  return (
    <div
      role="group"
      aria-label="Тема оформления"
      // оверлей прозрачен для касаний, а кнопкам они нужны
      style={{
        display: 'flex',
        gap: 8,
        flexWrap: 'wrap',
        justifyContent: 'center',
        pointerEvents: 'auto',
      }}
    >
      {THEMES.map((t, i) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={i === theme}
          onClick={(e) => {
            setTheme(i);
            // после клика мышью фокус не нужен, иначе пробел нажмёт кнопку вместо старта
            if (e.detail > 0) e.currentTarget.blur();
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '8px 14px',
            borderRadius: 999,
            border: `2px solid ${i === theme ? t.zones[0]!.accent : 'rgba(255, 255, 255, 0.25)'}`,
            background: t.zones[0]!.bg,
            color: 'inherit',
            font: 'inherit',
            cursor: 'pointer',
          }}
        >
          {/* по точке на зону: цвет акцента каждой палитры темы */}
          <span aria-hidden style={{ display: 'flex', gap: 3 }}>
            {t.zones.map((z, k) => (
              <span
                key={k}
                style={{ width: 8, height: 8, borderRadius: '50%', background: z.accent }}
              />
            ))}
          </span>
          {t.name}
        </button>
      ))}
    </div>
  );
}
