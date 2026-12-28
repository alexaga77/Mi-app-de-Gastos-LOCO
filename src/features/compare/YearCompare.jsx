import { useMemo, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { annualSummary, compareBreakdown, compareMany, firstDate, inYear, runningTotal, total, upToMonthDay, yearByMonth, yearsOf } from '../../lib/stats.js';
import { MONTHS_FULL, MONTHS_SHORT, todayLocal } from '../../lib/dates.js';
import { eur } from '../../lib/money.js';
import { pickYears, yearColor } from '../../lib/years.js';
import Stepper from '../../components/ui/Stepper.jsx';
import Segmented from '../../components/ui/Segmented.jsx';
import Delta from '../../components/ui/Delta.jsx';
import CategoryIcon from '../../components/ui/CategoryIcon.jsx';
import CompareTable from './CompareTable.jsx';
import MultiTable from './MultiTable.jsx';
import PeriodRanking from './PeriodRanking.jsx';
import YearPicker from './YearPicker.jsx';
import { BarsChart, LinesChart } from './charts.jsx';
import { Figure } from './MonthCompare.jsx';

export default function YearCompare({ onPickMonth, sel, setSel }) {
  const L = useLedger();
  const { list: all, tree } = L;
  const today = todayLocal(), thisYear = Number(today.slice(0, 4));
  const years = useMemo(() => yearsOf(all), [all]);
  const [a, setA] = useState(thisYear);
  const [view, setView] = useState('months'); // months | running
  const others = useMemo(() => pickYears(years, a, sel), [years, a, sel]);
  const b = others[0], many = others.length > 1;
  const isCurrent = a === thisYear;
  const [samePeriod, setSamePeriod] = useState(true);
  const mmdd = isCurrent && samePeriod ? today.slice(5) : '12-31';

  const listA = useMemo(() => upToMonthDay(inYear(all, a), mmdd), [all, a, mmdd]);
  const lists = useMemo(() => others.map(y => upToMonthDay(inYear(all, y), mmdd)), [all, others, mmdd]);
  const listB = lists[0];
  const rows = useMemo(() => (many ? compareMany([listA, ...lists], tree) : compareBreakdown(listA, listB, tree)), [many, listA, lists, listB, tree]);
  const summary = useMemo(() => annualSummary(all, a, tree, today), [all, a, tree, today]);
  const tA = total(listA), tB = total(listB);

  // Un año a medias (el primero del historial o el que está en curso) no entra en la media
  const start = firstDate(all) || today;
  const whyPartial = y => (y === Number(start.slice(0, 4)) && start.slice(5, 7) !== '01' ? `hay datos desde ${MONTHS_FULL[Number(start.slice(5, 7)) - 1].toLowerCase()}` : y === thisYear && !isCurrent ? 'año en curso' : '');
  const periodA = { key: a, label: String(a), color: L.chart, total: tA };
  const periods = others.map((y, i) => ({ key: y, label: String(y), color: many ? yearColor(years, a, y, L.years) : L.years[0], total: total(lists[i]), partial: whyPartial(y) }));
  const elapsed = y => (y === thisYear ? Number(today.slice(5, 7)) : 12);
  // Sin línea en los meses que aún no han llegado ni en los de antes de empezar a apuntar
  const known = (y, i) => i < elapsed(y) && `${y}-${String(i + 1).padStart(2, '0')}` >= start.slice(0, 7);
  const series = [periodA, ...periods].map(p => {
    const months = yearByMonth(all, p.key);
    return { label: p.label, color: p.color, data: (view === 'running' ? runningTotal(months) : months).map((v, i) => (known(p.key, i) ? v : null)) };
  });
  const pick = i => onPickMonth(`${a}-${String(i + 1).padStart(2, '0')}`);
  const until = `${Number(today.slice(8, 10))} de ${MONTHS_FULL[Number(today.slice(5, 7)) - 1].toLowerCase()}`;

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-3">
        <Stepper className="justify-center sm:justify-start" label={String(a)} onPrev={() => setA(a - 1)} onNext={() => setA(a + 1)} canPrev={a > (years.at(-1) || a)} canNext={a < thisYear} />
        <YearPicker base={a} years={years} sel={sel} onChange={setSel} />
      </div>

      {many ? (
        <PeriodRanking title={`${L.Many} de ${a}${isCurrent && samePeriod ? ` hasta el ${until}` : ''}`} base={periodA} others={periods} />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Figure color={L.chart} label={isCurrent && samePeriod ? `${a} hasta el ${until}` : String(a)} value={tA} />
          <Figure color={L.years[0]} label={isCurrent && samePeriod ? `${b} hasta el ${until}` : String(b)} value={tB} delta={<Delta now={tA} before={tB} />} />
        </div>
      )}
      {isCurrent && (
        <label className="flex items-center gap-2 px-1 text-sm text-slate-600">
          <input type="checkbox" checked={samePeriod} onChange={e => setSamePeriod(e.target.checked)} className="size-4 accent-brand" />
          Comparar el mismo periodo (1 de enero a hoy)
        </label>
      )}

      <section className="card p-4">
        <Segmented value={view} onChange={setView} label="Cómo ver el año" className="mb-3 sm:max-w-xs"
          options={[{ value: 'months', label: 'Mes a mes' }, { value: 'running', label: 'Acumulado' }]} />
        <p className="mb-2 text-xs text-slate-500">{view === 'running' ? 'Cuánto llevabas al cerrar cada mes' : 'Toca un mes para compararlo a fondo'}</p>
        {view === 'months' && !many
          ? <BarsChart labels={MONTHS_SHORT} label={`${L.Many} por mes`} onPick={pick} series={series} />
          : <LinesChart labels={MONTHS_SHORT} label={`${L.Many} por mes y año`} onPick={pick} series={series} />}
      </section>

      <AnnualSummary s={summary} />

      <section className="card overflow-hidden">
        <h3 className="px-4 pt-4 text-sm font-bold">Por categoría</h3>
        {many ? <MultiTable rows={rows} periods={[periodA, ...periods]} /> : <CompareTable rows={rows} labelA={String(a)} labelB={String(b)} />}
      </section>
    </div>
  );
}

function AnnualSummary({ s }) {
  const { tree, Many, words, ink } = useLedger();
  if (!s.count) return null;
  const month = m => MONTHS_FULL[m.m];
  return (
    <section className="card p-4 sm:p-5" aria-label={`Resumen anual ${s.year}`}>
      <h3 className="text-sm font-bold">Resumen {s.year}{s.isCurrent && <span className="font-normal text-slate-500"> · hasta hoy</span>}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <Stat label="Total" value={eur(s.total, 0)} />
        <Stat label="Media al mes" value={eur(s.avgMonth, 0)} />
        <Stat label={words.max} value={`${month(s.maxMonth)} · ${eur(s.maxMonth.cents, 0)}`} />
        <Stat label={words.min} value={`${month(s.minMonth)} · ${eur(s.minMonth.cents, 0)}`} />
        <Stat label={`${Many} apuntados`} value={s.count.toLocaleString('es-ES')} />
        <Stat label={words.days} value={s.days} />
        <Stat label={s.isCurrent ? `${s.year - 1} mismo periodo` : `Total ${s.year - 1}`} value={<span className="inline-flex items-center gap-2">{eur(s.isCurrent ? s.prev.samePeriod : s.prev.full, 0)}<Delta now={s.total} before={s.isCurrent ? s.prev.samePeriod : s.prev.full} /></span>} />
        {s.biggest && <Stat label={words.biggest} value={`${eur(s.biggest.amount_cents, 0)} · ${s.biggest.note || tree.nameOf(s.biggest.category_id)}`} />}
      </dl>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h4 className="label">{words.top}</h4>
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
                <li key={t.tag} className="flex justify-between text-sm"><span className={`font-semibold ${ink}`}>#{t.tag}</span><span className="tabular-nums">{eur(t.cents, 0)} <span className="text-xs text-slate-500">({t.count})</span></span></li>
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
