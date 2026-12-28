import { useLedger } from '../../context/LedgerContext.jsx';
import { pickYears, toggleYear, yearCandidates, yearColor } from '../../lib/years.js';
import { Pill } from './Pill.jsx';

const PRESETS = [[1, '1 año'], [2, '2 años'], [3, '3 años'], ['all', 'Todos']];

// Con cuántos años se compara: uno, dos, tres, todos, o los que se marquen a mano
export default function YearPicker({ base, years, sel, onChange, palette }) {
  const L = useLedger();
  const colors = palette || L.years;
  const options = yearCandidates(years, base);
  const picked = pickYears(years, base, sel);
  if (!options.length) return null;
  // Si se pidieron 3 años y aquí solo hay 2, son todos
  const preset = Number(sel.mode) > options.length ? 'all' : sel.mode;
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-4 items-center gap-1.5 sm:flex" role="group" aria-label="Con cuántos años comparar">
        <span className="mr-0.5 hidden text-sm text-slate-500 sm:inline">contra</span>
        {PRESETS.map(([mode, label]) => (
          <Pill key={mode} on={preset === mode} disabled={mode !== 'all' && mode > options.length} onClick={() => onChange({ mode })}>{label}</Pill>
        ))}
      </div>
      {options.length > 1 && (
        <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3" role="group" aria-label="Elegir años sueltos">
          {[...options].sort((a, b) => b - a).map(y => {
            const on = picked.includes(y);
            return (
              <button key={y} aria-pressed={on} onClick={() => onChange(toggleYear(years, base, sel, y))}
                className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-semibold tabular-nums transition ${on ? 'border-slate-300 bg-slate-100 text-slate-900' : 'border-dashed border-slate-300 text-slate-500 hover:bg-slate-50'}`}>
                <span className="size-2.5 rounded-full" style={on ? { backgroundColor: yearColor(years, base, y, colors) } : { boxShadow: 'inset 0 0 0 1.5px currentColor' }} aria-hidden="true" />
                {y}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
