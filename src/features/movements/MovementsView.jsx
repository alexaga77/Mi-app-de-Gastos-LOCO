import { useDeferredValue, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useLedger } from '../../context/LedgerContext.jsx';
import { todayLocal, ym, addDays } from '../../lib/dates.js';
import { eur, parseCents } from '../../lib/money.js';
import { norm } from '../../lib/text.js';
import { popularTags } from '../../lib/tags.js';
import { firstDate } from '../../lib/stats.js';
import { autoGrain, buckets, has, labelOf, monthP, sameP } from '../../lib/period.js';
import { exportExcel } from '../../lib/excel.js';
import Icon from '../../components/ui/Icon.jsx';
import Modal from '../../components/ui/Modal.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ExpenseRow from '../../components/ExpenseRow.jsx';
import CategorySheet, { catsLabel, expandCats } from '../../components/CategorySheet.jsx';
import PeriodSheet from '../../components/period/PeriodSheet.jsx';
import TimeChart from '../../components/chart/TimeChart.jsx';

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

const SORTS = [['date', 'Más recientes'], ['old', 'Más antiguos'], ['high', 'Mayor importe'], ['low', 'Menor importe']];
const ORDER = { old: (a, b) => a.date.localeCompare(b.date), high: (a, b) => b.amount_cents - a.amount_cents, low: (a, b) => a.amount_cents - b.amount_cents };

// Lista por días con buscador y filtros. Sirve para gastos y, dentro de Ingresos, para ingresos
export default function MovementsView({ go }) {
  const { active, notify } = useApp();
  const L = useLedger();
  const { list: all, tree, openAdd } = L;
  const today = todayLocal();
  const whole = useMemo(() => ({ from: `${(firstDate(all) || today).slice(0, 7)}-01`, to: monthP(ym(today)).to }), [all, today]);
  const [q, setQ] = useState('');
  const [period, setPeriod] = useState(monthP(ym(today)));
  const [cats, setCats] = useState([]);
  const [tags, setTags] = useState([]);
  const [amount, setAmount] = useState([null, null]); // [desde, hasta] en céntimos
  const [sort, setSort] = useState('date');
  const [sheet, setSheet] = useState(null); // period | cats | tags | amount | sort
  const [limit, setLimit] = useState(PAGE);
  const query = useDeferredValue(norm(q));
  const allTags = useMemo(() => popularTags(all, 40), [all]);

  const filtered = useMemo(() => {
    const ids = cats.length ? expandCats(tree, cats) : null, [min, max] = amount;
    const rows = all.filter(e =>
      has(period, e.date) &&
      (!ids || ids.has(e.category_id)) &&
      (!tags.length || tags.some(t => e.tags?.includes(t))) &&
      (min == null || e.amount_cents >= min) && (max == null || e.amount_cents <= max) &&
      (!query || norm(`${e.note} ${tree.labelOf(e.category_id)} ${(e.tags || []).join(' ')} ${(e.amount_cents / 100).toFixed(2).replace('.', ',')}`).includes(query)));
    return ORDER[sort] ? rows.sort(ORDER[sort]) : rows;
  }, [all, period, cats, tags, amount, query, tree, sort]);

  const byAmount = sort === 'high' || sort === 'low';
  const days = useMemo(() => {
    const map = new Map();
    for (const e of filtered.slice(0, limit)) { const k = byAmount ? '' : e.date; if (!map.has(k)) map.set(k, []); map.get(k).push(e); }
    return [...map];
  }, [filtered, limit, byAmount]);
  const shape = useMemo(() => { const p = { from: period.from, to: period.to > today ? today : period.to }; return p.from <= p.to ? buckets(filtered, p, autoGrain(p)) : []; }, [filtered, period, today]);
  const sum = filtered.reduce((s, e) => s + e.amount_cents, 0);
  const isAll = sameP(period, whole);
  const anyFilter = q || cats.length || tags.length || amount.some(v => v != null) || !isAll;
  const clear = () => { setQ(''); setCats([]); setTags([]); setAmount([null, null]); setPeriod(whole); setSort('date'); };
  const amountLabel = amount[0] != null && amount[1] != null ? `${eur(amount[0], 0)} – ${eur(amount[1], 0)}` : amount[0] != null ? `Desde ${eur(amount[0], 0)}` : amount[1] != null ? `Hasta ${eur(amount[1], 0)}` : 'Importe';

  const doExport = async () => {
    await exportExcel([{ sheet: L.Many, list: filtered, tree }], `${L.many}-${active.name.toLowerCase().replace(/\s+/g, '-')}-${isAll ? 'todo' : labelOf(period).toLowerCase().replace(/[^\p{L}\d]+/gu, '-')}.xlsx`);
    notify(`Exportados ${filtered.length} ${L.many}`);
  };

  if (!all.length) return <EmptyState title={`Sin ${L.many} todavía`} text="Lo que apuntes aparecerá aquí, agrupado por días." action={<button className={L.btn} onClick={() => openAdd()}>Apuntar {L.one}</button>} />;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
        <input className="field min-h-12 pl-11 text-base" type="search" placeholder="Buscar nota, categoría, importe…" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar" />
      </div>
      <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filtros">
        <Filter icon="calendar" on={!isAll} onClick={() => setSheet('period')}>{isAll ? 'Todo el historial' : labelOf(period)}</Filter>
        <Filter icon="folder" on={cats.length} onClick={() => setSheet('cats')}>{cats.length ? catsLabel(tree, cats) : 'Categoría'}</Filter>
        <Filter icon="target" on={amount.some(v => v != null)} onClick={() => setSheet('amount')}>{amountLabel}</Filter>
        {allTags.length > 0 && <Filter icon="tag" on={tags.length} onClick={() => setSheet('tags')}>{tags.length ? tags.map(t => `#${t}`).join(' ') : 'Etiqueta'}</Filter>}
        <Filter icon="sort" on={sort !== 'date'} onClick={() => setSheet('sort')}>{SORTS.find(s => s[0] === sort)[1]}</Filter>
      </div>

      <section className="card p-4" aria-label="Resumen de lo filtrado">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-2xl font-extrabold tabular-nums tracking-tight">{eur(sum)}</div>
            <div className="text-sm text-slate-500">{filtered.length.toLocaleString('es-ES')} {filtered.length === 1 ? L.one : L.many}{filtered.length > 1 && ` · ${eur(Math.round(sum / filtered.length))} de media`}</div>
          </div>
          <div className="flex gap-1">
            {anyFilter && <button className="chart-btn whitespace-nowrap px-3 text-sm font-semibold" onClick={clear}>Ver todo</button>}
            <button className="chart-btn px-2.5" onClick={doExport} disabled={!filtered.length} aria-label="Descargar en Excel"><Icon name="download" className="size-4" /></button>
          </div>
        </div>
        {filtered.length > 1 && shape.length > 1 && (
          <div className="mt-2"><TimeChart height={120} points={shape} series={[{ key: 'f', label: L.Many, color: L.chart, data: shape.map(b => b.cents) }]} label="Reparto en el tiempo" zoom={shape.length > 14}
            onPick={i => shape[i].cents && setPeriod({ from: shape[i].from, to: shape[i].to })} /></div>
        )}
      </section>
      {L.kind === 'expenses' && (
        <button className="card flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 lg:hidden" onClick={() => go('reconcile')}>
          <Icon name="reconcile" className="size-5 text-brand-ink" />
          <span className="flex-1 text-sm font-semibold">Cuadrar con el banco</span>
          <Icon name="right" className="size-4 text-slate-400" />
        </button>
      )}

      {sheet === 'period' && <PeriodSheet value={period} onPick={setPeriod} onClose={() => setSheet(null)} />}
      {sheet === 'cats' && <CategorySheet value={cats} onPick={setCats} onClose={() => setSheet(null)} />}
      {sheet === 'amount' && <AmountSheet value={amount} btn={L.btn} onPick={setAmount} onClose={() => setSheet(null)} />}
      {sheet === 'tags' && (
        <Modal open title="Etiquetas" onClose={() => setSheet(null)} autoFocus={false} footer={<button className={`${L.btn} w-full`} onClick={() => setSheet(null)}>Listo</button>}>
          <div className="flex flex-wrap gap-2">{allTags.map(t => <button key={t} aria-pressed={tags.includes(t)} className={`chip ${tags.includes(t) ? ON : ''}`} onClick={() => setTags(s => (s.includes(t) ? s.filter(x => x !== t) : [...s, t]))}>#{t}</button>)}</div>
        </Modal>
      )}
      {sheet === 'sort' && (
        <Modal open title="Ordenar" onClose={() => setSheet(null)} autoFocus={false}>
          <ul>{SORTS.map(([id, label]) => <li key={id}><button aria-pressed={sort === id} className="flex min-h-12 w-full items-center justify-between rounded-xl px-3 text-left font-semibold hover:bg-slate-50" onClick={() => { setSort(id); setSheet(null); }}>{label}{sort === id && <Icon name="check" />}</button></li>)}</ul>
        </Modal>
      )}

      {!filtered.length ? (
        <EmptyState icon="🔎" title="Nada con estos filtros" text="Prueba otro periodo o quita algún filtro." action={<button className="btn-ghost" onClick={clear}>Quitar filtros</button>} />
      ) : (
        days.map(([date, list]) => (
          <section key={date} className="card overflow-hidden">
            {date && <h3 className="flex justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-2 text-xs font-bold text-slate-600">
              <span>{dayTitle(date)}</span>
              <span className="tabular-nums">{eur(list.reduce((s, e) => s + e.amount_cents, 0))}</span>
            </h3>}
            <ul className="divide-y divide-slate-100">{list.map(e => <ExpenseRow key={e.id} e={e} showDate={!date} />)}</ul>
          </section>
        ))
      )}
      {filtered.length > limit && <button className="btn-ghost w-full" onClick={() => setLimit(l => l + PAGE)}>Mostrar más ({filtered.length - limit} restantes)</button>}
    </div>
  );
}

const ON = 'border-slate-900 bg-slate-900 text-surface hover:bg-slate-900';
const Filter = ({ icon, on, onClick, children }) => (
  <button className={`chip max-w-60 ${on ? ON : ''}`} aria-haspopup="dialog" onClick={onClick}><Icon name={icon} className="size-4 shrink-0" /><span className="truncate">{children}</span></button>
);

const RANGES = [['Menos de 10 €', null, 1000], ['10 – 50 €', 1000, 5000], ['50 – 100 €', 5000, 10000], ['Más de 100 €', 10000, null]];
function AmountSheet({ value, btn, onPick, onClose }) {
  const text = v => (v == null ? '' : String(v / 100).replace('.', ','));
  const [min, setMin] = useState(text(value[0])), [max, setMax] = useState(text(value[1]));
  const num = s => { const c = parseCents(s); return Number.isFinite(c) ? Math.abs(c) : null; };
  const done = v => { onPick(v); onClose(); };
  const apply = e => { e.preventDefault(); const a = num(min), b = num(max); done(a != null && b != null && a > b ? [b, a] : [a, b]); };
  return (
    <Modal open title="Importe" onClose={onClose} autoFocus={false}>
      <div className="mb-4 flex flex-wrap gap-2">{RANGES.map(([label, a, b]) => <button key={label} className={`chip ${value[0] === a && value[1] === b ? ON : ''}`} onClick={() => done([a, b])}>{label}</button>)}</div>
      <form onSubmit={apply}>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="label">Desde (€)</span><input className="field text-base" inputMode="decimal" value={min} onChange={e => setMin(e.target.value)} placeholder="0" /></label>
          <label><span className="label">Hasta (€)</span><input className="field text-base" inputMode="decimal" value={max} onChange={e => setMax(e.target.value)} placeholder="Sin límite" /></label>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" className="btn-ghost" onClick={() => done([null, null])}>Cualquiera</button><button className={btn}>Aplicar</button></div>
      </form>
    </Modal>
  );
}
