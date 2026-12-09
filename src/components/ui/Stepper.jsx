import Icon from './Icon.jsx';

// ‹ Diciembre 2026 › — navegar por meses o años
export default function Stepper({ label, onPrev, onNext, canNext = true, canPrev = true, className = '' }) {
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <button className="icon-btn size-9" onClick={onPrev} disabled={!canPrev} aria-label="Anterior"><Icon name="left" /></button>
      <span className="min-w-36 text-center text-sm font-bold">{label}</span>
      <button className="icon-btn size-9 disabled:opacity-30" onClick={onNext} disabled={!canNext} aria-label="Siguiente"><Icon name="right" /></button>
    </div>
  );
}
