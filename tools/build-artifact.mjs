// Bygger spelet till EN fristående HTML-fil för artifacten: dist-artifact/index.html.
// Kör: npm run artifact. Publicera sedan filen från disk med publish_files
// (as: index.html, path: <repo>/dist-artifact/index.html). Läs aldrig in den färdiga filen i
// konversationen, den är flera MB stor.
import { build } from 'vite';
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = resolve(root, 'node_modules/.artbuild');
const out = resolve(root, 'dist-artifact');
rmSync(tmp, { recursive: true, force: true });

// Lib-bygge som IIFE: three blir extern (global THREE från cdnjs r128), allt annat buntas.
await build({
  root, configFile: false, logLevel: 'warn',
  define: { 'import.meta.env.DEV': 'false', 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: tmp, emptyOutDir: true, minify: true, cssCodeSplit: false,
    lib: { entry: resolve(root, 'src/main.js'), formats: ['iife'], name: 'PotatoGame', fileName: () => 'game.js' },
    rollupOptions: { external: ['three'], output: { globals: { three: 'THREE' } } },
  },
});

const js = readFileSync(resolve(tmp, 'game.js'), 'utf8').replace(/<\/script/gi, '<\\/script');
const cssFile = readdirSync(tmp).find((f) => f.endsWith('.css'));
const css = cssFile ? readFileSync(resolve(tmp, cssFile), 'utf8') : '';

// Modellerna som data-URL:er (models.js läser window.__MODELS före models/<namn>.glb).
const mdir = resolve(root, 'public/models');
const models = {};
for (const f of readdirSync(mdir).filter((f) => f.endsWith('.glb')).sort()) {
  models[f.replace(/\.glb$/, '')] = 'data:model/gltf-binary;base64,' + readFileSync(resolve(mdir, f)).toString('base64');
}

let html = readFileSync(resolve(root, 'index.html'), 'utf8');
const tail = `<script>window.__MODELS=${JSON.stringify(models)};</script>\n`
  + '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>\n'
  + `<script>${js}</script>`;
html = html.replace(/<script type="module" src="\/src\/main\.js"><\/script>/, () => tail);
if (!html.includes('window.__MODELS')) throw new Error('Hittade inte <script type="module" src="/src/main.js"> i index.html');
html = html.replace('</head>', () => `<style>${css}</style>\n</head>`);

mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, 'index.html'), html);
const kb = (n) => Math.round(n / 1024) + ' kB';
console.log(`dist-artifact/index.html  ${kb(html.length)} (js ${kb(js.length)}, css ${kb(css.length)}, ${Object.keys(models).length} modeller)`);
if (/sell all/i.test(js)) console.warn('VARNING: "sell all" finns i bygget (Otto vill inte ha bulksälj).');
