// Dinero siempre en céntimos enteros: sin errores de coma flotante al sumar

/** Convierte número o texto ("-1.234,56 €", "12,5", "(30.00)") en céntimos con signo. NaN si no es válido. */
export function parseCents(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(Number((v * 100).toPrecision(12))) : NaN;
  let s = String(v ?? '').replace(/eur/gi, '').replace(/[€\s ]/g, '');
  if (!s) return NaN;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.endsWith('-')) { neg = true; s = s.slice(0, -1); }
  if (s.startsWith('-')) { neg = true; s = s.slice(1); } else if (s.startsWith('+')) s = s.slice(1);
  const comma = s.lastIndexOf(','), dot = s.lastIndexOf('.');
  if (comma > -1 && dot > -1) {
    // El último separador es el decimal
    s = comma > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (comma > -1) {
    s = s.slice(0, comma).replace(/,/g, '') + '.' + s.slice(comma + 1);
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ''); // "1.234" = mil doscientos (formato español)
  }
  if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) return NaN;
  const cents = Math.round(Number((Number(s) * 100).toPrecision(12)));
  return neg ? -cents : cents;
}

export const toCents = parseCents;
export const fromCents = c => c / 100;

export function eur(cents, decimals = 2) {
  // useGrouping 'always': 1.218 € (por defecto es-ES no separa los miles con 4 cifras)
  return (cents / 100).toLocaleString('es-ES', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: 'always' }) + '\u00a0€';
}

// Importe compacto para ejes y celdas pequeñas: 1,2 k€
export function eurShort(cents) {
  const v = cents / 100;
  if (Math.abs(v) >= 1000) return `${(v / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })}\u00a0k€`;
  return `${Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' })}\u00a0€`;
}

export const signedEur = (cents, decimals = 0) => `${cents > 0 ? '+' : cents < 0 ? '−' : ''}${eur(Math.abs(cents), decimals)}`;

export function pct(n, decimals = 0) {
  if (!Number.isFinite(n)) return '—';
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('es-ES', { maximumFractionDigits: decimals })} %`;
}

export const change = (now, before) => (before > 0 ? ((now - before) / before) * 100 : NaN);

// Texto del teclado ("12,5") a céntimos positivos; 0 si está vacío
export const keypadToCents = s => { const c = parseCents(s); return Number.isFinite(c) ? Math.abs(c) : 0; };
// Con céntimos siempre dos decimales (29,90, no 29,9)
export const centsToInput = c => (c ? (c / 100).toLocaleString('es-ES', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2, useGrouping: false }) : '');
