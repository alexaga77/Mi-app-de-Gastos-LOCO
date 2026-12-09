import { useEffect, useState } from 'react';
import { SITE, updateCheck } from '../lib/updates.js';

// Aviso cuando hay un APK nuevo que instalar (lo demás se actualiza solo)
export default function UpdateBanner() {
  const [apk, setApk] = useState(null);
  useEffect(() => {
    updateCheck().then(r => setApk(r?.apk || null));
  }, []);
  if (!apk) return null;
  return (
    <a href={apk.url || `${SITE}/descargar/`} target="_blank" rel="noreferrer"
      className="col-span-full flex items-center gap-3 rounded-2xl border border-brand/30 bg-brand-soft p-4 text-brand-ink">
      <span className="text-2xl" aria-hidden="true">⬇️</span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">Hay una versión nueva de la app</span>
        <span className="block text-sm opacity-80">{apk.notes || 'Toca para descargarla e instalarla.'}</span>
      </span>
    </a>
  );
}
