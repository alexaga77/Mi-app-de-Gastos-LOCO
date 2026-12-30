// Carga piezas de la app bajo demanda. Tras publicar, el navegador puede haber guardado
// una copia mala del archivo: si falla, refresca la caché y lo pide con otra dirección.
export const chunkUrl = message => /https?:\/\/\S+?\.js/.exec(message || '')?.[0] ?? null;

const importUrl = url => import(/* @vite-ignore */ url);

export async function loadChunk(importer, retry = importUrl) {
  try {
    return await importer();
  } catch (err) {
    const url = chunkUrl(err?.message);
    if (!url) return importer();
    const deps = [...document.querySelectorAll('link[rel=modulepreload]')].map(l => l.href);
    await Promise.all([...new Set([url, ...deps])].map(u => fetch(u, { cache: 'reload' })));
    return retry(`${url}?r=${Date.now()}`);
  }
}
