import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: { alias: { '@core': r('./src/core'), '@render': r('./src/render'), '@audio': r('./src/audio'), '@ui': r('./src/ui'), '@app': r('./src/app') } },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500, modulePreload: { polyfill: false } },
  test: { exclude: [...configDefaults.exclude, '**/dist/**', 'tools/borradores/**'] },
});
