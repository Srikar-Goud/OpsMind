import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/server/data/**',
        '**/backend/**',
      ],
    },
    port: 5173,
    proxy: { '/api': 'http://localhost:8787' },
  },
});
