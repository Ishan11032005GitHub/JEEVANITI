import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, API and media requests go to the Node server on :4000.
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 800 }, // three.js is its own lazy-loaded chunk
  server: { proxy: { '/api': 'http://localhost:4000', '/media': 'http://localhost:4000' } },
});
