/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.ts'],
    // тест контраста читает ui.css как текст (?raw); остальной CSS в тестах не нужен
    css: { include: [/ui\.css/] },
  },
});
