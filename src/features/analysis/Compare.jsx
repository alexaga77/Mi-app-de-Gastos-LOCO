import { useMemo, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { useDrill } from '../../context/DrillContext.jsx';
import { compareBreakdown, compareMany, firstDate, runningTotal, total, yearsOf } from '../../lib/stats.js';
import { MONTHS_FULL, todayLocal } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import { pickYears, yearColor } from '../../lib/years.js';
import { autoGrain, buckets, comparisons, daysIn, has, inPeriod, kindOf, labelOf, longDate, shortOf } from '../../lib/period.js';
import { figures, movers } from '../../lib/insights.js';
import Card from '../../components/ui/Card.jsx';
import Delta from '../../components/ui/Delta.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import PeriodBar from '../../components/period/PeriodBar.jsx';
import PeriodSheet from '../../components/period/PeriodSheet.jsx';
import TimeChart from '../../components/chart/TimeChart.jsx';
import CompareTable from '../compare/CompareTable.jsx';
import MultiTable from '../compare/MultiTable.jsx';
import PeriodRanking from '../compare/PeriodRanking.jsx';
import YearPicker from '../compare/YearPicker.jsx';
import { Pill } from '../compare/Pill.jsx';
import Movers from './Movers.jsx';

// Cualquier periodo contra el anterior, contra otros años o contra el que se elija
export default function Compare({ period, setPeriod, cmp, setCmp }) {
  const L = useLedger();
  const drill = useDrill();
  const { list, tree } = L;
  const today = todayLocal(), first = firstDate(list);
  const [fair, setFair] = useState(true);
  const [picking, setPicking] = useState(false);
  const [view, setView] = useState('running'); // running | each

  const base = Number(period.from.slice(0, 4));
  const years = useMemo(() => yearsOf(list), [list]);
  const canYears = daysIn(period) <= 366;
  const mode = cmp.mode === 'custom' && !cmp.period ? 'prev' : cmp.mode === 'years' && !canYears ? 'prev' : cmp.mode;
  const going = has(period, today) && period.to > today; // el periodo va a medias

  const model = useMemo(() => {
    const picked = pickYears(years, base, cmp.years);
    const others = comparisons(period, mode === 'years' ? { mode, years: picked } : { mode, period: cmp.period }, today, fair).filter(o => o.p.from <= today);
    const a = { p: going && fair ? { from: period.from, to: today } : period, full: period };
    const lists = [a, ...others].map(o => inPeriod(list, o.p));
    const many = others.length > 1;
    const colorOf = o => (many ? yearColor(years, base, Number(o.full.from.slice(0, 4)), L.years) : L.years[0]);
    const label = o => (mode === 'years' && ['month', 'year'].includes(kindOf(period)) ? o.full.from.slice(0, 4) : shortOf(o.full));
    const why = o => (o.p.to < first ? 'sin datos todavía' : o.p.from < `${first.slice(0, 7)}-01` ? `hay datos desde ${MONTHS_FULL[Number(first.slice(5, 7)) - 1].toLowerCase()} de ${first.slice(0, 4)}` : o.p.to > today ? 'aún en curso' : '');
    return {
      lists, many,
      base: { key: 'a', label: label(a), color: L.chart, total: total(lists[0]), ...a },
      others: others.map((o, i) => ({ key: `${o.full.from}${o.full.to}`, label: label(o), color: colorOf(o), total: total(lists[i + 1]), partial: why(o), ...o })),
    };
  }, [list, period, cmp, mode, fair, years, base, today, first, going, L.chart, L.years]);

  const { lists, others, many } = model, all = [model.base, ...others], b = others[0];
  const rows = useMemo(() => (many ? compareMany(lists, tree) : compareBreakdown(lists[0], lists[1] || [], tree)), [lists, many, tree]);

  // Los periodos se superponen por posición: día 5 con día 5, marzo con marzo
  const grain = autoGrain(period);
  const chart = useMemo(() => {
    const own = all.map(o => buckets(list, o.full, grain));
    const longest = own.reduce((m, x) => (x.length > m.length ? x : m));
    const month = kindOf(period) === 'month', year = kindOf(period) === 'year';
    return {
      points: longest.map((x, i) => ({ tick: month ? String(i + 1) : year ? x.tick.slice(0, 3) : (own[0][i] || x).tick, title: month ? `Día ${i + 1}` : year ? MONTHS_FULL[i] : (own[0][i] || x).title })),
      own: own[0],
      series: all.map((o, k) => {
        const values = own[k].map(x => x.cents), known = own[k].map(x => x.from <= today && x.to >= first);
        const data = (view === 'running' ? runningTotal(values, values.length) : values).map((v, i) => (known[i] ? v : null));
        return { key: o.key, label: o.label, color: o.color, data: [...data, ...Array(longest.length - data.length).fill(null)] };
      }),
    };
  }, [model, grain, view]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lo que más empuja la diferencia: contra el único periodo, o contra la media de los completos
  const solid = others.map((o, i) => [o, lists[i + 1]]).filter(([o]) => !o.partial);
  const against = solid.length ? solid : others.map((o, i) => [o, lists[i + 1]]).slice(0, 1);
  const moved = useMemo(() => movers(lists[0], against.flatMap(([, l]) => l), tree, Math.max(1, against.length)), [lists, tree]); // eslint-disable-line react-hooks/exhaustive-deps
  const versus = against.length > 1 ? `la media de ${against.length} periodos` : against[0]?.[0].label;

  const each = { day: 'Por día', week: 'Por semana', month: 'Por mes', quarter: 'Por trimestre', year: 'Por año' }[grain];
  const until = going && fair ? ` hasta el ${longDate(today)}` : '';
  const open = o => drill({ title: labelOf(o.p), match: e => has(o.p, e.date) });

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-3">
        <PeriodBar value={period} onChange={setPeriod} />
        <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center" role="group" aria-label="Contra qué comparar">
          <span className="mr-1 hidden text-sm text-slate-500 sm:inline">contra</span>
          <Pill on={mode === 'prev'} onClick={() => setCmp({ ...cmp, mode: 'prev' })}>Anterior</Pill>
          <Pill on={mode === 'years'} disabled={!canYears} onClick={() => setCmp({ ...cmp, mode: 'years' })}>Otros años</Pill>
          <Pill on={mode === 'custom'} onClick={() => setPicking(true)}>{mode === 'custom' ? shortOf(cmp.period) : 'Elegir…'}</Pill>
        </div>
        {mode === 'years' && <YearPicker base={base} years={years} sel={cmp.years} onChange={y => setCmp({ ...cmp, years: y })} />}
        {going && (
          <button role="switch" aria-checked={fair} onClick={() => setFair(!fair)} className="flex min-h-10 w-full items-center gap-3 rounded-xl bg-slate-50 px-3 text-left text-sm">
            <span className={`flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition ${fair ? 'bg-slate-900' : 'bg-slate-300'}`}><span className={`size-5 rounded-full bg-surface shadow transition ${fair ? 'translate-x-4' : ''}`} /></span>
            <span><b>A la misma altura</b> <span className="text-slate-500">(todos hasta el {longDate(today)})</span></span>
          </button>
        )}
      </div>
      {picking && <PeriodSheet title="Comparar contra…" value={cmp.period || b?.full || period} onPick={p => setCmp({ ...cmp, mode: 'custom', period: p })} onClose={() => setPicking(false)} />}

      <PeriodRanking title={`${L.Many} de ${labelOf(period).toLowerCase()}${until}`} base={model.base} others={others} onOpen={open} />
      {b && Math.abs(daysIn(model.base.p) / daysIn(b.p) - 1) > 0.15 && <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">No duran lo mismo ({daysIn(model.base.p)} y {daysIn(b.p)} días): para una comparación justa, mira la media al día en «Cara a cara».</p>}

      <Card title={view === 'running' ? L.words.cumulative : `${L.Many} ${each.toLowerCase()}`} sub="Cada línea empieza el primer día de su periodo"
        action={<Segmented value={view} onChange={setView} label="Cómo verlo" options={[{ value: 'running', label: 'Suma' }, { value: 'each', label: each }]} />}>
        <TimeChart {...chart} label={`${L.Many}: ${all.map(o => o.label).join(' y ')}`} type={view === 'running' || all.length > 2 ? 'lines' : 'bars'} zoom expandable
          onPick={i => { const x = chart.own[i]; if (x) drill({ title: x.title, match: e => has(x, e.date) }); }} />
      </Card>

      {b && moved.length > 0 && <Movers rows={moved} versus={versus} onOpen={id => drill({ title: `${tree.nameOf(id)} · ${labelOf(period)}`, match: e => has(model.base.p, e.date) && (tree.rootOf(e.category_id)?.id || 'none') === id })} />}
      {b && <HeadToHead a={model.base} b={b} list={list} today={today} />}

      <Card title="Por categoría" flush>
        {many ? <MultiTable rows={rows} periods={all} /> : <CompareTable rows={rows} labelA={model.base.label} labelB={b?.label || '—'} />}
      </Card>
    </div>
  );
}

// Las mismas medidas en los dos periodos
function HeadToHead({ a, b, list, today }) {
  const { Many, upIsGood, words } = useLedger();
  const [x, y] = [a, b].map(o => figures(list, o.p, today));
  const n = v => v.toLocaleString('es-ES');
  const rows = [
    ['Media al día', x.perDay, y.perDay, v => eur(v)],
    [Many, x.count, y.count, n],
    ['Media por apunte', x.ticket, y.ticket, v => eur(v)],
    ['El más grande', x.max, y.max, v => eur(v, 0)],
    [`Días ${words.quiet}`, x.quiet, y.quiet, n, !upIsGood],
  ];
  return (
    <Card title="Cara a cara" flush>
      <table className="w-full text-sm tabular-nums">
        <thead><tr className="text-right text-xs text-slate-500"><th className="px-4 pb-2 text-left font-semibold sm:px-5"><span className="sr-only">Medida</span></th><th className="px-2 pb-2 font-semibold">{a.label}</th><th className="px-2 pb-2 font-semibold">{b.label}</th><th className="px-4 pb-2 font-semibold sm:px-5">Cambio</th></tr></thead>
        <tbody className="divide-y divide-slate-100 border-t border-slate-100">
          {rows.map(([label, va, vb, f, good]) => (
            <tr key={label} className="text-right"><th scope="row" className="px-4 py-2.5 text-left font-semibold text-slate-600 sm:px-5">{label}</th><td className="px-2 font-bold">{f(va)}</td><td className="px-2 text-slate-600">{f(vb)}</td><td className="px-4 sm:px-5">{vb > 0 ? <Delta now={va} before={vb} upIsGood={good} /> : '—'}</td></tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
