import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base path ensures seamless hosting on GitHub Pages (subpath or custom domain)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          pdf: ['jspdf'],
          icons: ['lucide-react'],
        },
      },
    },
  },
});
