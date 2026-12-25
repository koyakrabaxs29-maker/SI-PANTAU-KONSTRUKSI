import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// [Oultra29] Proxy /api ke backend lokal sipantau-api saat development
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:4010',
        changeOrigin: true,
      },
    },
  },
});