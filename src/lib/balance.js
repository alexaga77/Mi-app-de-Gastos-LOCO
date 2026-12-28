// Ahorro = ingresos − gastos. Solo cuentan los meses con algún ingreso apuntado:
// sin ese filtro, los años en los que solo se apuntaban gastos saldrían en números rojos
import { inMonth, total, yearByMonth } from './stats.js';
import { todayLocal } from './dates.js';

const result = (income, spent) => ({ income, spent, saved: income - spent, rate: income > 0 ? ((income - spent) / income) * 100 : null });

export const monthBalance = (expenses, incomes, m) => result(total(inMonth(incomes, m)), total(inMonth(expenses, m)));

export function yearBalance(expenses, incomes, y, today = todayLocal()) {
  const inc = yearByMonth(incomes, y), exp = yearByMonth(expenses, y);
  const months = inc.map((v, i) => (v > 0 ? { m: i, ...result(v, exp[i]) } : null));
  const counted = months.filter(Boolean);
  const elapsed = Number(today.slice(0, 4)) === y ? Number(today.slice(5, 7)) : 12;
  const sum = k => counted.reduce((s, x) => s + x[k], 0);
  return { year: y, months, counted: counted.length, elapsed, ...result(sum('income'), sum('spent')) };
}

/** Ahorro acumulado mes a mes (null en los meses que aún no han llegado) */
export function savedByMonth(b) {
  let acc = 0;
  return b.months.map((x, i) => { acc += x?.saved || 0; return i < b.elapsed ? acc : null; });
}
