import { useEffect, useState } from 'react';
import { loadChunk } from '../../lib/loadChunk.js';

// Pantalla que se descarga al abrirla. Si no llega, avisa y la app sigue en pie
export default function LazyOverlay({ load, onFail, ...props }) {
  const [View, setView] = useState(null);
  useEffect(() => {
    let on = true;
    loadChunk(load).then(m => on && setView(() => m.default)).catch(err => { console.warn(err); if (on) onFail(); });
    return () => { on = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return View && <View {...props} />;
}
