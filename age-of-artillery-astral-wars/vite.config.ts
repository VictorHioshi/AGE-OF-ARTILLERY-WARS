import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { host: true, port: 5173 },
  build: {
    // Arte con nombre estable; código y estilos con huella.
    rollupOptions: { output: { assetFileNames: (a) => (a.names?.[0]?.endsWith('.webp') ? 'assets/[name][extname]' : 'assets/[name]-[hash][extname]') } }, target: 'es2020', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
