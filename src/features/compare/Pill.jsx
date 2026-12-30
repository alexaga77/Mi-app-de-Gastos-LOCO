import { useLedger } from '../../context/LedgerContext.jsx';

export function Pill({ on, onClick, disabled, children }) {
  const L = useLedger();
  return (
    <button onClick={onClick} disabled={disabled} aria-pressed={on} className={`min-h-9 whitespace-nowrap cut border [--cut:9px] px-2 sm:px-3 text-sm font-semibold transition disabled:opacity-40 ${on ? L.on : 'border-slate-200 bg-surface text-slate-600 enabled:hover:bg-slate-50'}`}>
      {children}
    </button>
  );
}
