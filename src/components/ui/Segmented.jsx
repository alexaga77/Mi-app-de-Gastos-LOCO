// Control segmentado (pestañas compactas)
export default function Segmented({ value, onChange, options, label, className = '' }) {
  return (
    <div role="tablist" aria-label={label} className={`flex gap-1 rounded-xl bg-slate-200/70 p-1 ${className}`}>
      {options.map(o => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`min-h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition ${value === o.value ? 'bg-surface text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
