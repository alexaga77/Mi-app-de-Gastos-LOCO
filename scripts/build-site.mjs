// Construye la web de gastos.tebimedia.com en site/:
//   /            landing          /app/        versión web de la app
//   /descargar/  el APK           /updates/    actualizaciones automáticas (live update)
// Uso: npm run build:site   (luego: npx wrangler pages deploy site --project-name mis-gastos)
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { zipSync } from 'fflate';

const SITE_URL = 'https://gastos.tebimedia.com';
const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const at = p => join(root, p);
const run = cmd => execSync(cmd, { cwd: root, stdio: 'inherit' });

// Versión nativa (versionCode del APK): un paquete solo se aplica en APKs iguales o más nuevos
const gradle = readFileSync(at('android/app/build.gradle'), 'utf8');
const versionCode = Number(gradle.match(/versionCode\s+(\d+)/)?.[1] || 1);
const pkg = JSON.parse(readFileSync(at('package.json'), 'utf8'));
const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
const bundleId = `${pkg.version}-${stamp}`;

rmSync(at('site'), { recursive: true, force: true });
run('npx vite build');
cpSync(at('dist'), at('site/app'), { recursive: true });
// Sin esto, Cloudflare Pages responde con la landing (200) a un archivo que no existe, y el navegador la guarda como si fuera la app
writeFileSync(at('site/app/assets/404.html'), '<!doctype html><title>404</title>No existe\n');
run('npx vite build --config landing/vite.config.js');
writeFileSync(at('site/assets/404.html'), '<!doctype html><title>404</title>No existe\n');

// Paquete de actualización: el contenido de dist/ en un zip (index.html en la raíz)
const files = {};
const walk = dir => readdirSync(dir).forEach(n => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) walk(p); else files[relative(at('dist'), p).replaceAll('\\', '/')] = readFileSync(p);
});
walk(at('dist'));
mkdirSync(at('site/updates/bundles'), { recursive: true });
writeFileSync(at(`site/updates/bundles/${bundleId}.zip`), zipSync(files, { level: 9 }));

// Primero el firmado (asistente de Android Studio o gradle), y si no hay, el de pruebas
const apkSrc = ['android/app/release/app-release.apk', 'android/app/build/outputs/apk/release/app-release.apk', 'android/app/build/outputs/apk/debug/app-debug.apk'].map(at).find(existsSync);
if (apkSrc?.includes('debug')) console.warn('\n⚠ Usando el APK de pruebas (debug). Para Alex, genera el firmado: Build > Generate Signed App Bundle or APK.\n');
if (apkSrc) {
  mkdirSync(at('site/descargar'), { recursive: true });
  cpSync(apkSrc, at('site/descargar/mis-gastos.apk'));
} else {
  console.warn('\n⚠ No hay APK compilado: genera uno en Android Studio (Build > Build APK) y vuelve a ejecutar.\n');
}

writeFileSync(at('site/updates/latest.json'), JSON.stringify({
  bundle: { id: bundleId, url: `${SITE_URL}/updates/bundles/${bundleId}.zip`, minNativeBuild: versionCode },
  apk: { versionCode, url: `${SITE_URL}/descargar/mis-gastos.apk`, notes: 'Toca para descargarla e instalarla.' },
}, null, 2));
console.log(`\n✓ site/ listo · paquete ${bundleId} · APK versionCode ${versionCode}${apkSrc ? '' : ' (sin APK)'}`);
