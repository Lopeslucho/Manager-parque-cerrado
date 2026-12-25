// Construcción para publicar en claude.ai: los mismos fuentes en pocos archivos (allí cada archivo se sube por separado).
// Uso: npm run publicar:armar  → deja todo en dist/
import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config';

export default mergeConfig(base, defineConfig({
  build: {
    cssCodeSplit: false,
    rolldownOptions: {
      output: {
        entryFileNames: 'assets/juego.js', chunkFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]',
        codeSplitting: {
          groups: [
            { name: 'tres', test: /node_modules[\\/](three|postprocessing|n8ao)/, priority: 50 },
            { name: 'mundo3d', test: /src[\\/]render[\\/]/, priority: 40 },
            { name: 'motor', test: /src[\\/]core[\\/]engine[\\/]/, priority: 30 },
            { name: 'textos', test: /src[\\/]content[\\/]/, priority: 20 },
            { name: 'base', test: /node_modules|src[\\/](core|app|audio)[\\/]/, priority: 10 },
            { name: 'pantallas', test: /src[\\/]ui[\\/]/, priority: 5 },
          ],
        },
      },
    },
  },
}));
