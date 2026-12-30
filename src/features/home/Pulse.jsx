// El pulso del mes: una lama por día, más alta cuanto más se movió. En raíz cuadrada, para que el alquiler no aplaste al resto
export default function Pulse({ days, today, color }) {
  const max = Math.sqrt(Math.max(1, ...days));
  return (
    <div className="flex h-14 -skew-x-[14deg] items-end gap-[3px] px-1.5" aria-hidden="true">
      {days.map((c, i) => {
        const future = today && i + 1 > today;
        return <span key={i} className="pulse-in flex-1" style={{ height: future ? 3 : `${Math.max(7, (Math.sqrt(c) / max) * 100)}%`, animationDelay: `${i * 12}ms`, backgroundColor: c && !future ? color : 'var(--color-slate-300)', opacity: future ? 0.5 : 1 }} />;
      })}
    </div>
  );
}
