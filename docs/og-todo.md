# Картинка для соцсетей public/og.png

Сгенерировать её без зависимостей не получилось: подпись нечем нарисовать без шрифта, а живой кадр игры выглядит лучше синтетики. Нужен скриншот 1200 × 630.

1. `npm run build && npm run preview`, открыть в Chrome `http://localhost:4173/?quality=high`.
2. DevTools → Toggle device toolbar (Cmd+Shift+M) → Responsive, размер 1200 × 630, DPR 1.
3. Начать забег и доехать до зоны Moss или Void, где есть кольцо с минами крупным планом. Удобно открыть `?bench`: бот едет сам, но после 62 с поверх появится панель замера — снимать раньше.
4. DevTools → Cmd+Shift+P → «Capture screenshot». Сохранить как `public/og.png`.
5. Проверить вес: лучше меньше 300 кБ (при необходимости пережать любым оптимизатором PNG).
6. После деплоя заменить `https://example.com/` в `index.html` (`og:url`, `og:image`, `twitter:image`) на настоящий адрес и проверить карточку в https://www.opengraph.xyz/ или в отладчике ссылок Telegram (@WebpageBot).
