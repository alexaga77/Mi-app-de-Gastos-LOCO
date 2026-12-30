import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useLedger } from '../../context/LedgerContext.jsx';
import { breakdown, inMonth, monthRange, monthSummary, monthTotals } from '../../lib/stats.js';
import { monthLabel, MONTHS_SHORT, todayLocal, ym } from '../../lib/dates.js';
import { LEDGERS } from '../../config/ledgers.js';
import { kindOf, labelOf, monthP } from '../../lib/period.js';
import Hero from '../../components/ui/Hero.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Amount from '../../components/ui/Amount.jsx';
import PeriodBar from '../../components/period/PeriodBar.jsx';
import TimeChart from '../../components/chart/TimeChart.jsx';
import BalanceCard from '../../components/BalanceCard.jsx';
import CategoryBars from '../../components/CategoryBars.jsx';
import CompareLine from '../../components/CompareLine.jsx';
import ExpenseRow from '../../components/ExpenseRow.jsx';

export default function IncomeSummary({ go, onList }) {
  const { expenses } = useApp();
  const { list: incomes, tree } = useLedger();
  const current = ym(todayLocal());
  const [month, setMonth] = useState(current);

  const s = useMemo(() => monthSummary(incomes, month), [incomes, month]);
  const cats = useMemo(() => breakdown(inMonth(incomes, month), tree), [incomes, month, tree]);
  const last12 = useMemo(() => monthRange(incomes, current).slice(-12), [incomes, current]);
  const inc = useMemo(() => monthTotals(incomes), [incomes]);
  const exp = useMemo(() => monthTotals(expenses), [expenses]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Hero label="Ingresos del mes" className="lg:col-span-2">
        <PeriodBar className="-mx-2 -mt-2" value={monthP(month)} onChange={p => (kindOf(p) === 'month' ? setMonth(ym(p.from)) : go('compare', { scope: 'incomes', period: p }))} />
        <div className="mt-3 px-0.5">
          <Amount cents={s.total} decimals={2} hero className="block text-[clamp(3rem,15vw,4.2rem)] leading-[0.95] text-income-ink lg:text-[3.4rem]" />
          <div className="mt-1.5 text-sm text-slate-600">{s.count} {s.count === 1 ? 'ingreso' : 'ingresos'}</div>
        </div>
        {/* Los ingresos llegan de golpe (nómina): con el mes a medias se enseñan las cifras, sin porcentaje */}
        <dl className="mt-4 divide-y divide-white/10 border-y border-white/10 text-sm">
          <CompareLine label={`vs. ${monthLabel(s.prev.month).toLowerCase()}`} value={s.prev.full} now={s.total} hideDelta={s.isCurrent} />
          <CompareLine label={`vs. ${monthLabel(s.lastYear.month).toLowerCase()}`} value={s.lastYear.full} now={s.total} hideDelta={s.isCurrent} />
          {s.avg != null && <CompareLine label="Media mensual" value={s.avg} now={s.total} hideDelta={s.isCurrent} />}
        </dl>
        <button className="btn-ghost mt-3 w-full" onClick={() => go('compare', { scope: 'incomes', period: monthP(month) })}>Comparar a fondo <Icon name="right" className="size-4" /></button>
      </Hero>

      <div className="flex flex-col gap-4 lg:col-span-3">
        <BalanceCard month={month} onMore={() => go('compare', { scope: 'balance' })} />
        <section className="card flex-1 p-4 sm:p-5">
          <h2 className="mb-2 title">Lo que entra y lo que sale</h2>
          <TimeChart height={200} label="Ingresos y gastos por mes" onPick={i => setMonth(last12[i])} expandable
            points={last12.map(m => ({ tick: MONTHS_SHORT[Number(m.slice(5, 7)) - 1], title: labelOf(monthP(m)) }))}
            series={[
              { label: 'Ingresos', data: last12.map(m => inc.get(m) || 0), color: LEDGERS.incomes.chart },
              { label: 'Gastos', data: last12.map(m => exp.get(m) || 0), color: LEDGERS.expenses.chart },
            ]} />
        </section>
      </div>

      <section className="card overflow-hidden lg:col-span-3" aria-label="Por categoría">
        <h2 className="px-4 pb-1 pt-4 title">De dónde viene</h2>
        {cats.length ? <CategoryBars rows={cats} total={s.total} period={monthP(month)} /> : <p className="px-4 pb-5 pt-2 text-sm text-slate-500">Sin ingresos este mes.</p>}
      </section>

      <section className="card overflow-hidden lg:col-span-2" aria-label="Últimos ingresos">
        <div className="flex items-center justify-between px-4 pb-1 pt-4">
          <h2 className="title">Últimos ingresos</h2>
          <button className="text-sm font-semibold text-income-ink hover:underline" onClick={onList}>Ver todos</button>
        </div>
        <ul className="divide-y divide-slate-100 pb-1">{incomes.slice(0, 6).map(e => <ExpenseRow key={e.id} e={e} showDate />)}</ul>
      </section>
    </div>
  );
}
