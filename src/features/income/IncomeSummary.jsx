import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useLedger } from '../../context/LedgerContext.jsx';
import { breakdown, inMonth, monthRange, monthSummary, monthTotals } from '../../lib/stats.js';
import { monthLabel, MONTHS_SHORT, nextMonth, prevMonth, todayLocal, ym } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import { LEDGERS } from '../../config/ledgers.js';
import Stepper from '../../components/ui/Stepper.jsx';
import BalanceCard from '../../components/BalanceCard.jsx';
import CategoryBars from '../../components/CategoryBars.jsx';
import CompareLine from '../../components/CompareLine.jsx';
import ExpenseRow from '../../components/ExpenseRow.jsx';
import { BarsChart } from '../compare/charts.jsx';

export default function IncomeSummary({ go, onList }) {
  const { expenses } = useApp();
  const { list: incomes, tree } = useLedger();
  const current = ym(todayLocal());
  const [month, setMonth] = useState(current);

  const s = useMemo(() => monthSummary(incomes, month), [incomes, month]);
  const cats = useMemo(() => breakdown(inMonth(incomes, month), tree), [incomes, month, tree]);
  const first = [incomes.at(-1), expenses.at(-1)].map(e => e?.date.slice(0, 7) || current).sort()[0];
  const last12 = useMemo(() => monthRange(incomes, current).slice(-12), [incomes, current]);
  const inc = useMemo(() => monthTotals(incomes), [incomes]);
  const exp = useMemo(() => monthTotals(expenses), [expenses]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <section className="card p-4 sm:p-5 lg:col-span-2" aria-label="Ingresos del mes">
        <div className="-mx-2 -mt-1 flex justify-center">
          <Stepper label={monthLabel(month)} onPrev={() => setMonth(prevMonth(month))} onNext={() => setMonth(nextMonth(month))} canPrev={month > first} canNext={month < current} />
        </div>
        <div className="mt-3 text-center">
          <div className="text-4xl font-extrabold tabular-nums tracking-tight text-income-ink">{eur(s.total)}</div>
          <div className="mt-0.5 text-sm text-slate-500">{s.count} {s.count === 1 ? 'ingreso' : 'ingresos'}</div>
        </div>
        {/* Los ingresos llegan de golpe (nómina): con el mes a medias se enseñan las cifras, sin porcentaje */}
        <dl className="mt-4 divide-y divide-slate-100 rounded-xl bg-slate-50 text-sm">
          <CompareLine label={`vs. ${monthLabel(s.prev.month).toLowerCase()}`} value={s.prev.full} now={s.total} hideDelta={s.isCurrent} />
          <CompareLine label={`vs. ${monthLabel(s.lastYear.month).toLowerCase()}`} value={s.lastYear.full} now={s.total} hideDelta={s.isCurrent} />
          {s.avg != null && <CompareLine label="Media mensual" value={s.avg} now={s.total} hideDelta={s.isCurrent} />}
        </dl>
        <button className="mt-3 w-full text-center text-sm font-semibold text-income-ink hover:underline" onClick={() => go('compare', { scope: 'incomes', tab: 'month', month })}>Comparar a fondo →</button>
      </section>

      <div className="flex flex-col gap-4 lg:col-span-3">
        <BalanceCard month={month} onMore={() => go('compare', { scope: 'balance' })} />
        <section className="card flex-1 p-4 sm:p-5">
          <h2 className="mb-2 text-sm font-bold">Lo que entra y lo que sale</h2>
          <BarsChart height="h-52" label="Ingresos y gastos por mes" onPick={i => setMonth(last12[i])}
            labels={last12.map(m => `${MONTHS_SHORT[Number(m.slice(5, 7)) - 1]}${m.endsWith('-01') ? ` ${m.slice(2, 4)}` : ''}`)}
            series={[
              { label: 'Ingresos', data: last12.map(m => inc.get(m) || 0), color: LEDGERS.incomes.chart },
              { label: 'Gastos', data: last12.map(m => exp.get(m) || 0), color: LEDGERS.expenses.chart },
            ]} />
        </section>
      </div>

      <section className="card overflow-hidden lg:col-span-3" aria-label="Por categoría">
        <h2 className="px-4 pb-1 pt-4 text-sm font-bold">De dónde viene</h2>
        {cats.length ? <CategoryBars rows={cats} total={s.total} /> : <p className="px-4 pb-5 pt-2 text-sm text-slate-500">Sin ingresos este mes.</p>}
      </section>

      <section className="card overflow-hidden lg:col-span-2" aria-label="Últimos ingresos">
        <div className="flex items-center justify-between px-4 pb-1 pt-4">
          <h2 className="text-sm font-bold">Últimos ingresos</h2>
          <button className="text-sm font-semibold text-income-ink hover:underline" onClick={onList}>Ver todos</button>
        </div>
        <ul className="divide-y divide-slate-100 pb-1">{incomes.slice(0, 6).map(e => <ExpenseRow key={e.id} e={e} showDate />)}</ul>
      </section>
    </div>
  );
}
