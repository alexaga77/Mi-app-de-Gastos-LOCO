import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { breakdown, cumulative, inMonth, monthSummary } from '../../lib/stats.js';
import { monthLabel, MONTHS_LOWER, prevMonth, todayLocal, ym } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import Stepper from '../../components/ui/Stepper.jsx';
import Delta from '../../components/ui/Delta.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ExpenseRow from '../../components/ExpenseRow.jsx';
import CategoryBars from '../../components/CategoryBars.jsx';
import { CumulativeChart, SERIES } from '../compare/charts.jsx';
import WrappedBanner from '../wrapped/WrappedBanner.jsx';
import BirthdayBanner from '../birthday/BirthdayBanner.jsx';
import UpdateBanner from '../../components/UpdateBanner.jsx';

const nextMonth = m => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`; };
const monthName = m => MONTHS_LOWER[Number(m.slice(5, 7)) - 1];

export default function HomeView({ go }) {
  const { expenses, tree, budgets, openAdd } = useApp();
  const current = ym(todayLocal());
  const [month, setMonth] = useState(current);

  const s = useMemo(() => monthSummary(expenses, month), [expenses, month]);
  const list = useMemo(() => inMonth(expenses, month), [expenses, month]);
  const cats = useMemo(() => breakdown(list, tree), [list, tree]);
  const first = expenses.at(-1)?.date.slice(0, 7) || current;

  if (!expenses.length) {
    return (
      <EmptyState icon="👋" title="Empieza a apuntar"
        text="Apunta tu primer gasto con el botón +, o trae tu historial desde el Excel de tu app anterior."
        action={<div className="flex flex-wrap justify-center gap-2"><button className="btn-primary" onClick={() => openAdd()}>Apuntar gasto</button><button className="btn-ghost" onClick={() => go('settings', { section: 'data' })}>Importar historial</button></div>} />
    );
  }

  const ref = s.isCurrent ? 'sameDay' : 'full';
  const prevLabel = s.isCurrent ? `${monthName(s.prev.month)} a día ${s.day}` : monthLabel(s.prev.month).toLowerCase();
  const lyLabel = s.isCurrent ? `${monthName(s.lastYear.month)} ${s.lastYear.month.slice(0, 4)} a día ${s.day}` : monthLabel(s.lastYear.month).toLowerCase();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <UpdateBanner />
      <BirthdayBanner />
      <WrappedBanner />
      <section className="card p-4 sm:p-5 lg:col-span-2" aria-label="Resumen del mes">
        <div className="-mx-2 -mt-1 flex justify-center">
          <Stepper label={monthLabel(month)} onPrev={() => setMonth(prevMonth(month))} onNext={() => setMonth(nextMonth(month))} canPrev={month > first} canNext={month < current} />
        </div>
        <div className="mt-3 text-center">
          <div className="text-4xl font-extrabold tabular-nums tracking-tight">{eur(s.total)}</div>
          <div className="mt-0.5 text-sm text-slate-500">{s.count} {s.count === 1 ? 'gasto' : 'gastos'}{s.isCurrent && ` · llevas ${s.day} días`}</div>
        </div>
        <dl className="mt-4 divide-y divide-slate-100 rounded-xl bg-slate-50 text-sm">
          <CompareLine label={`vs. ${prevLabel}`} value={s.prev[ref]} now={s.total} />
          <CompareLine label={`vs. ${lyLabel}`} value={s.lastYear[ref]} now={s.total} />
          {s.avg != null && <CompareLine label="Media mensual (todo tu historial)" value={s.avg} now={s.total} hideDelta={s.isCurrent} />}
        </dl>
        <button className="mt-3 w-full text-center text-sm font-semibold text-brand-ink hover:underline" onClick={() => go('compare', { tab: 'month', month })}>Comparar a fondo →</button>
      </section>

      <section className="card p-4 sm:p-5 lg:col-span-3" aria-label="Ritmo del mes">
        <h2 className="text-sm font-bold">Ritmo del mes</h2>
        <p className="mb-2 text-xs text-slate-500">Gasto acumulado día a día</p>
        <CumulativeChart series={[
          { label: monthLabel(month), data: cumulative(expenses, month, s.isCurrent ? s.day : 31), color: SERIES.a },
          { label: monthLabel(s.prev.month), data: cumulative(expenses, s.prev.month), color: SERIES.ref },
        ]} />
      </section>

      <section className="card overflow-hidden lg:col-span-3" aria-label="Por categoría">
        <div className="flex items-center justify-between px-4 pb-1 pt-4">
          <h2 className="text-sm font-bold">Por categoría</h2>
          {budgets.length > 0 && <span className="text-xs text-slate-500">con tus presupuestos</span>}
        </div>
        {cats.length ? <CategoryBars rows={cats} total={s.total} budgets={budgets} /> : <p className="px-4 pb-5 pt-2 text-sm text-slate-500">Sin gastos este mes.</p>}
      </section>

      <section className="card overflow-hidden lg:col-span-2" aria-label="Últimos gastos">
        <div className="flex items-center justify-between px-4 pb-1 pt-4">
          <h2 className="text-sm font-bold">Últimos gastos</h2>
          <button className="text-sm font-semibold text-brand-ink hover:underline" onClick={() => go('movements')}>Ver todos</button>
        </div>
        <ul className="divide-y divide-slate-100 pb-1">
          {expenses.slice(0, 6).map(e => <ExpenseRow key={e.id} e={e} showDate />)}
        </ul>
      </section>
    </div>
  );
}

function CompareLine({ label, value, now, hideDelta }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <dt className="min-w-0 truncate text-slate-600">{label}</dt>
      <dd className="flex shrink-0 items-center gap-2">
        <span className="font-semibold tabular-nums">{eur(value, 0)}</span>
        {!hideDelta && value > 0 && <Delta now={now} before={value} />}
      </dd>
    </div>
  );
}
