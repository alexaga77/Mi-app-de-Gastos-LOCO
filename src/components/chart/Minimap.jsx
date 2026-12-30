import { useMemo, useRef } from 'react';

const H = 36, EDGE = 18;

// Todo el historial en pequeño: arrastra el recuadro para moverte y sus bordes para ampliar
export default function Minimap({ series, n, win: [a, b], width, onWin, padL, padR }) {
  const W = width - padL - padR, drag = useRef(null);
  const path = useMemo(() => {
    const v = Array.from({ length: n }, (_, i) => series.reduce((s, k) => s + Math.max(0, k.data[i] || 0), 0));
    const max = Math.max(1, ...v), w = W / n;
    return v.map((c, i) => (c ? `M${(i * w).toFixed(1)} ${H}V${(H - 3 - (c / max) * (H - 6)).toFixed(1)}H${((i + 1) * w - Math.min(1, w * 0.2)).toFixed(1)}V${H}Z` : '')).join('');
  }, [series, n, W]);
  const x0 = (a / n) * W, x1 = (b / n) * W;

  const down = e => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left - padL;
    const part = Math.abs(x - x0) < EDGE && x < (x0 + x1) / 2 ? 'left' : Math.abs(x - x1) < EDGE ? 'right' : 'move';
    // Tocar fuera del recuadro lo lleva allí
    const out = part === 'move' && (x < x0 || x > x1), c = (x / W) * n, half = (b - a) / 2;
    if (out) onWin([c - half, c + half]);
    drag.current = { part, x: e.clientX, a: out ? c - half : a, b: out ? c + half : b };
  };
  const move = e => {
    const d = drag.current;
    if (!d) return;
    const dx = ((e.clientX - d.x) / W) * n;
    onWin(d.part === 'left' ? [Math.max(0, Math.min(d.b - 4, d.a + dx)), d.b] : d.part === 'right' ? [d.a, Math.min(n, Math.max(d.a + 4, d.b + dx))] : [d.a + dx, d.b + dx]);
  };
  const end = () => { drag.current = null; };

  return (
    <svg width="100%" height={H + 4} className="mt-1 block cursor-grab touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} aria-hidden="true">
      <g transform={`translate(${padL} 2)`}>
        <rect width={W} height={H} rx="6" fill="var(--color-slate-100)" />
        <path d={path} fill="var(--chart-ref)" opacity="0.65" />
        <rect x={x0} width={Math.max(8, x1 - x0)} height={H} rx="6" fill="var(--chart-tick)" fillOpacity="0.16" stroke="var(--chart-legend)" strokeWidth="1.5" />
        {[x0, x1].map((x, i) => <rect key={i} x={x - 2.5} y={H / 2 - 8} width="5" height="16" rx="2.5" fill="var(--chart-legend)" />)}
      </g>
    </svg>
  );
}
