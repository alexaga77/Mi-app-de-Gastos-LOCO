import { eur } from '../lib/money.js';
import Delta from './ui/Delta.jsx';

// "vs. noviembre · 940 € · ▲ 4 %" dentro de una lista <dl>
export default function CompareLine({ label, value, now, hideDelta }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2.5">
      <dt className="min-w-0 truncate text-slate-600">{label}</dt>
      <dd className="flex shrink-0 items-center gap-2">
        <span className="font-semibold tabular-nums">{eur(value, 0)}</span>
        {!hideDelta && value > 0 && <Delta now={now} before={value} />}
      </dd>
    </div>
  );
}
