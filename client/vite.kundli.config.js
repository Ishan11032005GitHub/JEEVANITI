import { defineConfig, mergeConfig } from 'vite';
import path from 'node:path';
import base from './vite.embed.config.js';
// Shopify embed of the 3D Kundli page -> shopify/assets/jv-kundli.js (React + three from jsDelivr, astronomy-engine bundled).
const bits = {
  name: 'jvk-bits', enforce: 'pre',
  resolveId(src, importer) { return importer && /pages\/Kundli\.jsx$/.test(importer) && /components\/Bits$/.test(src) ? path.resolve('embed/shim-bits.jsx') : null; },
};
export default mergeConfig(base, defineConfig({
  plugins: [bits],
  build: { outDir: 'embed-dist-kundli', lib: { entry: 'embed/kundli.jsx', formats: ['es'], fileName: () => 'jv-kundli.js' }, rollupOptions: { output: { inlineDynamicImports: true } } },
}));
