import { useMemo, useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { byDay } from '../../lib/insights.js';
import { firstDate, monthTotals } from '../../lib/stats.js';
import { daysInMonth, MONTHS_FULL, MONTHS_SHORT, monthLabel, nextMonth, prevMonth, todayLocal, ym } from '../../lib/dates.js';
import { eur, eurShort } from '../../lib/money.js';
import { has, inPeriod, labelOf, monthP, monthsP, presets, quarterP, sameP, weekday, yearP } from '../../lib/period.js';
import { total } from '../../lib/stats.js';
import Modal from '../ui/Modal.jsx';
import Segmented from '../ui/Segmented.jsx';
import Icon from '../ui/Icon.jsx';

const pad = n => String(n).padStart(2, '0');

/**
 * Elegir cualquier periodo: un toque en un mes, trimestre o año lo aplica; con "Elegir tramo" se marcan inicio y fin.
 * Cada mes enseña cuánto sumó, para elegir viendo los datos.
 */
export default function PeriodSheet({ title = 'Elegir periodo', value, onPick, onClose }) {
  const { list } = useLedger();
  const today = todayLocal(), first = firstDate(list) || today;
  const [tab, setTab] = useState('months');
  const [range, setRange] = useState(false);
  const [from, setFrom] = useState(null); // inicio del tramo a medio elegir
  const done = p => { onPick(p); onClose(); };
  const pickMonth = m => { if (!range) return done(monthP(m)); if (!from) return setFrom(m); done(monthsP(from, m)); };
  const switchTab = t => { setTab(t); setFrom(null); };

  return (
    <Modal open title={title} onClose={onClose} autoFocus={false} size="lg">
      <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
        {presets(today, first).map(({ label, p }) => (
          <button key={label} className={`chip ${sameP(p, value) ? 'border-slate-900 bg-slate-900 text-surface hover:bg-slate-900' : ''}`} onClick={() => done(p)}>{label}</button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={tab} onChange={switchTab} label="Cómo elegir" className="flex-1" options={[{ value: 'months', label: 'Meses y años' }, { value: 'days', label: 'Días' }]} />
        {tab === 'months' && (
          <button role="switch" aria-checked={range} onClick={() => { setRange(!range); setFrom(null); }} className="flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-700">
            <span className={`flex h-6 w-10 items-center rounded-full p-0.5 transition ${range ? 'bg-slate-900' : 'bg-slate-300'}`}><span className={`size-5 rounded-full bg-surface shadow transition ${range ? 'translate-x-4' : ''}`} /></span>
            Elegir tramo
          </button>
        )}
      </div>
      {tab === 'months'
        ? <Months {...{ value, today, first, from, range, pickMonth, done, list }} />
        : <Days {...{ value, today, first, from, setFrom, done, list }} />}
    </Modal>
  );
}

function Months({ value, today, first, from, range, pickMonth, done, list }) {
  const totals = useMemo(() => monthTotals(list), [list]);
  const max = Math.max(1, ...totals.values());
  const now = ym(today), thisYear = Number(today.slice(0, 4));
  const years = Array.from({ length: thisYear - Number(first.slice(0, 4)) + 1 }, (_, i) => thisYear - i);
  return (
    <div className="space-y-5">
      {range && <p className="text-sm text-slate-600" aria-live="polite">{from ? <>Desde <b>{monthLabel(from).toLowerCase()}</b>. Toca el último mes.</> : 'Toca el primer mes del tramo.'}</p>}
      {years.map(y => {
        const sum = [...totals].reduce((s, [m, c]) => s + (m.startsWith(`${y}-`) ? c : 0), 0);
        return (
          <section key={y} aria-label={String(y)}>
            <div className="mb-2 flex items-center gap-2">
              <button onClick={() => done(yearP(y))} className={`flex min-h-10 items-baseline gap-2 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-slate-100 ${sameP(value, yearP(y)) ? 'bg-slate-100' : ''}`}>
                <span className="text-lg font-extrabold tabular-nums">{y}</span><span className="text-xs tabular-nums text-slate-500">{eur(sum, 0)}</span>
              </button>
              <div className="ml-auto flex gap-1">
                {[1, 2, 3, 4].map(q => {
                  const p = quarterP(y, q);
                  return <button key={q} disabled={p.from > today || p.to < first} onClick={() => done(p)} aria-label={labelOf(p)} className={`min-h-9 rounded-lg px-2.5 text-xs font-bold transition disabled:opacity-30 ${sameP(p, value) ? 'bg-slate-900 text-surface' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>T{q}</button>;
                })}
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {MONTHS_SHORT.map((label, i) => {
                const m = `${y}-${pad(i + 1)}`, cents = totals.get(m) || 0, off = m > now || m < first.slice(0, 7);
                const on = from ? from === m : has(value, `${m}-01`) && has(value, monthP(m).to);
                return (
                  <button key={m} disabled={off} onClick={() => pickMonth(m)} aria-label={`${MONTHS_FULL[i]} ${y}, ${eur(cents, 0)}`} aria-pressed={on}
                    className={`relative overflow-hidden rounded-xl border px-2 pb-2.5 pt-1.5 text-left transition active:scale-95 disabled:opacity-30 ${on ? 'border-slate-900 bg-slate-900 text-surface' : 'border-slate-200 enabled:hover:bg-slate-50'}`}>
                    <span className="block text-sm font-bold">{label}</span>
                    <span className={`block text-[11px] tabular-nums ${on ? 'opacity-80' : 'text-slate-500'}`}>{off ? '·' : eurShort(cents)}</span>
                    {!off && <span className="absolute inset-x-0 bottom-0 h-1 origin-left" style={{ transform: `scaleX(${cents / max})`, backgroundColor: 'var(--ledger)' }} />}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Days({ value, today, first, from, setFrom, done, list }) {
  const [m, setM] = useState(ym(value.to > today ? today : value.to));
  const days = useMemo(() => byDay(inPeriod(list, monthP(m))), [list, m]);
  const pick = d => { if (!from) return setFrom(d); done(from <= d ? { from, to: d } : { from: d, to: from }); };
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button className="icon-btn" disabled={m <= first.slice(0, 7)} onClick={() => setM(prevMonth(m))} aria-label="Mes anterior"><Icon name="left" /></button>
        <div className="text-center"><div className="font-bold">{monthLabel(m)}</div><div className="text-xs tabular-nums text-slate-500">{eur(total(inPeriod(list, monthP(m))), 0)}</div></div>
        <button className="icon-btn disabled:opacity-30" disabled={m >= ym(today)} onClick={() => setM(nextMonth(m))} aria-label="Mes siguiente"><Icon name="right" /></button>
      </div>
      <p className="mb-2 text-center text-sm text-slate-600" aria-live="polite">{from ? 'Toca el último día (o el mismo, para un solo día)' : 'Toca el primer día'}</p>
      <MonthGrid m={m} render={d => {
        const on = from ? d === from : has(value, d), cents = days.get(d) || 0;
        return (
          <button key={d} disabled={d > today} onClick={() => pick(d)} aria-pressed={on}
            className={`flex aspect-square min-h-11 w-full flex-col items-center justify-center rounded-xl text-sm font-semibold transition disabled:opacity-30 ${on ? 'bg-slate-900 text-surface' : 'hover:bg-slate-100'}`}>
            {Number(d.slice(8))}<span className={`text-[10px] font-normal tabular-nums ${on ? 'opacity-80' : 'text-slate-500'}`}>{cents ? Math.round(cents / 100) : ''}</span>
          </button>
        );
      }} />
    </div>
  );
}

/** Rejilla de un mes, de lunes a domingo */
export function MonthGrid({ m, render }) {
  const lead = (weekday(`${m}-01`) + 6) % 7, n = daysInMonth(Number(m.slice(0, 4)), Number(m.slice(5, 7)));
  return (
    <div className="grid grid-cols-7 gap-1">
      {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => <div key={d} className="pb-1 text-center text-xs font-bold text-slate-500">{d}</div>)}
      {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
      {Array.from({ length: n }, (_, i) => render(`${m}-${pad(i + 1)}`))}
    </div>
  );
}
