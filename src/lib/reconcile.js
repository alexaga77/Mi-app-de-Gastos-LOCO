// Cuadre con el extracto del banco: mismo importe y fecha a ±N días, primero las coincidencias exactas
import { addDays, dayDiff } from './dates.js';

const sum = list => list.reduce((s, x) => s + (x.cents ?? x.amount_cents), 0);

export function reconcile(bank, expenses, { tolerance = 3, ignored = new Set() } = {}) {
  if (!bank.length) return null;
  const from = bank[0].date, to = bank.at(-1).date;
  const pool = expenses.filter(e => e.date >= addDays(from, -tolerance) && e.date <= addDays(to, tolerance));
  const active = bank.filter(b => !ignored.has(b.key));

  const used = new Set();
  const match = new Map();
  for (let d = 0; d <= tolerance; d++) {
    for (const b of active) {
      if (match.has(b.key)) continue;
      const e = pool.find(x => !used.has(x.id) && x.amount_cents === b.cents && Math.abs(dayDiff(x.date, b.date)) === d);
      if (e) { used.add(e.id); match.set(b.key, e); }
    }
  }

  const inRange = pool.filter(e => e.date >= from && e.date <= to);
  const unmatched = inRange.filter(e => !used.has(e.id));
  const isCash = e => (e.tags || []).includes('efectivo');
  const extra = unmatched.filter(e => !isCash(e));

  // Para lo que falta, sugiere un gasto parecido (mismo periodo, importe cercano): suele ser un error al teclear
  const hinted = new Set();
  const missing = active.filter(b => !match.has(b.key)).map(b => {
    const near = extra
      .filter(e => !hinted.has(e.id) && Math.abs(dayDiff(e.date, b.date)) <= tolerance && Math.abs(e.amount_cents - b.cents) <= Math.max(100, b.cents * 0.1))
      .sort((x, y) => Math.abs(x.amount_cents - b.cents) - Math.abs(y.amount_cents - b.cents))[0];
    if (near) hinted.add(near.id);
    return { ...b, near: near || null };
  });

  return {
    from, to,
    matched: active.filter(b => match.has(b.key)).map(b => ({ ...b, expense: match.get(b.key) })),
    missing,
    extra,
    cash: unmatched.filter(isCash),
    ignored: bank.filter(b => ignored.has(b.key)),
    bankTotal: sum(bank),
    appTotal: sum(inRange),
  };
}
