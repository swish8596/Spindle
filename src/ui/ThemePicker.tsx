// Выбор темы оформления в окне настроек. Сцена сразу плавно перекрашивается.
import { THEMES } from '../scene/palettes';
import { useTheme } from './theme';

export function ThemePicker() {
  const theme = useTheme((s) => s.theme);
  const setTheme = useTheme((s) => s.setTheme);
  return (
    <div
      role="group"
      aria-label="Тема оформления"
      style={{
        display: 'flex',
        gap: 8,
        flexWrap: 'wrap',
        justifyContent: 'flex-start',
      }}
    >
      {THEMES.map((t, i) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={i === theme}
          onClick={() => setTheme(i)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            minHeight: 44,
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
