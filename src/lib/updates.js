import { registerPlugin, WebView } from '@capacitor/core';
import { isNative } from './native.js';

// Actualizaciones sin Play Store, desde gastos.tebimedia.com:
// 1) la web nueva se baja en segundo plano (zip), se descomprime en el móvil y se estrena al volver a abrir la app
// 2) si hace falta un APK nuevo (cambios nativos), se avisa con un enlace de descarga
// Red de seguridad: si una versión descargada no arranca, la app vuelve sola a la del APK (LiveBundlePlugin.java)
export const SITE = 'https://gastos.tebimedia.com';
const MANIFEST = `${SITE}/updates/latest.json`;
const Live = registerPlugin('LiveBundle');
const K = { current: 'mg_bundle_id', pending: 'mg_bundle_pending', bad: 'mg_bundle_bad' };
const dirOf = id => `bundles/${id}`;

/** ¿Toca bajar este paquete? Solo si el APK instalado es igual o más nuevo que el que pide */
export function bundleDecision(manifest, current, nativeBuild, bad = '') {
  const b = manifest?.bundle;
  if (!b?.id || !b.url || b.id === current || b.id === bad) return 'none';
  if (nativeBuild < (b.minNativeBuild || 0)) return 'needs-apk';
  return 'download';
}

export const apkOutdated = (manifest, nativeBuild) => !!manifest?.apk?.versionCode && nativeBuild < manifest.apk.versionCode;

/** La app arrancó bien: confirma la versión. Si el móvil tuvo que deshacer una, se apunta para no repetirla */
export async function markReady() {
  if (!isNative) return;
  const { reverted } = await Live.confirm();
  if (reverted) localStorage.setItem(K.bad, reverted);
  // Con un APK nuevo, Capacitor vuelve a la web del APK: entonces no hay versión descargada en uso
  const { path } = await WebView.getServerBasePath();
  if (reverted || !String(path || '').includes('bundles/')) localStorage.removeItem(K.current);
  else await WebView.persistServerBasePath(); // por si la recarga cortó el guardado al estrenarla
  cleanOldBundles(localStorage.getItem(K.current)).catch(() => {});
}

/** Al arrancar: si hay una versión descargada esperando, se estrena (la app se recarga una vez) */
export async function applyPendingBundle() {
  if (!isNative) return false;
  const id = localStorage.getItem(K.pending);
  if (!id) return false;
  localStorage.removeItem(K.pending);
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  const { uri } = await Filesystem.getUri({ directory: Directory.Data, path: dirOf(id) });
  await Live.beginTrial({ id });
  localStorage.setItem(K.current, id);
  await WebView.setServerBasePath({ path: decodeURIComponent(uri.replace(/^file:\/\//, '')) });
  await WebView.persistServerBasePath();
  return true;
}

/** Baja el zip, lo descomprime y lo deja listo para el próximo arranque */
async function downloadBundle(bundle) {
  const [{ Filesystem, Directory }, { unzipSync }] = await Promise.all([import('@capacitor/filesystem'), import('fflate')]);
  const res = await fetch(bundle.url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
  if (!files['index.html']) throw new Error('Paquete sin index.html');
  const dir = dirOf(bundle.id);
  await Filesystem.rmdir({ directory: Directory.Data, path: dir, recursive: true }).catch(() => {});
  for (const [path, data] of Object.entries(files)) {
    if (path.endsWith('/')) continue;
    await Filesystem.writeFile({ directory: Directory.Data, path: `${dir}/${path}`, data: toBase64(data), recursive: true });
  }
  localStorage.setItem(K.pending, bundle.id);
}

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function cleanOldBundles(keep) {
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  const { files } = await Filesystem.readdir({ directory: Directory.Data, path: 'bundles' }).catch(() => ({ files: [] }));
  const pending = localStorage.getItem(K.pending);
  for (const f of files) if (f.name !== keep && f.name !== pending) await Filesystem.rmdir({ directory: Directory.Data, path: dirOf(f.name), recursive: true });
}

/** Comprueba novedades. Devuelve { apk } si hay un APK nuevo que instalar a mano. Sin internet, no hace nada */
export async function checkUpdates() {
  if (!isNative || !navigator.onLine) return null;
  const { App } = await import('@capacitor/app');
  const manifest = await (await fetch(`${MANIFEST}?t=${Date.now()}`, { cache: 'no-store' })).json();
  const nativeBuild = Number((await App.getInfo()).build) || 0;
  const current = localStorage.getItem(K.pending) || localStorage.getItem(K.current) || 'builtin';
  const decision = bundleDecision(manifest, current, nativeBuild, localStorage.getItem(K.bad) || '');
  if (decision === 'download') await downloadBundle(manifest.bundle);
  return apkOutdated(manifest, nativeBuild) || decision === 'needs-apk' ? { apk: manifest.apk } : null;
}

// Una sola comprobación por arranque, compartida por quien la pida
let pending = null;
export const updateCheck = () => (pending ??= checkUpdates().catch(() => null));
