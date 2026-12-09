import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Landing de gastos.tebimedia.com. Se construye en site/ (la app web va en site/app)
export default defineConfig({
  root: __dirname,
  base: '/',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../site', emptyOutDir: false },
});
