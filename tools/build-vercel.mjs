// Bygg två separata spel från samma deploy. Vanliga spelet använder orörda
// sparnycklar; ändringarna i playtest/ appliceras bara på en tillfällig kopia.
import { build } from 'vite';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const folder = join(root, 'playtest');

await build({ root });
const mainHtml = join(dist, 'index.html');
writeFileSync(mainHtml, readFileSync(mainHtml, 'utf8').replace('</body>',
  '<script src="./admin-playtest-entry.js" defer></script>\n</body>'));
cpSync(join(folder, 'entry.js'), join(dist, 'admin-playtest-entry.js'));

const temp = mkdtempSync(join(tmpdir(), 'potato-hosted-playtest-'));
try {
  cpSync(join(root, 'src'), join(temp, 'src'), { recursive: true });
  cpSync(join(root, 'index.html'), join(temp, 'index.html'));
  symlinkSync(join(root, 'node_modules'), join(temp, 'node_modules'), 'dir');
  for (const patch of readdirSync(folder).filter(n => n.endsWith('.patch')).sort()) {
    execFileSync('git', ['apply', '--no-index', join(folder, patch)], { cwd: temp, stdio: 'inherit' });
  }
  const html = join(temp, 'index.html');
  writeFileSync(html, readFileSync(html, 'utf8').replace('<head>', '<head>\n<meta name="robots" content="noindex">')
    .replace('<title>The Potato Game</title>', '<title>The Potato Game · Admin Playtest</title>'));
  await build({
    root: temp,
    configFile: false,
    publicDir: false,
    base: '/admin-playtest/',
    define: { 'import.meta.env.VITE_HOSTED_PLAYTEST': '"1"', 'import.meta.env.VITE_PRIVATE_PLAYTEST': '"1"' },
    build: { outDir: join(dist, 'admin-playtest'), emptyOutDir: true, chunkSizeWarningLimit: 1200 },
  });
} finally {
  rmSync(temp, { recursive: true, force: true });
}

// Fristående testlabb på en egen URL. Ingen ingång läggs till i main eller Admin Playtest.
await build({
  root: join(root, 'bulk-preview'),
  configFile: false,
  publicDir: false,
  base: '/bulk-preview/',
  define: {'import.meta.env.VITE_BULK_BUILD_PREVIEW':JSON.stringify(process.env.VERCEL_ENV==='preview'?'1':'0')},
  build: { outDir: join(dist, 'bulk-preview'), emptyOutDir: true, chunkSizeWarningLimit: 1200 },
});
