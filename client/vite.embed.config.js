import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
const CDN = {
  react: 'https://cdn.jsdelivr.net/npm/react@18.3.1/+esm',
  'react/jsx-runtime': 'https://cdn.jsdelivr.net/npm/react@18.3.1/jsx-runtime/+esm',
  'react-dom/client': 'https://cdn.jsdelivr.net/npm/react-dom@18.3.1/client/+esm',
  three: 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js',
};
const shim = {
  name: 'jvh-shims',
  enforce: 'pre',
  resolveId(src, importer) {
    if (src === 'react-router-dom') return path.resolve('embed/shim-router.jsx');
    if (importer && /\/lib\/api(\.js)?$/.test(src)) return path.resolve('embed/shim-api.js');
    return null;
  },
};
export default defineConfig({
  plugins: [shim, react({ jsxRuntime: 'automatic' })],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'embed-dist', emptyOutDir: true, minify: true, cssCodeSplit: false,
    lib: { entry: 'embed/main.jsx', formats: ['es'], fileName: () => 'jv-hero.js' },
    rollupOptions: { external: Object.keys(CDN), output: { paths: CDN } },
  },
});
