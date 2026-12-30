import { useState } from 'react';
import { useLedger } from '../context/LedgerContext.jsx';
import { useDrill } from '../context/DrillContext.jsx';
import { has, labelOf } from '../lib/period.js';
import { eur } from '../lib/money.js';
import CategoryIcon from './ui/CategoryIcon.jsx';
import Icon from './ui/Icon.jsx';

// Gasto (o ingreso) por categoría con su barra; toca para ver subcategorías y, con `period`, sus movimientos. Si hay presupuesto, la barra lo mide (sin avisos)
export default function CategoryBars({ rows, total, budgets = [], period }) {
  const { tree, many } = useLedger();
  const drill = useDrill();
  const show = (id, own) => drill({ title: `${tree.nameOf(id)} · ${labelOf(period)}`, match: e => has(period, e.date) && (own ? e.category_id === id : (tree.rootOf(e.category_id)?.id || 'none') === id) });
  const [open, setOpen] = useState(null);
  const max = Math.max(1, ...rows.map(r => r.cents));
  return (
    <ul className="divide-y divide-slate-100">
      {rows.map(r => {
        const cat = tree.byId.get(r.id);
        const budget = budgets.find(b => b.category_id === r.id)?.amount_cents;
        const ratio = budget ? r.cents / budget : r.cents / max;
        const tone = budget ? (ratio > 1 ? '#e11d48' : ratio >= 0.9 ? '#d97706' : cat?.color) : cat?.color;
        const expanded = open === r.id;
        return (
          <li key={r.id}>
            <button className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50" onClick={() => setOpen(expanded ? null : r.id)} aria-expanded={expanded}>
              <CategoryIcon icon={cat?.icon || '❔'} color={cat?.color || '#94a3b8'} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{cat?.name || 'Sin categoría'}</span>
                  <span className="shrink-0 text-sm font-bold tabular-nums">{eur(r.cents)}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, ratio * 100)}%`, backgroundColor: tone }} />
                  </div>
                  <span className="w-28 shrink-0 text-right text-[11px] tabular-nums text-slate-500">
                    {budget ? (ratio > 1 ? `+${eur(r.cents - budget, 0)} sobre ${eur(budget, 0)}` : `de ${eur(budget, 0)}`) : `${total ? Math.round((r.cents / total) * 100) : 0} %`}
                  </span>
                </div>
              </div>
              <Icon name="chevron" className={`size-4 shrink-0 text-slate-400 transition ${expanded ? 'rotate-180' : ''}`} />
            </button>
            {expanded && (
              <ul className="bg-slate-50/70 pb-2 pl-[4.25rem] pr-4">
                {r.subs.map(s => (
                  <li key={s.id}>
                    <button disabled={!period} onClick={() => show(s.id, true)} className="flex min-h-9 w-full items-center justify-between gap-2 text-left text-sm">
                      <span className="truncate text-slate-600">{s.id === r.id ? 'Sin subcategoría' : tree.nameOf(s.id)}</span>
                      <span className="tabular-nums text-slate-700">{eur(s.cents)}</span>
                    </button>
                  </li>
                ))}
                {period && <li><button className="link" style={{ color: 'var(--ledger)' }} onClick={() => show(r.id)}>Ver los {r.count} {many}</button></li>}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
