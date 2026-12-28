import { useMemo } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { heatmap } from '../../lib/stats.js';
import { MONTHS_FULL, MONTHS_SHORT, todayLocal } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import { heatColor } from './heat.js';

// Todo el historial de un vistazo: meses en filas, años en columnas. Más oscuro = más importe
export default function HistoryHeatmap({ onPickMonth }) {
  const { list, kind, many } = useLedger();
  const today = todayLocal();
  const { years, grid, max, min } = useMemo(() => heatmap(list, today.slice(0, 7)), [list, today]);
  const cols = [...years].reverse();
  const future = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}` > today.slice(0, 7);
  const yearTotal = y => grid.get(y).reduce((s, v) => s + v, 0);
  const monthsWithData = y => grid.get(y).filter((v, m) => !future(y, m)).length || 1;

  return (
    <section className={`card overflow-hidden ${kind === 'incomes' ? 'heat-income' : ''}`}>
      <div className="p-4 pb-2">
        <h3 className="text-sm font-bold">Historial completo</h3>
        <p className="text-xs text-slate-500">Tus {many}: cada casilla es un mes. Toca una para compararla.</p>
      </div>
      <div className="overflow-x-auto px-2 pb-3">
        <table className="w-full border-separate border-spacing-1 text-xs">
          <thead>
            <tr><th className="sticky left-0 bg-surface" />{cols.map(y => <th key={y} className="px-1 py-1 text-sm font-bold">{y}</th>)}</tr>
          </thead>
          <tbody>
            {MONTHS_SHORT.map((label, m) => (
              <tr key={label}>
                <th scope="row" className="sticky left-0 bg-surface pr-1 text-left font-semibold text-slate-500">{label}</th>
                {cols.map(y => {
                  const v = grid.get(y)[m];
                  if (future(y, m)) return <td key={y} className="h-9 min-w-16 rounded-lg border border-dashed border-slate-200" />;
                  const isNow = `${y}-${String(m + 1).padStart(2, '0')}` === today.slice(0, 7);
                  const { bg, fg } = isNow ? { bg: 'var(--color-surface)', fg: kind === 'incomes' ? 'var(--color-income-ink)' : 'var(--color-brand-ink)' } : heatColor(v, max, min);
                  return (
                    <td key={y} className="p-0">
                      <button onClick={() => onPickMonth(`${y}-${String(m + 1).padStart(2, '0')}`)} title={`${MONTHS_FULL[m]} ${y}: ${eur(v)}${isNow ? ' (en curso)' : ''}`}
                        className={`h-9 w-full min-w-16 rounded-lg px-1 font-semibold tabular-nums transition ring-1 ring-inset ring-black/5 hover:ring-2 hover:ring-slate-900/30 dark:ring-white/5 ${isNow ? `border-2 border-dashed ${kind === 'incomes' ? 'border-income-ink' : 'border-brand'}` : ''}`} style={{ backgroundColor: bg, color: fg }}>
                        {v ? Math.round(v / 100).toLocaleString('es-ES') : '—'}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="sticky left-0 bg-surface pr-1 pt-2 text-left text-slate-500">Total</th>
              {cols.map(y => <td key={y} className="pt-2 text-center text-sm font-extrabold tabular-nums">{eur(yearTotal(y), 0)}</td>)}
            </tr>
            <tr>
              <th scope="row" className="sticky left-0 bg-surface pr-1 text-left leading-tight text-slate-500">Media<br />/mes</th>
              {cols.map(y => <td key={y} className="text-center font-semibold tabular-nums text-slate-600">{eur(Math.round(yearTotal(y) / monthsWithData(y)), 0)}</td>)}
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-500">
        Menos
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map(f => <span key={f} className="h-3 w-5 rounded" style={{ backgroundColor: heatColor(min + f * (max - min) || 1, max, min).bg }} />)}
        Más<span className="basis-full sm:ml-auto sm:basis-auto">En euros. Borde discontinuo: mes en curso.</span>
      </div>
    </section>
  );
}
