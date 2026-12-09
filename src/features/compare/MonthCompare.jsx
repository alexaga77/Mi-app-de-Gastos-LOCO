import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { compareBreakdown, cumulative, inMonth, monthRange, sameMonthLastYear, total, upToDay } from '../../lib/stats.js';
import { monthLabel, MONTHS_SHORT, prevMonth, todayLocal, ym } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import Stepper from '../../components/ui/Stepper.jsx';
import Delta from '../../components/ui/Delta.jsx';
import CompareTable from './CompareTable.jsx';
import { CumulativeChart, SERIES } from './charts.jsx';

const nextMonth = m => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`; };

export default function MonthCompare({ initialMonth }) {
  const { expenses, tree } = useApp();
  const today = todayLocal(), current = ym(today);
  const [a, setA] = useState(initialMonth || current);
  const [mode, setMode] = useState('prev'); // prev | year | custom
  const [custom, setCustom] = useState(prevMonth(prevMonth(current)));
  const b = mode === 'prev' ? prevMonth(a) : mode === 'year' ? sameMonthLastYear(a) : custom;

  const isCurrent = a === current;
  const [sameDay, setSameDay] = useState(true);
  const day = isCurrent && sameDay ? Number(today.slice(8, 10)) : 31;

  const months = useMemo(() => monthRange(expenses, current).reverse(), [expenses, current]);
  const listA = useMemo(() => upToDay(inMonth(expenses, a), day), [expenses, a, day]);
  const listB = useMemo(() => upToDay(inMonth(expenses, b), day), [expenses, b, day]);
  const rows = useMemo(() => compareBreakdown(listA, listB, tree), [listA, listB, tree]);
  const tA = total(listA), tB = total(listB);

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <Stepper label={monthLabel(a)} onPrev={() => setA(prevMonth(a))} onNext={() => setA(nextMonth(a))} canPrev={a > (months.at(-1) || a)} canNext={a < current} />
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-slate-500">contra</span>
          <Pill on={mode === 'prev'} onClick={() => setMode('prev')}>Mes anterior</Pill>
          <Pill on={mode === 'year'} onClick={() => setMode('year')}>Mismo mes {Number(a.slice(0, 4)) - 1}</Pill>
          <select value={mode === 'custom' ? custom : ''} onChange={e => { setCustom(e.target.value); setMode('custom'); }} aria-label="Otro mes"
            className={`min-h-9 rounded-full border px-3 text-sm font-semibold outline-none ${mode === 'custom' ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-surface text-slate-600'}`}>
            <option value="" disabled>Otro mes…</option>
            {months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Figure color={SERIES.a} label={monthLabel(a)} value={tA} />
        <Figure color={SERIES.b} label={monthLabel(b)} value={tB} delta={<Delta now={tA} before={tB} />} />
      </div>
      {isCurrent && (
        <label className="flex items-center gap-2 px-1 text-sm text-slate-600">
          <input type="checkbox" checked={sameDay} onChange={e => setSameDay(e.target.checked)} className="size-4 accent-brand" />
          Comparar solo hasta el día {today.slice(8, 10).replace(/^0/, '')} (lo justo con un mes a medias)
        </label>
      )}

      <section className="card p-4">
        <h3 className="text-sm font-bold">Gasto acumulado</h3>
        <p className="mb-2 text-xs text-slate-500">Dónde ibas cada día del mes</p>
        <CumulativeChart series={[
          { label: monthLabel(a), data: cumulative(expenses, a, isCurrent ? Number(today.slice(8, 10)) : 31), color: SERIES.a },
          { label: monthLabel(b), data: cumulative(expenses, b), color: SERIES.b },
        ]} />
      </section>

      <section className="card overflow-hidden">
        <h3 className="px-4 pt-4 text-sm font-bold">Por categoría</h3>
        <CompareTable rows={rows} labelA={monthLabel(a)} labelB={monthLabel(b)} shortA={`${MONTHS_SHORT[Number(a.slice(5, 7)) - 1]} ${a.slice(2, 4)}`} />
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

export function Pill({ on, onClick, children }) {
  return (
    <button onClick={onClick} aria-pressed={on} className={`min-h-9 rounded-full border px-3 text-sm font-semibold transition ${on ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-surface text-slate-600 hover:bg-slate-50'}`}>
      {children}
    </button>
  );
}
