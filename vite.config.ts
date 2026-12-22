import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        orbital: resolve(__dirname, 'orbital.html'),
        superspore: resolve(__dirname, 'superspore.html'),
      },
    },
  },
});
