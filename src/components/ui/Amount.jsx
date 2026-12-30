import { useTween } from '../../hooks/useTween.js';
import { eur } from '../../lib/money.js';

// Importe que cuenta hasta su valor al cambiar de periodo
export default function Amount({ cents, decimals = 0, className = '' }) {
  const v = useTween(cents, 420);
  return <span className={`tabular-nums ${className}`} aria-label={eur(cents, decimals)}>{eur(Math.round(v), decimals)}</span>;
}
