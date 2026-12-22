import { defineConfig } from 'vite';
import coopDevRelay from './tools/coop-dev-relay.mjs';
// base './' gör att byggd version fungerar från valfri mapp (t.ex. GitHub Pages)
// optimizeDeps: three och GLTFLoader förbuntas ihop så att dev-servern inte laddar två kopior av three
export default defineConfig({
  base: './',
  plugins: [coopDevRelay()],
  build: { chunkSizeWarningLimit: 800 }, // three.js är stort
  optimizeDeps: { include: ['three', 'three/examples/jsm/loaders/GLTFLoader.js'] },
});
