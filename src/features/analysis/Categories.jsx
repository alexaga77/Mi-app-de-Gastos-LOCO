import { useMemo, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { useDrill } from '../../context/DrillContext.jsx';
import { breakdown, categorySeries, monthRange, monthTotals, total, yearsOf } from '../../lib/stats.js';
import { todayLocal, ym } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import { buckets, comparisons, has, inPeriod, labelOf, yearP } from '../../lib/period.js';
import { figures, frequent } from '../../lib/insights.js';
import Card from '../../components/ui/Card.jsx';
import CategoryIcon from '../../components/ui/CategoryIcon.jsx';
import Delta from '../../components/ui/Delta.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import PeriodBar from '../../components/period/PeriodBar.jsx';
import Spark from '../../components/chart/Spark.jsx';
import TimeChart from '../../components/chart/TimeChart.jsx';
import { Tile } from './Evolution.jsx';

const SORTS = [{ value: 'total', label: 'Total' }, { value: 'change', label: 'Cambio' }, { value: 'count', label: 'Veces' }];

export default function Categories({ period, setPeriod, initialCat }) {
  const { list, tree, many } = useLedger();
  const today = todayLocal();
  const [cat, setCat] = useState(initialCat || null);
  const [sort, setSort] = useState('total');
  const now = useMemo(() => breakdown(inPeriod(list, period), tree), [list, period, tree]);
  const prev = useMemo(() => comparisons(period, { mode: 'prev' }, today)[0].p, [period, today]);
  const before = useMemo(() => new Map(breakdown(inPeriod(list, prev), tree).map(r => [r.id, r.cents])), [list, prev, tree]);
  const months = useMemo(() => monthRange(list, ym(today)).slice(-18), [list, today]);
  const sparks = useMemo(() => {
    const at = new Map(months.map((m, i) => [m, i])), out = new Map();
    for (const e of list) {
      const i = at.get(ym(e.date)), id = tree.rootOf(e.category_id)?.id || 'none';
      if (i == null) continue;
      if (!out.has(id)) out.set(id, Array(months.length).fill(0));
      out.get(id)[i] += e.amount_cents;
    }
    return out;
  }, [list, tree, months]);

  if (cat) return <Detail id={cat} onBack={() => { setCat(null); window.scrollTo({ top: 0 }); }} period={period} setPeriod={setPeriod} pick={setCat} />;

  const sum = total(inPeriod(list, period));
  const rows = [...now].sort((a, b) => (sort === 'count' ? b.count - a.count : sort === 'change' ? Math.abs(b.cents - (before.get(b.id) || 0)) - Math.abs(a.cents - (before.get(a.id) || 0)) : b.cents - a.cents));
  return (
    <div className="space-y-4">
      <div className="card p-3"><PeriodBar value={period} onChange={setPeriod} /></div>
      <Card flush>
        <div className="px-4 pt-4 sm:px-5">
          <div className="flex items-baseline justify-between gap-2"><span className="text-3xl font-extrabold tabular-nums tracking-tight">{eur(sum, 0)}</span><span className="text-xs text-slate-500">cambio frente a {labelOf(prev).toLowerCase()}</span></div>
          <div className="mt-3 flex h-4 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">{now.map(r => <span key={r.id} style={{ flexGrow: r.cents, minWidth: 2, backgroundColor: tree.colorOf(r.id) }} />)}</div>
          <Segmented className="my-4" value={sort} onChange={setSort} options={SORTS} label="Ordenar por" />
        </div>
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {rows.map(r => (
            <li key={r.id}>
              <button disabled={r.id === 'none'} onClick={() => { setCat(r.id); window.scrollTo({ top: 0 }); }} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5">
                <CategoryIcon icon={tree.iconOf(r.id)} color={tree.colorOf(r.id)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{tree.nameOf(r.id)}</span>
                  <span className="block text-xs text-slate-500">{Math.round((r.cents / sum) * 100)} % · {r.count} {r.count === 1 ? 'vez' : 'veces'}</span>
                </span>
                <span className="max-[380px]:hidden"><Spark data={sparks.get(r.id) || [0]} color={tree.colorOf(r.id)} width={64} /></span>
                <span className="shrink-0 text-right"><span className="block text-sm font-bold tabular-nums">{eur(r.cents, 0)}</span><Delta now={r.cents} before={before.get(r.id) || 0} /></span>
              </button>
            </li>
          ))}
        </ul>
        {!rows.length && <p className="px-4 py-8 text-center text-sm text-slate-500">Sin {many} en este periodo.</p>}
      </Card>
    </div>
  );
}

function Detail({ id, onBack, period, setPeriod, pick }) {
  const { list: all, tree, Many, words } = useLedger();
  const drill = useDrill();
  const today = todayLocal(), color = tree.colorOf(id), parent = tree.byId.get(id)?.parent_id;
  const list = useMemo(() => categorySeries(all, tree, id), [all, tree, id]);
  const months = useMemo(() => { const m = monthRange(all, ym(today)); return { from: `${m[0]}-01`, to: today }; }, [all, today]);
  const bins = useMemo(() => buckets(list, months, 'month'), [list, months]);
  const own = useMemo(() => inPeriod(list, period), [list, period]);
  const f = figures(list, period, today), share = total(inPeriod(all, period));
  const subs = parent ? [] : breakdown(own, tree)[0]?.subs || [];
  const top = frequent(own, 6);
  const years = yearsOf(all), byYear = years.map(y => total(inPeriod(list, yearP(y)))), max = Math.max(1, ...byYear);
  const ids = new Set(list.map(e => e.category_id));
  return (
    <div className="space-y-4">
      <div className="card flex items-center gap-2 p-3">
        <button className="icon-btn" onClick={parent ? () => pick(parent) : onBack} aria-label="Volver"><Icon name="left" /></button>
        <CategoryIcon icon={tree.iconOf(id)} color={color} />
        <h2 className="min-w-0 flex-1 truncate text-lg font-extrabold">{tree.nameOf(id)}</h2>
        <button className="chip" onClick={() => drill({ title: tree.nameOf(id), match: e => ids.has(e.category_id) })}>Ver todo</button>
      </div>
      <Card title="Todo el historial" sub="Mes a mes. Amplía para ver más de cerca">
        <TimeChart points={bins} series={[{ key: id, label: tree.nameOf(id), color, data: bins.map(b => b.cents) }]} label={`${tree.nameOf(id)} por mes`} zoom expandable
          onPick={i => drill({ title: `${tree.nameOf(id)} · ${bins[i].title}`, match: e => has(bins[i], e.date) && ids.has(e.category_id) })} />
      </Card>
      <div className="card p-3"><PeriodBar value={period} onChange={setPeriod} /></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Total" value={eur(f.cents, 0)} sub={share ? `${((f.cents / share) * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 })} % de tus ${Many.toLowerCase()}` : ''} />
        <Tile label="Media al mes" value={eur(f.perMonth, 0)} />
        <Tile label="Veces" value={f.count} sub={f.count > 1 ? `cada ${Math.max(1, Math.round(f.days / f.count))} días` : ''} />
        <Tile label="Media por apunte" value={eur(f.ticket)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {subs.length > 0 && (
          <Card title="Subcategorías">
            <ul className="space-y-1">{subs.map(s => (
              <li key={s.id}><Bar label={s.id === id ? 'Sin subcategoría' : tree.nameOf(s.id)} cents={s.cents} max={subs[0].cents} color={color} onClick={s.id === id ? undefined : () => pick(s.id)} /></li>
            ))}</ul>
          </Card>
        )}
        <Card title="Por año"><ul className="space-y-1">{years.map((y, i) => <li key={y}><Bar label={String(y)} cents={byYear[i]} max={max} color={color} onClick={() => setPeriod(yearP(y))} /></li>)}</ul></Card>
        {top.length > 0 && (
          <Card title="Lo que más se repite" sub="Por la nota que escribes">
            <ul className="divide-y divide-slate-100">{top.map(t => <li key={t.key} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="min-w-0 truncate font-semibold">{t.note}</span><span className="shrink-0 tabular-nums text-slate-600">{t.count} × {eur(t.avg)}</span></li>)}</ul>
          </Card>
        )}
        <Card title={words.max}><p className="text-sm text-slate-600">{(() => { const b = bins.reduce((m, x) => (x.cents > m.cents ? x : m)); return <><b className="text-lg text-slate-900">{eur(b.cents, 0)}</b> en {b.title.toLowerCase()}</>; })()}</p></Card>
      </div>
    </div>
  );
}

export function Bar({ label, cents, max, color, onClick, value }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag onClick={onClick} className={`-mx-2 block w-[calc(100%+1rem)] rounded-lg px-2 py-1.5 text-left text-sm ${onClick ? 'transition hover:bg-slate-50' : ''}`}>
      <span className="flex justify-between gap-2"><span className="truncate font-semibold">{label}</span><span className="tabular-nums">{value ?? eur(cents, 0)}</span></span>
      <span className="mt-1 block h-2 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full transition-[width] duration-300" style={{ width: `${(cents / max) * 100}%`, backgroundColor: color }} /></span>
    </Tag>
  );
}
