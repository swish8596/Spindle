import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { countListeners, isBench } from './platform/bench';

const search = new URLSearchParams(window.location.search);
// до первого рендера, чтобы видеть все слушатели приложения
if (isBench(window.location.search) || search.has('debug')) countListeners();

const root = document.getElementById('root');
if (!root) throw new Error('Нет элемента #root');

createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
