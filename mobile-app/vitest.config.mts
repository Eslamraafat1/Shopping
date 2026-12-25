import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/** Only pure modules are tested here: nothing under tests/ may import React Native. */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
