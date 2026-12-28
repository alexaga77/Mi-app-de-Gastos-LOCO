import { useMemo } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { monthBalance } from '../lib/balance.js';
import { monthLabel } from '../lib/dates.js';
import { eur } from '../lib/money.js';
import Icon from './ui/Icon.jsx';

// Lo que entra menos lo que sale en un mes. La barra es la parte de los ingresos que ya se ha gastado
export default function BalanceCard({ month, onMore, className = '' }) {
  const { expenses, incomes, openAdd } = useApp();
  const b = useMemo(() => monthBalance(expenses, incomes, month), [expenses, incomes, month]);
  const name = monthLabel(month).toLowerCase();
  const over = b.saved < 0;
  const used = b.income ? Math.min(100, (b.spent / b.income) * 100) : 0;

  return (
    <section className={`card p-4 sm:p-5 ${className}`} aria-label={`Balance de ${name}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold">Balance de {name}</h2>
        {onMore && <button className="text-sm font-semibold text-income-ink hover:underline" onClick={onMore}>Ver años</button>}
      </div>
      {!b.income ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Aún no hay ingresos en {name}. Llevas gastado {eur(b.spent, 0)}.</p>
          <button className="btn-ghost min-h-10 px-3" onClick={() => openAdd({}, 'incomes')}><Icon name="plus" className="size-4" /> Apuntar ingreso</button>
        </div>
      ) : (
        <>
          <p className="mt-2 text-3xl font-extrabold tabular-nums tracking-tight">{eur(Math.abs(b.saved))}</p>
          <p className="text-sm text-slate-600">{over ? 'gastado de más sobre lo que ha entrado' : `te queda, el ${Math.round(b.rate)} % de lo que ha entrado`}</p>
          <div className="mt-4 h-3 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--chart-income)' }} role="img" aria-label={`Has gastado el ${Math.round((b.spent / b.income) * 100)} % de tus ingresos`}>
            <div className="h-full border-r-2 border-surface transition-[width] duration-300" style={{ width: `${used}%`, backgroundColor: 'var(--chart-a)' }} />
          </div>
          <dl className="mt-2.5 flex justify-between gap-3 text-sm">
            <Item color="var(--chart-a)" label="Gastos" value={b.spent} />
            <Item color="var(--chart-income)" label="Ingresos" value={b.income} />
          </dl>
        </>
      )}
    </section>
  );
}

const Item = ({ color, label, value }) => (
  <div className="flex items-center gap-1.5">
    <span className="size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
    <dt className="text-slate-600">{label}</dt>
    <dd className="font-bold tabular-nums">{eur(value, 0)}</dd>
  </div>
);
