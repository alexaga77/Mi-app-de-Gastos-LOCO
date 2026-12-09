import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { breakdown, categorySeries, monthRange, monthTotals, total, yearsOf } from '../../lib/stats.js';
import { MONTHS_SHORT, todayLocal, ym } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import CategoryIcon from '../../components/ui/CategoryIcon.jsx';
import { BarsChart } from './charts.jsx';

// Evolución de una categoría (o subcategoría) a lo largo de todo el historial
export default function CategoryHistory() {
  const { expenses, tree } = useApp();
  const [catId, setCatId] = useState(() => breakdown(expenses, tree)[0]?.id || tree.roots[0]?.id);
  const cat = tree.byId.get(catId);
  const list = useMemo(() => (catId ? categorySeries(expenses, tree, catId) : []), [expenses, tree, catId]);

  const current = ym(todayLocal());
  const months = useMemo(() => monthRange(expenses, current).slice(-24), [expenses, current]);
  const totals = useMemo(() => monthTotals(list), [list]);
  const years = useMemo(() => yearsOf(expenses), [expenses]);
  const allMonths = monthRange(expenses, current).length || 1;
  const subs = useMemo(() => (cat && !cat.parent_id ? breakdown(list, tree)[0]?.subs || [] : []), [list, tree, cat]);
  const t = total(list);
  const color = tree.colorOf(catId);

  return (
    <div className="space-y-4">
      <div className="card flex items-center gap-3 p-3">
        {cat && <CategoryIcon icon={tree.iconOf(catId)} color={color} />}
        <select value={catId || ''} onChange={e => setCatId(e.target.value)} className="field font-semibold" aria-label="Categoría">
          {tree.roots.map(r => [
            <option key={r.id} value={r.id}>{r.icon} {r.name}</option>,
            ...tree.subsOf(r.id).map(s => <option key={s.id} value={s.id}>{'    '}{r.name} › {s.name}</option>),
          ])}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Mini label="Total historial" value={eur(t, 0)} />
        <Mini label="Media al mes" value={eur(Math.round(t / allMonths), 0)} />
        <Mini label="Gastos" value={list.length.toLocaleString('es-ES')} />
      </div>

      <section className="card p-4">
        <h3 className="text-sm font-bold">Últimos 24 meses</h3>
        <p className="mb-2 text-xs text-slate-500">{tree.labelOf(catId)}</p>
        <BarsChart height="h-56" labels={months.map(m => `${MONTHS_SHORT[Number(m.slice(5, 7)) - 1]} ${m.slice(2, 4)}`)}
          series={[{ label: tree.nameOf(catId), data: months.map(m => totals.get(m) || 0), color }]} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <h3 className="mb-3 text-sm font-bold">Por año</h3>
          <YearBars years={years} list={list} color={color} />
        </section>
        {subs.length > 0 && (
          <section className="card p-4">
            <h3 className="mb-3 text-sm font-bold">Subcategorías (todo el historial)</h3>
            <ul className="space-y-2">
              {subs.map(s => (
                <li key={s.id} className="text-sm">
                  <div className="flex justify-between"><span className="font-semibold">{s.id === catId ? 'Sin subcategoría' : tree.nameOf(s.id)}</span><span className="tabular-nums">{eur(s.cents, 0)}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${(s.cents / subs[0].cents) * 100}%`, backgroundColor: color }} /></div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function YearBars({ years, list, color }) {
  const rows = years.map(y => ({ y, cents: total(list.filter(e => e.date.startsWith(`${y}-`))) }));
  const max = Math.max(1, ...rows.map(r => r.cents));
  return (
    <ul className="space-y-2">
      {rows.map(r => (
        <li key={r.y} className="grid grid-cols-[3rem_1fr_5.5rem] items-center gap-2 text-sm">
          <span className="font-semibold">{r.y}</span>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${(r.cents / max) * 100}%`, backgroundColor: color }} /></div>
          <span className="text-right tabular-nums">{eur(r.cents, 0)}</span>
        </li>
      ))}
    </ul>
  );
}

const Mini = ({ label, value }) => (
  <div className="card p-3">
    <div className="text-[11px] font-semibold text-slate-500">{label}</div>
    <div className="truncate text-lg font-extrabold tabular-nums">{value}</div>
  </div>
);
