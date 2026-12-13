/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // порог Vite считает несжатый размер; по правилу проекта код делится при основном JS > 700 кБ gzip
    // (сейчас около 1170 кБ без сжатия и 322 кБ gzip, docs/perf-log.md)
    chunkSizeWarningLimit: 1500,
  },
  test: {
    include: ['tests/**/*.test.ts'],
    // тест контраста читает ui.css как текст (?raw); остальной CSS в тестах не нужен
    css: { include: [/ui\.css/] },
  },
});
