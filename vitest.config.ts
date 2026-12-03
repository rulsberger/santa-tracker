import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { arcgisThemeVersionDefine } from './arcgis-theme-version.js';

export default defineConfig({
  plugins: [react()],
  define: arcgisThemeVersionDefine,
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./tests/setup/vitest-setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts', 'src/main.tsx', 'src/vite-env.d.ts'],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 85,
        statements: 90
      }
    },
    server: {
      deps: {
        inline: ['@arcgis/core', '@esri/calcite-components', '@arcgis/map-components']
      }
    }
  }
});
