import { useDeferredValue, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { monthLabel, todayLocal, ym, addDays } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import { norm } from '../../lib/text.js';
import { popularTags } from '../../lib/tags.js';
import { monthRange } from '../../lib/stats.js';
import { exportExcel } from '../../lib/excel.js';
import Icon from '../../components/ui/Icon.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ExpenseRow from '../../components/ExpenseRow.jsx';

const PAGE = 150;
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

function dayTitle(iso) {
  const today = todayLocal();
  if (iso === today) return 'Hoy';
  if (iso === addDays(today, -1)) return 'Ayer';
  const [y, m, d] = iso.split('-').map(Number);
  const wd = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${wd.charAt(0).toUpperCase() + wd.slice(1)} ${d}/${String(m).padStart(2, '0')}${y !== Number(today.slice(0, 4)) ? `/${y}` : ''}`;
}

export default function MovementsView() {
  const { expenses, tree, active, openAdd, notify } = useApp();
  const [q, setQ] = useState('');
  const [month, setMonth] = useState(ym(todayLocal()));
  const [cat, setCat] = useState('');
  const [tag, setTag] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const query = useDeferredValue(norm(q));

  const months = useMemo(() => monthRange(expenses, ym(todayLocal())).reverse(), [expenses]);
  const tags = useMemo(() => popularTags(expenses, 30), [expenses]);

  const filtered = useMemo(() => {
    const catIds = cat ? new Set([cat, ...tree.subsOf(cat).map(s => s.id)]) : null;
    return expenses.filter(e =>
      (!month || e.date.startsWith(month)) &&
      (!catIds || catIds.has(e.category_id)) &&
      (!tag || e.tags?.includes(tag)) &&
      (!query || norm(`${e.note} ${tree.labelOf(e.category_id)} ${(e.tags || []).join(' ')} ${(e.amount_cents / 100).toFixed(2).replace('.', ',')}`).includes(query)));
  }, [expenses, month, cat, tag, query, tree]);

  const days = useMemo(() => {
    const map = new Map();
    for (const e of filtered.slice(0, limit)) { if (!map.has(e.date)) map.set(e.date, []); map.get(e.date).push(e); }
    return [...map];
  }, [filtered, limit]);
  const sum = filtered.reduce((s, e) => s + e.amount_cents, 0);
  const anyFilter = q || cat || tag || month;

  const doExport = async () => {
    await exportExcel(filtered, tree, `gastos-${active.name.toLowerCase().replace(/\s+/g, '-')}-${month || 'todo'}.xlsx`);
    notify(`Exportados ${filtered.length} gastos`);
  };

  if (!expenses.length) return <EmptyState title="Sin gastos todavía" text="Lo que apuntes aparecerá aquí, agrupado por días." action={<button className="btn-primary" onClick={() => openAdd()}>Apuntar gasto</button>} />;

  return (
    <div className="space-y-3">
      <div className="card space-y-2 p-3">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input className="field pl-9" type="search" placeholder="Buscar nota, categoría, importe…" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar" />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select className="field py-2" value={month} onChange={e => setMonth(e.target.value)} aria-label="Mes">
            <option value="">Todos los meses</option>
            {months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
          <select className="field py-2" value={cat} onChange={e => setCat(e.target.value)} aria-label="Categoría">
            <option value="">Todas las categorías</option>
            {tree.roots.map(r => [
              <option key={r.id} value={r.id}>{r.icon} {r.name}</option>,
              ...tree.subsOf(r.id).map(s => <option key={s.id} value={s.id}>{'    '}{s.name}</option>),
            ])}
          </select>
          <select className="field py-2" value={tag} onChange={e => setTag(e.target.value)} aria-label="Etiqueta">
            <option value="">Todas las etiquetas</option>
            {tags.map(t => <option key={t} value={t}>#{t}</option>)}
          </select>
        </div>
        <div className="flex items-center justify-between gap-2 pt-1 text-sm">
          <span className="text-slate-600"><b className="tabular-nums text-slate-900">{eur(sum)}</b> en {filtered.length} {filtered.length === 1 ? 'gasto' : 'gastos'}</span>
          <div className="flex gap-1">
            {anyFilter && <button className="btn-ghost min-h-9 px-3" onClick={() => { setQ(''); setCat(''); setTag(''); setMonth(''); }}>Ver todo</button>}
            <button className="btn-ghost min-h-9 px-3" onClick={doExport} disabled={!filtered.length}><Icon name="download" className="size-4" /> Excel</button>
          </div>
        </div>
      </div>

      {!filtered.length ? (
        <EmptyState icon="🔎" title="Nada con estos filtros" text="Prueba otro mes o quita algún filtro." />
      ) : (
        days.map(([date, list]) => (
          <section key={date} className="card overflow-hidden">
            <h3 className="flex justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-2 text-xs font-bold text-slate-600">
              <span>{dayTitle(date)}</span>
              <span className="tabular-nums">{eur(list.reduce((s, e) => s + e.amount_cents, 0))}</span>
            </h3>
            <ul className="divide-y divide-slate-100">{list.map(e => <ExpenseRow key={e.id} e={e} />)}</ul>
          </section>
        ))
      )}
      {filtered.length > limit && <button className="btn-ghost w-full" onClick={() => setLimit(l => l + PAGE)}>Mostrar más ({filtered.length - limit} restantes)</button>}
    </div>
  );
}
