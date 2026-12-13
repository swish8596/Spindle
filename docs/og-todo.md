# Картинка для соцсетей public/og.png

Сейчас в `public/og.png` лежит кадр зоны Moss из `?bench` (кольцо, мина и точки near-miss), снятый с canvas и ужатый до 256 цветов (148 кБ). Чтобы переснять, нужен скриншот 1200 × 630:

1. `npm run build && npm run preview`, открыть в Chrome `http://localhost:4173/?quality=high`.
2. DevTools → Toggle device toolbar (Cmd+Shift+M) → Responsive, размер 1200 × 630, DPR 1.
3. Начать забег и доехать до зоны Moss или Void, где есть кольцо с минами крупным планом. Удобно открыть `?bench`: бот едет сам, но после 62 с поверх появится панель замера — снимать раньше.
4. DevTools → Cmd+Shift+P → «Capture screenshot». Сохранить как `public/og.png`.
5. Проверить вес: лучше меньше 300 кБ (при необходимости пережать любым оптимизатором PNG).
6. Адрес сайта уже прописан в `index.html`; после деплоя og.png проверить карточку в https://www.opengraph.xyz/ или в отладчике ссылок Telegram (@WebpageBot).
