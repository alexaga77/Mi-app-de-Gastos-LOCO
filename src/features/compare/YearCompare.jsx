import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { annualSummary, compareBreakdown, inYear, total, upToMonthDay, yearByMonth, yearsOf } from '../../lib/stats.js';
import { MONTHS_FULL, MONTHS_SHORT, todayLocal } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import Stepper from '../../components/ui/Stepper.jsx';
import Delta from '../../components/ui/Delta.jsx';
import CategoryIcon from '../../components/ui/CategoryIcon.jsx';
import CompareTable from './CompareTable.jsx';
import { BarsChart, SERIES } from './charts.jsx';
import { Figure } from './MonthCompare.jsx';

export default function YearCompare({ onPickMonth }) {
  const { expenses, tree } = useApp();
  const today = todayLocal(), thisYear = Number(today.slice(0, 4));
  const years = useMemo(() => yearsOf(expenses), [expenses]);
  const [a, setA] = useState(thisYear);
  const [bSel, setB] = useState(null);
  const b = bSel && bSel !== a ? bSel : a - 1;
  const isCurrent = a === thisYear;
  const [samePeriod, setSamePeriod] = useState(true);
  const mmdd = isCurrent && samePeriod ? today.slice(5) : '12-31';

  const listA = useMemo(() => upToMonthDay(inYear(expenses, a), mmdd), [expenses, a, mmdd]);
  const listB = useMemo(() => upToMonthDay(inYear(expenses, b), mmdd), [expenses, b, mmdd]);
  const rows = useMemo(() => compareBreakdown(listA, listB, tree), [listA, listB, tree]);
  const summary = useMemo(() => annualSummary(expenses, a, tree, today), [expenses, a, tree, today]);
  const tA = total(listA), tB = total(listB);
  const until = `${Number(today.slice(8, 10))} de ${MONTHS_FULL[Number(today.slice(5, 7)) - 1].toLowerCase()}`;

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <Stepper label={String(a)} onPrev={() => setA(a - 1)} onNext={() => setA(a + 1)} canPrev={a > (years.at(-1) || a)} canNext={a < thisYear} />
        <label className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">contra</span>
          <select value={b} onChange={e => setB(Number(e.target.value))} className="field w-auto py-1.5 font-semibold" aria-label="Año con el que comparar">
            {[...new Set([a - 1, ...years])].filter(y => y !== a).sort((x, y) => y - x).map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Figure color={SERIES.a} label={isCurrent && samePeriod ? `${a} hasta el ${until}` : String(a)} value={tA} />
        <Figure color={SERIES.b} label={isCurrent && samePeriod ? `${b} hasta el ${until}` : String(b)} value={tB} delta={<Delta now={tA} before={tB} />} />
      </div>
      {isCurrent && (
        <label className="flex items-center gap-2 px-1 text-sm text-slate-600">
          <input type="checkbox" checked={samePeriod} onChange={e => setSamePeriod(e.target.checked)} className="size-4 accent-brand" />
          Comparar el mismo periodo (1 de enero a hoy)
        </label>
      )}

      <section className="card p-4">
        <h3 className="text-sm font-bold">Mes a mes</h3>
        <p className="mb-2 text-xs text-slate-500">Toca un mes para compararlo a fondo</p>
        <BarsChart labels={MONTHS_SHORT} onPick={i => onPickMonth(`${a}-${String(i + 1).padStart(2, '0')}`)}
          series={[{ label: String(a), data: yearByMonth(expenses, a), color: SERIES.a }, { label: String(b), data: yearByMonth(expenses, b), color: SERIES.b }]} />
      </section>

      <AnnualSummary s={summary} tree={tree} />

      <section className="card overflow-hidden">
        <h3 className="px-4 pt-4 text-sm font-bold">Por categoría</h3>
        <CompareTable rows={rows} labelA={String(a)} labelB={String(b)} />
      </section>
    </div>
  );
}

function AnnualSummary({ s, tree }) {
  if (!s.count) return null;
  const month = m => MONTHS_FULL[m.m];
  return (
    <section className="card p-4 sm:p-5" aria-label={`Resumen anual ${s.year}`}>
      <h3 className="text-sm font-bold">Resumen {s.year}{s.isCurrent && <span className="font-normal text-slate-500"> · hasta hoy</span>}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <Stat label="Total" value={eur(s.total, 0)} />
        <Stat label="Media al mes" value={eur(s.avgMonth, 0)} />
        <Stat label="Mes más caro" value={`${month(s.maxMonth)} · ${eur(s.maxMonth.cents, 0)}`} />
        <Stat label="Mes más tranquilo" value={`${month(s.minMonth)} · ${eur(s.minMonth.cents, 0)}`} />
        <Stat label="Gastos apuntados" value={s.count.toLocaleString('es-ES')} />
        <Stat label="Días con gasto" value={s.days} />
        <Stat label={s.isCurrent ? `${s.year - 1} mismo periodo` : `Total ${s.year - 1}`} value={<span className="inline-flex items-center gap-2">{eur(s.isCurrent ? s.prev.samePeriod : s.prev.full, 0)}<Delta now={s.total} before={s.isCurrent ? s.prev.samePeriod : s.prev.full} /></span>} />
        {s.biggest && <Stat label="Gasto más grande" value={`${eur(s.biggest.amount_cents, 0)} · ${s.biggest.note || tree.nameOf(s.biggest.category_id)}`} />}
      </dl>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h4 className="label">Donde más se fue</h4>
          <ol className="space-y-1.5">
            {s.top.map(r => {
              const c = tree.byId.get(r.id);
              return (
                <li key={r.id} className="flex items-center gap-2 text-sm">
                  <CategoryIcon icon={c?.icon || '❔'} color={c?.color || '#94a3b8'} size="sm" />
                  <span className="min-w-0 flex-1 truncate font-semibold">{c?.name || 'Sin categoría'}</span>
                  <span className="tabular-nums">{eur(r.cents, 0)}</span>
                  <span className="w-10 text-right text-xs tabular-nums text-slate-500">{Math.round((r.cents / s.total) * 100)} %</span>
                </li>
              );
            })}
          </ol>
        </div>
        {s.tags.length > 0 && (
          <div>
            <h4 className="label">Etiquetas</h4>
            <ul className="space-y-1.5">
              {s.tags.map(t => (
                <li key={t.tag} className="flex justify-between text-sm"><span className="font-semibold text-brand-ink">#{t.tag}</span><span className="tabular-nums">{eur(t.cents, 0)} <span className="text-xs text-slate-500">({t.count})</span></span></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

const Stat = ({ label, value }) => (
  <div className="min-w-0">
    <dt className="text-xs text-slate-500">{label}</dt>
    <dd className="truncate font-bold tabular-nums">{value}</dd>
  </div>
);
