import { eur } from './money.js';
import { monthSummary } from './stats.js';
import { MONTHS_FULL, MONTHS_SHORT, todayLocal, ym } from './dates.js';

/** Texto del widget: gasto del mes en curso y cómo va contra el mes anterior al mismo día */
export function widgetData(expenses, profileName, showProfile, today = todayLocal()) {
  const m = ym(today);
  const s = monthSummary(expenses, m, today);
  const month = MONTHS_FULL[Number(m.slice(5, 7)) - 1];
  const prevShort = MONTHS_SHORT[Number(s.prev.month.slice(5, 7)) - 1].toLowerCase();
  const before = s.prev.sameDay;
  let delta = `${s.count} ${s.count === 1 ? 'gasto' : 'gastos'}`, trend = 'same';
  if (before > 0) {
    const pct = Math.round(((s.total - before) / before) * 100);
    trend = pct > 0 ? 'up' : pct < 0 ? 'down' : 'same';
    delta = `${pct > 0 ? '▲' : pct < 0 ? '▼' : '='} ${Math.abs(pct)} % vs. ${prevShort}`;
  }
  return { month: m, label: showProfile ? `${month} · ${profileName}` : month, total: eur(s.total), delta, trend };
}
