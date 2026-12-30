// Tarjeta con título, explicación corta y acción a la derecha
export default function Card({ title, sub, action, children, className = '', flush = false }) {
  return (
    <section className={`card ${flush ? 'overflow-hidden' : 'p-4 sm:p-5'} ${className}`} aria-label={title}>
      {title && (
        <div className={`flex items-start justify-between gap-3 ${flush ? 'px-4 pt-4 sm:px-5' : ''} mb-3`}>
          <div className="min-w-0"><h2 className="text-base font-bold leading-snug">{title}</h2>{sub && <p className="text-xs text-slate-500">{sub}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
