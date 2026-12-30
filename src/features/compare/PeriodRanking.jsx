import { change, eur, pct, signedEur } from '../../lib/money.js';
import { averageOf } from '../../lib/periods.js';
import Amount from '../../components/ui/Amount.jsx';
import Delta from '../../components/ui/Delta.jsx';

// Un periodo contra varios: titular, barras y cuánto cambia frente a cada uno.
// base y others: { key, label, color, total, partial? } — partial explica por qué no entra en la media
export default function PeriodRanking({ base, others, title, onOpen }) {
  const avg = averageOf(others);
  const max = Math.max(1, ...[base, ...others].map(p => p.total));
  const diff = avg ? base.total - avg.cents : 0;
  const partials = others.filter(p => p.partial);
  return (
    <section className="card p-4 sm:p-5" aria-label={title}>
      <div className="text-xs font-semibold text-slate-500">{title}</div>
      <div className="mt-0.5 text-3xl font-extrabold tabular-nums tracking-tight sm:text-4xl"><Amount cents={base.total} /></div>
      {avg && avg.cents > 0 && (
        <p className="mt-1 text-sm text-slate-600">
          <b className="text-slate-900">{signedEur(diff)}</b> ({pct(change(base.total, avg.cents))}) frente a {avg.n === 1 ? others.find(p => !p.partial).label : `la media de ${avg.n} periodos`}: {eur(avg.cents, 0)}
        </p>
      )}
      <ul className="mt-4 space-y-3">
        {[base, ...others].map((p, i) => (
          <li key={p.key}>
            <button disabled={!onOpen} onClick={() => onOpen(p)} className="block w-full text-left">
              <div className="flex min-h-6 items-center gap-2 text-sm">
                <span className={i ? 'font-semibold text-slate-600' : 'font-extrabold'}>{p.label}</span>
                {p.partial && <span className="text-xs text-slate-500">*</span>}
                <span className="ml-auto font-bold tabular-nums">{eur(p.total, 0)}</span>
                <span className="w-[4.75rem] shrink-0 text-right">{i > 0 && p.total > 0 && <Delta now={base.total} before={p.total} />}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${(p.total / max) * 100}%`, backgroundColor: p.color }} />
              </div>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">
        El porcentaje es lo que cambia {base.label} frente a cada uno. Toca una barra para ver sus movimientos.
        {partials.map(p => ` * ${p.label}: ${p.partial}${avg ? ', no cuenta en la media' : ''}.`).join('')}
      </p>
    </section>
  );
}
