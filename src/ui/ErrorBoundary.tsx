// Глобальный перехват ошибок React: вместо белой страницы — экран с кнопкой перезапуска.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useT } from './settingsStore';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Spindle: ошибка интерфейса', error, info.componentStack);
  }

  render() {
    return this.state.failed ? <Crashed /> : this.props.children;
  }
}

function Crashed() {
  const t = useT();
  return (
    <div id="ui">
      <div className="center">
        <div className="panel" role="alert">
          <h2 className="panel-title">{t('errorTitle')}</h2>
          <p>{t('errorText')}</p>
          {/* полная перезагрузка: состояние сцены и звука после исключения не восстановить */}
          <button type="button" className="btn btn-primary" onClick={() => location.reload()}>
            {t('reload')}
          </button>
        </div>
      </div>
    </div>
  );
}
