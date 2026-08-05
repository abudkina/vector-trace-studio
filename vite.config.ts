/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

/** На GitHub Pages — абсолютный base репозитория; локально — относительные пути */
const base = process.env.VITE_BASE || './';

export default defineConfig({
  base,
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/unit/**/*.{test,spec}.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/core/**/*.ts', 'src/utils/**/*.ts'],
    },
  },
});
