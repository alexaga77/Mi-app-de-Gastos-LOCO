import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' para que funcione dentro del APK de Capacitor
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 1000 },
  test: { environment: 'node', exclude: ['**/node_modules/**', '_obsoleto/**'] },
});
