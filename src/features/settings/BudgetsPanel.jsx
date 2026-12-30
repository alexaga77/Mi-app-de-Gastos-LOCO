import { useMemo } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { remove, save } from '../../db/mutations.js';
import { breakdown, inMonth } from '../../lib/stats.js';
import { todayLocal, ym } from '../../lib/dates.js';
import { centsToInput, eur, keypadToCents } from '../../lib/money.js';
import { Panel } from './Panel.jsx';
import Glyph from '../../components/ui/Glyph.jsx';

// Presupuestos silenciosos: solo una barra en Inicio, sin avisos ni notificaciones
export default function BudgetsPanel() {
  const { tree, budgets, expenses, pid } = useApp();
  const spent = useMemo(() => new Map(breakdown(inMonth(expenses, ym(todayLocal())), tree).map(r => [r.id, r.cents])), [expenses, tree]);

  const update = async (cat, text) => {
    const cents = keypadToCents(text);
    const current = budgets.find(b => b.category_id === cat.id);
    if (!cents) { if (current) await remove('budgets', current); return; }
    if (current?.amount_cents === cents) return;
    await save('budgets', { ...(current || {}), profile_id: pid, category_id: cat.id, amount_cents: cents });
  };

  return (
    <Panel id="budgets" icon="target" title="Presupuestos (silenciosos)">
      <p className="mb-3 text-sm text-slate-600">Opcional. Pon un tope mensual a las categorías que quieras vigilar: en Inicio verás la barra llenarse. Sin avisos.</p>
      <ul className="divide-y divide-slate-100">
        {tree.active.map(c => {
          const b = budgets.find(x => x.category_id === c.id);
          return (
            <li key={`${c.id}-${b?.amount_cents || 0}`} className="flex items-center gap-3 py-2">
              <Glyph icon={c.icon} color={c.color} className="size-5" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{c.name}</div>
                <div className="text-xs text-slate-500">Este mes: {eur(spent.get(c.id) || 0, 0)}</div>
              </div>
              <div className="relative w-28">
                <input className="field py-1.5 pr-12 text-right tabular-nums" inputMode="decimal" placeholder="—" defaultValue={centsToInput(b?.amount_cents)}
                  onBlur={e => update(c, e.target.value)} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} aria-label={`Presupuesto mensual de ${c.name}`} />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">€/mes</span>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
