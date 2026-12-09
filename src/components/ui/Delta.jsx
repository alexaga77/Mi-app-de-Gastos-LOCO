import { change, pct, signedEur } from '../../lib/money.js';

// Variación de gasto: más gasto en rojo, menos en verde. Siempre con texto, no solo color
export default function Delta({ now, before, mode = 'pct', className = '' }) {
  if (!before && !now) return null;
  const diff = now - before;
  const up = diff > 0;
  const text = mode === 'eur' || !before ? signedEur(diff) : pct(change(now, before));
  const tone = diff === 0 ? 'bg-slate-100 text-slate-600' : up ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700';
  return (
    <span className={`inline-flex items-center gap-0.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${tone} ${className}`}>
      <span aria-hidden="true">{diff === 0 ? '=' : up ? '▲' : '▼'}</span>
      <span className="sr-only">{up ? 'más' : 'menos'}</span>
      {text}
    </span>
  );
}
