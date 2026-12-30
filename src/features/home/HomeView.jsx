import { useMemo, useState } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { useApp } from '../../context/AppContext.jsx';
import { useLedger } from '../../context/LedgerContext.jsx';
import { useDrill } from '../../context/DrillContext.jsx';
import { breakdown, cumulative, inMonth, monthRange, monthSummary } from '../../lib/stats.js';
import { daysInMonth, MONTHS_LOWER, monthLabel, prevMonth, todayLocal, ym } from '../../lib/dates.js';
import { byMonthDay, forecastMonth, highlights } from '../../lib/insights.js';
import { eur, signedEur } from '../../lib/money.js';
import { has, kindOf, labelOf, monthP } from '../../lib/period.js';
import Amount from '../../components/ui/Amount.jsx';
import Glyph from '../../components/ui/Glyph.jsx';
import Hero from '../../components/ui/Hero.jsx';
import Icon from '../../components/ui/Icon.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ExpenseRow from '../../components/ExpenseRow.jsx';
import BalanceCard from '../../components/BalanceCard.jsx';
import CompareLine from '../../components/CompareLine.jsx';
import CategoryBars from '../../components/CategoryBars.jsx';
import PeriodBar from '../../components/period/PeriodBar.jsx';
import TimeChart from '../../components/chart/TimeChart.jsx';
import WrappedBanner from '../wrapped/WrappedBanner.jsx';
import BirthdayBanner from '../birthday/BirthdayBanner.jsx';
import UpdateBanner from '../../components/UpdateBanner.jsx';
import MyMetrics from './MyMetrics.jsx';
import Pulse from './Pulse.jsx';

const monthName = m => MONTHS_LOWER[Number(m.slice(5, 7)) - 1];

export default function HomeView({ go }) {
  const { expenses, incomes, tree, budgets, openAdd, openEdit } = useApp();
  const L = useLedger('expenses');
  const drill = useDrill();
  const wide = useMediaQuery('(min-width: 1024px)');
  const today = todayLocal(), current = ym(today);
  const [month, setMonth] = useState(current);
  const p = monthP(month);

  const s = useMemo(() => monthSummary(expenses, month), [expenses, month]);
  const cats = useMemo(() => breakdown(inMonth(expenses, month), tree), [expenses, month, tree]);
  const forecast = useMemo(() => (month === current ? forecastMonth(expenses, today) : null), [expenses, month, current, today]);
  const news = useMemo(() => highlights(expenses, month, tree, today, L), [expenses, month, tree, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const pace = useMemo(() => buildPace(expenses, month, s, forecast), [expenses, month, s, forecast]);

  const days = useMemo(() => byMonthDay(inMonth(expenses, month)).slice(0, daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7)))), [expenses, month]);

  if (!expenses.length) {
    return (
      <EmptyState icon="👋" title="Empieza a apuntar"
        text="Apunta tu primer gasto con el botón +, o trae tu historial desde el Excel de tu app anterior."
        action={<div className="flex flex-wrap justify-center gap-2"><button className="btn-primary" onClick={() => openAdd()}>Apuntar gasto</button><button className="btn-ghost" onClick={() => go('settings', { section: 'data' })}>Importar historial</button></div>} />
    );
  }

  const ref = s.isCurrent ? 'sameDay' : 'full';
  const prevLabel = s.isCurrent ? `${monthName(s.prev.month)} a día ${s.day}` : monthLabel(s.prev.month).toLowerCase();
  const lyLabel = s.isCurrent ? `${monthName(s.lastYear.month).slice(0, 3)} ${s.lastYear.month.slice(0, 4)} a día ${s.day}` : monthLabel(s.lastYear.month).toLowerCase();
  // Un mes se ve aquí; cualquier otro periodo, en Análisis
  const pick = next => (kindOf(next) === 'month' ? setMonth(ym(next.from)) : go('compare', { period: next }));
  const openNews = n => {
    if (n.row) openEdit(n.row);
    else if (n.cat) drill({ title: `${tree.nameOf(n.cat)} · ${labelOf(p)}`, match: e => has(p, e.date) && tree.rootOf(e.category_id)?.id === n.cat });
    else go('compare', { tab: n.go });
  };
  const daysLeft = daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7))) - s.day;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Hero label="Resumen del mes" bleed className="lg:order-1 lg:col-span-2">
        <PeriodBar value={p} onChange={pick} className="-mx-2 -mt-1" />
        <button className="mt-3 block w-full px-0.5 text-left transition active:scale-[0.99]" onClick={() => drill({ title: monthLabel(month), match: e => has(p, e.date) })}>
          <Amount cents={s.total} decimals={2} hero className="block text-[clamp(3.2rem,17vw,4.6rem)] leading-[0.95] lg:text-[3.6rem]" />
          <span className="mt-1.5 block text-sm text-slate-600">{s.count} {s.count === 1 ? 'gasto' : 'gastos'}{s.isCurrent && ` en ${s.day} días`}</span>
          <span className="mt-4 block"><Pulse key={month} days={days} today={s.isCurrent ? s.day : 0} color="var(--chart-a)" /></span>
          <span className="mt-1.5 flex justify-between text-[11px] font-semibold tabular-nums text-slate-500" aria-hidden="true"><span>1</span><span>{days.length}</span></span>
        </button>
        <dl className="mt-3 divide-y divide-white/10 border-y border-white/10 text-sm">
          {forecast && daysLeft > 0 && (
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="min-w-0 text-slate-600">Previsión de cierre<span className="block text-xs text-slate-500">{daysLeft === 1 ? 'Queda 1 día' : `Quedan ${daysLeft} días`}{forecast.high - forecast.low >= 1000 && ` · entre ${eur(forecast.low, 0)} y ${eur(forecast.high, 0)}`}</span></dt>
              <dd className="num shrink-0 text-xl">{eur(forecast.value, 0)}</dd>
            </div>
          )}
          <CompareLine label={`vs. ${prevLabel}`} value={s.prev[ref]} now={s.total} />
          <CompareLine label={`vs. ${lyLabel}`} value={s.lastYear[ref]} now={s.total} />
          {s.avg != null && <CompareLine label="Media mensual (todo tu historial)" value={s.avg} now={s.total} hideDelta={s.isCurrent} />}
        </dl>
        <button className="btn-ghost mt-4 w-full" onClick={() => go('compare', { period: p })}>Comparar a fondo <Icon name="right" className="size-4" /></button>
      </Hero>

      <UpdateBanner />
      <BirthdayBanner />
      <WrappedBanner />

      <Card title="Ritmo del mes" sub={pace.normal ? 'Lo que llevas cada día, frente a lo normal en tus últimos 6 meses' : 'Gasto acumulado día a día'} className="lg:order-1 lg:col-span-3">
        <TimeChart type="lines" label="Gasto acumulado por día" points={pace.points} series={pace.series} height={wide ? 400 : 230}
          onPick={i => { const d = `${month}-${String(i + 1).padStart(2, '0')}`; if (d <= today) drill({ title: labelOf({ from: d, to: d }), match: e => e.date === d }); }} />
      </Card>

      {news.length > 0 && (
        <section className="min-w-0 lg:order-1 lg:col-span-5" aria-label="Lo más destacado">
          <h2 className="mb-2 px-1 title">Lo más destacado</h2>
          <div className="no-scrollbar -mx-3 flex snap-x snap-mandatory scroll-px-3 gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
            {news.map(n => (
              <button key={n.id} onClick={() => openNews(n)} className="card flex w-44 shrink-0 snap-start flex-col p-3.5 text-left transition hover:border-slate-300 active:scale-[0.98] lg:w-auto lg:flex-1">
                <span className="flex min-h-5 items-center gap-1.5 text-sm font-bold"><Glyph icon={n.icon} color={n.cat ? tree.colorOf(n.cat) : 'var(--ledger)'} className="size-5" /><span className="truncate">{n.diff != null || n.cents ? n.title : ''}</span></span>
                <span className={`mt-1.5 block truncate num text-xl ${n.diff == null ? '' : n.good ? 'text-emerald-700' : 'text-rose-700'}`}>{n.diff != null ? signedEur(n.diff) : n.cents ? eur(n.cents, 0) : n.title}</span>
                <span className="block text-xs leading-snug text-slate-500">{n.diff != null ? `${n.diff > 0 ? 'más' : 'menos'} ${n.text}` : n.text}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <MyMetrics month={month} className="lg:order-1 lg:col-span-5" />

      {/* Solo si apunta ingresos: quien solo lleva gastos ve el Inicio de siempre */}
      {incomes.length > 0 && <BalanceCard month={month} onMore={() => go('compare', { scope: 'balance' })} className="lg:order-1 lg:col-span-5" />}

      <Card title="Por categoría" sub={budgets.length > 0 ? 'Con tus presupuestos' : undefined} flush className="lg:order-1 lg:col-span-3"
        action={<button className="link shrink-0 text-brand-ink" onClick={() => go('compare', { tab: 'categories', period: p })}>Ver más</button>}>
        {cats.length ? <CategoryBars rows={cats} total={s.total} budgets={budgets} period={p} /> : <p className="px-4 pb-5 text-sm text-slate-500">Sin gastos este mes.</p>}
      </Card>

      <Card title="Últimos gastos" flush className="lg:order-1 lg:col-span-2" action={<button className="link shrink-0 text-brand-ink" onClick={() => go('movements')}>Ver todos</button>}>
        <ul className="divide-y divide-slate-100 pb-1">{expenses.slice(0, 6).map(e => <ExpenseRow key={e.id} e={e} showDate />)}</ul>
      </Card>
    </div>
  );
}

// Curva del mes, la de un mes normal (media de los 6 anteriores) y, si está en curso, hacia dónde va
function buildPace(list, month, s, forecast) {
  const n = daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7)));
  const before = monthRange(list, prevMonth(month)).slice(1).slice(-6);
  const curves = before.map(m => cumulative(list, m));
  const normal = curves.length >= 2 && Array.from({ length: n }, (_, d) => Math.round(curves.reduce((t, c) => t + (c[d] ?? c.at(-1)), 0) / curves.length));
  const series = [{ key: 'now', label: monthLabel(month), color: 'var(--chart-a)', data: cumulative(list, month, s.isCurrent ? s.day : 31) }];
  if (normal) series.push({ key: 'normal', label: 'Lo normal', color: 'var(--chart-ref)', data: normal });
  if (forecast && s.day < n) series.push({ key: 'next', label: 'Previsión', color: 'var(--chart-a)', dash: true, data: Array.from({ length: n }, (_, i) => (i + 1 < s.day ? null : Math.round(forecast.spent + (forecast.value - forecast.spent) * ((i + 1 - s.day) / (n - s.day))))) });
  return { normal: !!normal, series, points: Array.from({ length: n }, (_, i) => ({ tick: String(i + 1), title: `Día ${i + 1}` })) };
}
