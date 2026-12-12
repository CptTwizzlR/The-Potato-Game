import { defineConfig } from 'vite';
// base './' gör att byggd version fungerar från valfri mapp (t.ex. GitHub Pages)
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 800 } }); // three.js är stort
