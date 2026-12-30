import { useTween } from '../../hooks/useTween.js';
import { eur } from '../../lib/money.js';

// Importe que cuenta hasta su valor al cambiar de periodo. hero: los céntimos y el € van más pequeños
export default function Amount({ cents, decimals = 0, className = '', hero = false }) {
  const text = eur(Math.round(useTween(cents, 420)), decimals);
  const at = hero ? text.search(/,\d+/) : -1, cut = at < 0 ? text.length : at;
  return <span className={`num ${className}`} role="text" aria-label={eur(cents, decimals)}>{text.slice(0, cut)}{cut < text.length && <span className="text-[0.5em] opacity-80">{text.slice(cut)}</span>}</span>;
}
