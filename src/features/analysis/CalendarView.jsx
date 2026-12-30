import { useMemo, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { useDrill } from '../../context/DrillContext.jsx';
import { addDays, MONTHS_FULL, MONTHS_SHORT, monthLabel, nextMonth, prevMonth, todayLocal, ym } from '../../lib/dates.js';
import { firstDate, heatmap, total } from '../../lib/stats.js';
import { byDay, elapsed, figures, streaks } from '../../lib/insights.js';
import { eur, eurShort } from '../../lib/money.js';
import { labelOf, monthP, weekday, yearP } from '../../lib/period.js';
import Card from '../../components/ui/Card.jsx';
import Icon from '../../components/ui/Icon.jsx';
import { MonthGrid } from '../../components/period/PeriodSheet.jsx';
import { heatColor } from '../compare/heat.js';
import { Tile } from './Evolution.jsx';

export default function CalendarView({ onCompare }) {
  const L = useLedger();
  const drill = useDrill();
  const { list, kind, words } = L;
  const today = todayLocal(), first = firstDate(list);
  const [m, setM] = useState(ym(today));
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const days = useMemo(() => byDay(list), [list]);
  // La escala se ajusta a los días normales: un alquiler no debe dejar todo lo demás en blanco
  const top = useMemo(() => { const v = [...days.values()].sort((a, b) => a - b); return v[Math.floor(v.length * 0.92)] || 1; }, [days]);
  const tone = c => heatColor(c ? Math.min(c, top) : 0, top);
  const openDay = d => drill({ title: labelOf({ from: d, to: d }), match: e => e.date === d });
  const p = monthP(m), f = figures(list, p, today), st = streaks(list, elapsed(p, list, today));

  return (
    <div className={`space-y-4 ${kind === 'incomes' ? 'heat-income' : ''}`}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <button className="icon-btn disabled:opacity-30" disabled={m <= first.slice(0, 7)} onClick={() => setM(prevMonth(m))} aria-label="Mes anterior"><Icon name="left" /></button>
            <div className="text-center"><h2 className="font-extrabold">{monthLabel(m)}</h2><p className="text-sm tabular-nums text-slate-500">{eur(f.cents)}</p></div>
            <button className="icon-btn disabled:opacity-30" disabled={m >= ym(today)} onClick={() => setM(nextMonth(m))} aria-label="Mes siguiente"><Icon name="right" /></button>
          </div>
          <MonthGrid m={m} render={d => {
            const c = days.get(d) || 0, { bg, fg } = tone(c), later = d > today;
            return (
              <button key={d} disabled={later || !c} onClick={() => openDay(d)} aria-label={`${Number(d.slice(8))} de ${MONTHS_FULL[Number(m.slice(5)) - 1].toLowerCase()}: ${eur(c)}`}
                style={{ backgroundColor: later ? 'transparent' : bg, color: later || !c ? 'var(--color-slate-500)' : fg }}
                className={`flex aspect-square w-full flex-col items-center justify-center rounded-xl text-sm font-bold transition enabled:active:scale-95 ${d === today ? 'ring-2 ring-slate-900' : ''} ${later ? 'opacity-40' : ''}`}>
                {Number(d.slice(8))}{c > 0 && <span className="text-[10.5px] font-semibold tabular-nums">{c >= 100000 ? eurShort(c).replace(/\s€/, '') : Math.round(c / 100)}</span>}
              </button>
            );
          }} />
        </Card>
        <div className="grid grid-cols-2 content-start gap-3">
          <Tile icon="🧘" label={`Días ${words.quiet}`} value={f.quiet} sub={f.days ? `de ${f.days}` : ''} />
          <Tile icon="🔥" label={`Racha ${words.quiet}`} value={`${st.longest} ${st.longest === 1 ? 'día' : 'días'}`} sub={st.longest > 1 ? labelOf(st) : ''} />
          <Tile icon="📆" label="Media al día" value={eur(f.perDay)} />
          <Tile icon="🧾" label={words.days} value={f.active} sub={f.active ? `${eur(Math.round(f.cents / f.active))} cada uno` : ''} />
          <button className="btn-ghost col-span-2" onClick={() => onCompare(p)}><Icon name="swap" className="size-4" /> Comparar {monthLabel(m).toLowerCase()}</button>
        </div>
      </div>
      <YearGrid {...{ year, setYear, days, tone, openDay, today, first }} />
      <MonthsGrid onPick={x => { setM(x); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </div>
  );
}

// Un año entero, un cuadro por día (semanas en columnas)
function YearGrid({ year, setYear, days, tone, openDay, today, first }) {
  const { Many } = useLedger();
  const p = yearP(year), cells = [], C = 15;
  const lead = (weekday(p.from) + 6) % 7;
  let i = lead;
  for (let d = p.from; d <= p.to; d = addDays(d, 1), i++) cells.push({ d, x: Math.floor(i / 7), y: i % 7 });
  const weeks = cells.at(-1).x + 1;
  return (
    <Card title={`${Many} de ${year}, día a día`} sub="Toca un cuadro para ver ese día"
      action={<div className="-mr-2 -mt-2 flex">
        <button className="icon-btn disabled:opacity-30" disabled={year <= Number(first.slice(0, 4))} onClick={() => setYear(year - 1)} aria-label="Año anterior"><Icon name="left" /></button>
        <button className="icon-btn disabled:opacity-30" disabled={year >= Number(today.slice(0, 4))} onClick={() => setYear(year + 1)} aria-label="Año siguiente"><Icon name="right" /></button>
      </div>}>
      <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" ref={el => { if (el && el.dataset.y !== String(year)) { el.dataset.y = year; el.scrollLeft = year === Number(today.slice(0, 4)) ? (Number(today.slice(5, 7)) / 12) * el.scrollWidth - el.clientWidth : 0; } }}>
        <svg width={weeks * C} height={7 * C + 18} role="img" aria-label={`Mapa de calor de ${year}`}>
          {MONTHS_SHORT.map((l, k) => { const c = cells.find(x => x.d === `${year}-${String(k + 1).padStart(2, '0')}-01`); return <text key={l} x={(c.x + (c.y ? 1 : 0)) * C} y="10" fontSize="10.5" fill="var(--chart-tick)">{l}</text>; })}
          {cells.map(({ d, x, y }) => {
            const c = days.get(d) || 0;
            return <rect key={d} x={x * C} y={16 + y * C} width={C - 2.5} height={C - 2.5} rx="3" fill={d > today || d < first ? 'none' : c ? tone(c).bg : 'var(--color-slate-100)'} stroke={d > today || d < first ? 'var(--color-slate-200)' : 'none'} className={c ? 'cursor-pointer' : ''} onClick={c ? () => openDay(d) : undefined}><title>{`${labelOf({ from: d, to: d })}: ${eur(c)}`}</title></rect>;
          })}
        </svg>
      </div>
    </Card>
  );
}

// Meses en filas y años en columnas: todo el historial de un vistazo
function MonthsGrid({ onPick }) {
  const { list, Many } = useLedger();
  const today = todayLocal(), now = today.slice(0, 7);
  const { years, grid, max, min } = useMemo(() => heatmap(list, now), [list, now]);
  const cols = [...years].reverse(), key = (y, i) => `${y}-${String(i + 1).padStart(2, '0')}`;
  return (
    <Card title={`${Many} por mes y año`} sub="Más intenso, más importe. Toca un mes para abrirlo arriba" flush>
      <div className="overflow-x-auto px-2 pb-3">
        <table className="w-full border-separate border-spacing-1 text-xs">
          <thead><tr><th className="sticky left-0 bg-surface"><span className="sr-only">Mes</span></th>{cols.map(y => <th key={y} className="py-1 text-sm font-bold">{y}</th>)}</tr></thead>
          <tbody>
            {MONTHS_SHORT.map((label, i) => (
              <tr key={label}>
                <th scope="row" className="sticky left-0 bg-surface pr-1 text-left font-semibold text-slate-500">{label}</th>
                {cols.map(y => {
                  const v = grid.get(y)[i], m = key(y, i);
                  if (m > now) return <td key={y} className="h-10 min-w-14 rounded-lg border border-dashed border-slate-200" />;
                  const { bg, fg } = heatColor(v, m === now ? Math.max(max, v) : max, Math.min(min, v || min));
                  return <td key={y} className="p-0"><button disabled={!v} onClick={() => onPick(m)} title={`${MONTHS_FULL[i]} ${y}: ${eur(v)}`} className={`h-10 w-full min-w-14 rounded-lg px-1 font-semibold tabular-nums transition enabled:active:scale-95 ${m === now ? 'ring-2 ring-inset ring-slate-900' : ''}`} style={{ backgroundColor: bg, color: fg }}>{v ? Math.round(v / 100).toLocaleString('es-ES') : '—'}</button></td>;
                })}
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th scope="row" className="sticky left-0 bg-surface text-left text-slate-500">Total</th>{cols.map(y => <td key={y} className="pt-2 text-center text-sm font-extrabold tabular-nums">{eur(total(list.filter(e => e.date.startsWith(`${y}-`))), 0)}</td>)}</tr></tfoot>
        </table>
      </div>
    </Card>
  );
}
