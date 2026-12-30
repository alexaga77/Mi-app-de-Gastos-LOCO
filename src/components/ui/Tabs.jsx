import { useEffect, useRef } from 'react';

// Pestañas subrayadas que se deslizan si no caben; la activa siempre queda a la vista
export default function Tabs({ value, onChange, options, label }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current?.querySelector('[aria-selected=true]');
    if (el) box.current.scrollTo({ left: el.offsetLeft - box.current.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' });
  }, [value]);
  return (
    <div ref={box} role="tablist" aria-label={label} className="no-scrollbar relative -mx-3 flex gap-1 overflow-x-auto border-b border-slate-200 px-3 sm:mx-0 sm:px-0">
      {options.map(o => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`-mb-px min-h-11 shrink-0 border-b-[3px] px-3 text-sm font-bold transition ${value === o.value ? 'text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          style={value === o.value ? { borderColor: 'var(--ledger)' } : undefined}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
