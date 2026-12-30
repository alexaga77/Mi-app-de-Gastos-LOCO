import { useEffect, useRef, useState } from 'react';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Número que llega a su valor con una transición corta (sin animar la primera vez) */
export function useTween(target, ms = 260) {
  const [v, setV] = useState(target);
  const now = useRef(target);
  useEffect(() => {
    const from = now.current;
    if (from === target) return;
    if (calm()) { now.current = target; setV(target); return; }
    let raf;
    const t0 = performance.now();
    const tick = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 3;
      now.current = k === 1 ? target : from + (target - from) * e;
      setV(now.current);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}
