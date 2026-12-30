import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { savedByMonth, yearBalance } from '../../lib/balance.js';
import { yearsOf } from '../../lib/stats.js';
import { MONTHS_FULL, MONTHS_SHORT, todayLocal } from '../../lib/dates.js';
import { eur, signedEur } from '../../lib/money.js';
import { pickYears, yearColor } from '../../lib/years.js';
import { LEDGERS } from '../../config/ledgers.js';
import Stepper from '../../components/ui/Stepper.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import YearPicker from './YearPicker.jsx';
import TimeChart from '../../components/chart/TimeChart.jsx';

const POINTS = MONTHS_SHORT.map((tick, i) => ({ tick, title: MONTHS_FULL[i] }));

// Ingresos menos gastos, año contra años
export default function BalanceCompare({ sel, setSel }) {
  const { expenses, incomes, openAdd } = useApp();
  const today = todayLocal(), thisYear = Number(today.slice(0, 4));
  const years = useMemo(() => yearsOf(incomes), [incomes]);
  const [a, setA] = useState(thisYear);
  const base = useMemo(() => yearBalance(expenses, incomes, a, today), [expenses, incomes, a, today]);
  const palette = LEDGERS.incomes.years;
  const all = useMemo(() => {
    const others = years.some(y => y !== a) ? pickYears(years, a, sel) : [];
    return [base, ...others.map(y => yearBalance(expenses, incomes, y, today))];
  }, [base, years, a, sel, expenses, incomes, today]);
  const colorOf = b => (b === base ? LEDGERS.incomes.chart : yearColor(years, a, b.year, palette));

  if (!incomes.length) {
    return <EmptyState icon="⚖️" title="Apunta ingresos para ver tu ahorro" text="El balance es lo que entra menos lo que gastas, mes a mes y año a año."
      action={<button className="btn-income" onClick={() => openAdd({}, 'incomes')}>Apuntar ingreso</button>} />;
  }

  const gaps = all.filter(b => b.counted < b.elapsed);
  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-3">
        <Stepper className="justify-center sm:justify-start" label={String(a)} onPrev={() => setA(a - 1)} onNext={() => setA(a + 1)} canPrev={a > Math.min(...years, a)} canNext={a < thisYear} />
        <YearPicker base={a} years={years} sel={sel} onChange={setSel} palette={palette} />
      </div>

      <section className="card overflow-hidden" aria-label="Ahorro por año">
        <h3 className="px-4 pt-4 text-sm font-bold">Lo que ahorras</h3>
        <table className="mt-1 w-full text-sm tabular-nums">
          <thead>
            <tr className="text-right text-xs text-slate-500">
              <th className="px-4 py-2 text-left font-semibold">Año</th><th className="px-1 py-2 font-semibold">Ingresos</th><th className="px-1 py-2 font-semibold">Gastos</th><th className="px-4 py-2 font-semibold">Ahorro</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {all.map(b => (
              <tr key={b.year} className="text-right">
                <td className={`px-4 py-3 text-left ${b === base ? 'font-extrabold' : 'font-semibold text-slate-600'}`}>
                  <span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ backgroundColor: colorOf(b) }} aria-hidden="true" />{b.year}{b.counted < b.elapsed && '*'}
                </td>
                <td className="px-1 py-3">{eur(b.income, 0)}</td>
                <td className="px-1 py-3">{eur(b.spent, 0)}</td>
                <td className="px-4 py-3 font-bold">{signedEur(b.saved)}<div className="text-xs font-semibold text-slate-500">{b.rate == null ? '—' : `${Math.round(b.rate)} %`}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {gaps.length > 0 && (
          <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            * Solo cuentan los meses con ingresos apuntados: {gaps.map(b => `${b.year}, ${b.counted} de ${b.elapsed}`).join(' · ')}.
          </p>
        )}
      </section>

      <section className="card p-4">
        <h3 className="mb-2 text-sm font-bold">Ingresos y gastos de {a}</h3>
        <TimeChart points={POINTS} expandable label="Ingresos y gastos por mes" series={[
          { label: 'Ingresos', data: base.months.map(x => x?.income ?? null), color: LEDGERS.incomes.chart },
          { label: 'Gastos', data: base.months.map(x => x?.spent ?? null), color: LEDGERS.expenses.chart },
        ]} />
      </section>

      <section className="card p-4">
        <h3 className="text-sm font-bold">Ahorro acumulado</h3>
        <p className="mb-2 text-xs text-slate-500">Cuánto llevabas ahorrado al cerrar cada mes</p>
        <TimeChart points={POINTS} type="lines" expandable label="Ahorro acumulado por mes" series={all.map(b => ({ label: String(b.year), data: savedByMonth(b), color: colorOf(b) }))} />
      </section>
    </div>
  );
}
