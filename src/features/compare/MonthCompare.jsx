import { useMemo, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { compareBreakdown, compareMany, cumulative, firstDate, inMonth, monthRange, total, upToDay, yearsOf } from '../../lib/stats.js';
import { monthLabel, MONTHS_SHORT, nextMonth, prevMonth, todayLocal, ym } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import { pickYears, yearColor } from '../../lib/years.js';
import Stepper from '../../components/ui/Stepper.jsx';
import Delta from '../../components/ui/Delta.jsx';
import CompareTable from './CompareTable.jsx';
import MultiTable from './MultiTable.jsx';
import PeriodRanking from './PeriodRanking.jsx';
import { Pill } from './Pill.jsx';
import YearPicker from './YearPicker.jsx';
import { CumulativeChart } from './charts.jsx';

export default function MonthCompare({ initialMonth, sel, setSel }) {
  const L = useLedger();
  const { list: all, tree } = L;
  const today = todayLocal(), current = ym(today);
  const [a, setA] = useState(initialMonth || current);
  const [mode, setMode] = useState('prev'); // prev | year | custom
  const [custom, setCustom] = useState(prevMonth(prevMonth(current)));
  const ya = Number(a.slice(0, 4)), mm = a.slice(5);
  const years = useMemo(() => yearsOf(all), [all]);
  // Meses con los que se compara: uno, o el mismo mes de varios años (los que aún no han llegado se saltan)
  const others = useMemo(() => {
    if (mode === 'prev') return [prevMonth(a)];
    if (mode === 'custom') return [custom];
    const months = pickYears(years, ya, sel).map(y => `${y}-${mm}`);
    const past = months.filter(m => m <= current);
    return past.length ? past : [`${ya - 1}-${mm}`];
  }, [mode, a, custom, years, ya, mm, sel, current]);
  const b = others[0], many = others.length > 1;

  const isCurrent = a === current;
  const [sameDay, setSameDay] = useState(true);
  const day = isCurrent && sameDay ? Number(today.slice(8, 10)) : 31;

  const months = useMemo(() => monthRange(all, current).reverse(), [all, current]);
  const listA = useMemo(() => upToDay(inMonth(all, a), day), [all, a, day]);
  const lists = useMemo(() => others.map(m => upToDay(inMonth(all, m), day)), [all, others, day]);
  const listB = lists[0];
  const rows = useMemo(() => (many ? compareMany([listA, ...lists], tree) : compareBreakdown(listA, listB, tree)), [many, listA, lists, listB, tree]);
  const tA = total(listA), tB = total(listB);

  const start = firstDate(all)?.slice(0, 7) || a;
  const periodA = { key: a, label: String(ya), color: L.chart, total: tA };
  const periods = others.map((m, i) => {
    const y = Number(m.slice(0, 4));
    return { key: m, label: String(y), color: many ? yearColor(years, ya, y, L.years) : L.years[0], total: total(lists[i]),
      partial: m < start ? 'sin datos todavía' : m === current && day === 31 ? 'mes en curso' : '' };
  });

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Stepper label={monthLabel(a)} onPrev={() => setA(prevMonth(a))} onNext={() => setA(nextMonth(a))} canPrev={a > (months.at(-1) || a)} canNext={a < current} />
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="text-slate-500">contra</span>
            <Pill on={mode === 'prev'} onClick={() => setMode('prev')}>Mes anterior</Pill>
            <Pill on={mode === 'year'} onClick={() => setMode('year')}>Otros años</Pill>
            <select value={mode === 'custom' ? custom : ''} onChange={e => { setCustom(e.target.value); setMode('custom'); }} aria-label="Otro mes"
              className={`min-h-9 rounded-full border px-3 text-sm font-semibold outline-none ${mode === 'custom' ? L.on : 'border-slate-200 bg-surface text-slate-600'}`}>
              <option value="" disabled>Otro mes…</option>
              {months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
          </div>
        </div>
        {mode === 'year' && <YearPicker base={ya} years={years} sel={sel} onChange={setSel} />}
      </div>

      {many ? (
        <PeriodRanking title={`${L.Many} de ${monthLabel(a).toLowerCase()}${day < 31 ? ` hasta el día ${day}` : ''}`} base={periodA} others={periods} />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Figure color={L.chart} label={monthLabel(a)} value={tA} />
          <Figure color={L.years[0]} label={monthLabel(b)} value={tB} delta={<Delta now={tA} before={tB} />} />
        </div>
      )}
      {isCurrent && (
        <label className="flex items-center gap-2 px-1 text-sm text-slate-600">
          <input type="checkbox" checked={sameDay} onChange={e => setSameDay(e.target.checked)} className="size-4 accent-brand" />
          Comparar solo hasta el día {today.slice(8, 10).replace(/^0/, '')} (lo justo con un mes a medias)
        </label>
      )}

      <section className="card p-4">
        <h3 className="text-sm font-bold">{L.words.cumulative}</h3>
        <p className="mb-2 text-xs text-slate-500">Dónde ibas cada día del mes</p>
        <CumulativeChart label={`${L.words.cumulative} por día`} series={[
          { label: many ? String(ya) : monthLabel(a), data: cumulative(all, a, isCurrent ? Number(today.slice(8, 10)) : 31), color: L.chart },
          ...periods.map(p => ({ label: many ? p.label : monthLabel(p.key), data: cumulative(all, p.key, p.key === current ? Number(today.slice(8, 10)) : 31), color: p.color })),
        ]} />
      </section>

      <section className="card overflow-hidden">
        <h3 className="px-4 pt-4 text-sm font-bold">Por categoría</h3>
        {many ? <MultiTable rows={rows} periods={[periodA, ...periods]} />
          : <CompareTable rows={rows} labelA={monthLabel(a)} labelB={monthLabel(b)} shortA={`${MONTHS_SHORT[Number(a.slice(5, 7)) - 1]} ${a.slice(2, 4)}`} />}
      </section>
    </div>
  );
}

export function Figure({ color, label, value, delta, sub }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500"><span className="size-2 rounded-full" style={{ backgroundColor: color }} />{label}</div>
      <div className="mt-1 text-2xl font-extrabold tabular-nums tracking-tight sm:text-3xl">{eur(value, 0)}</div>
      {(delta || sub) && <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">{delta}{sub}</div>}
    </div>
  );
}
