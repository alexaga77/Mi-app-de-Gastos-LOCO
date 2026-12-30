import { useState } from 'react';
import { useLedger } from '../../context/LedgerContext.jsx';
import { firstDate } from '../../lib/stats.js';
import { todayLocal } from '../../lib/dates.js';
import { labelOf, shiftP } from '../../lib/period.js';
import Icon from '../ui/Icon.jsx';
import PeriodSheet from './PeriodSheet.jsx';

// ‹ Diciembre 2026 ▾ › — flechas para moverse, y al tocar el nombre se elige cualquier periodo
export default function PeriodBar({ value, onChange, className = '' }) {
  const { list } = useLedger();
  const [open, setOpen] = useState(false);
  const today = todayLocal(), first = firstDate(list) || today;
  const prev = shiftP(value, -1), next = shiftP(value, 1);
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <button className="icon-btn disabled:opacity-30" onClick={() => onChange(prev)} disabled={prev.to < first} aria-label="Periodo anterior"><Icon name="left" /></button>
      <button onClick={() => setOpen(true)} aria-haspopup="dialog" className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-base font-extrabold tracking-tight transition hover:bg-slate-100 active:scale-[0.98]">
        <span className="truncate">{labelOf(value)}</span><Icon name="chevron" className="size-4 shrink-0 text-slate-500" />
      </button>
      <button className="icon-btn disabled:opacity-30" onClick={() => onChange(next)} disabled={next.from > today} aria-label="Periodo siguiente"><Icon name="right" /></button>
      {open && <PeriodSheet value={value} onPick={onChange} onClose={() => setOpen(false)} />}
    </div>
  );
}
