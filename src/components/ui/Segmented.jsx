// Control segmentado (pestañas compactas)
export default function Segmented({ value, onChange, options, label, className = '' }) {
  return (
    <div role="tablist" aria-label={label} className={`cut flex gap-1 bg-slate-200/80 p-1 [--cut:11px] ${className}`}>
      {options.map(o => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`cut min-h-9 flex-1 whitespace-nowrap px-3 text-sm font-semibold transition-colors [--cut:8px] ${value === o.value ? 'bg-slate-900 text-surface' : 'text-slate-600 hover:text-slate-900'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
