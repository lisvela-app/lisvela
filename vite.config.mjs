import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { demoServer } from './scripts/demo-server.mjs';
import { downloadServer } from './scripts/download-server.mjs';

export default defineConfig({
  base: process.env.LISVELA_BASE_PATH || '/',
  plugins: [demoServer(), downloadServer()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        app: fileURLToPath(new URL('./app.html', import.meta.url)),
        auth: fileURLToPath(new URL('./auth.html', import.meta.url)),
        privacy: fileURLToPath(new URL('./privacy.html', import.meta.url)),
        support: fileURLToPath(new URL('./support.html', import.meta.url)),
      },
    },
  },
});
