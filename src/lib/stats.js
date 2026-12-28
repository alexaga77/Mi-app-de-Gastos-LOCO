// Cálculos del comparador. Todo en céntimos; las listas son gastos { date, amount_cents, category_id, tags }
import { daysInMonth, prevMonth, todayLocal, ym } from './dates.js';

export const total = list => list.reduce((s, e) => s + e.amount_cents, 0);
export const inMonth = (list, m) => list.filter(e => e.date.startsWith(m));
export const inYear = (list, y) => list.filter(e => e.date.startsWith(`${y}-`));
export const sameMonthLastYear = m => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`;

// Hasta el día D de su mes (para comparar "a estas alturas")
export const upToDay = (list, d) => list.filter(e => Number(e.date.slice(8, 10)) <= d);
// Hasta el mismo mes-día de su año
export const upToMonthDay = (list, mmdd) => list.filter(e => e.date.slice(5) <= mmdd);

export function monthTotals(list) {
  const m = new Map();
  for (const e of list) { const k = ym(e.date); m.set(k, (m.get(k) || 0) + e.amount_cents); }
  return m;
}

/** Meses desde el primer gasto hasta `last` (incluido), en orden */
export function monthRange(list, last) {
  if (!list.length) return [];
  const first = list.reduce((min, e) => (e.date < min ? e.date : min), list[0].date).slice(0, 7);
  const out = [];
  for (let m = last; m >= first; m = prevMonth(m)) out.unshift(m);
  return out;
}

/** Media de los meses completos anteriores a `m` (cuenta meses sin gastos como 0) */
export function historicAvg(list, m) {
  const months = monthRange(list, prevMonth(m));
  if (!months.length) return null;
  const totals = monthTotals(list);
  return Math.round(months.reduce((s, k) => s + (totals.get(k) || 0), 0) / months.length);
}

/** Gasto acumulado día a día de un mes */
export function cumulative(list, m, untilDay = 31) {
  const [y, mo] = m.split('-').map(Number);
  const n = daysInMonth(y, mo);
  const days = Array(n).fill(0);
  for (const e of list) if (e.date.startsWith(m)) days[Number(e.date.slice(8, 10)) - 1] += e.amount_cents;
  let acc = 0;
  return days.map((v, i) => (i < untilDay ? (acc += v) : null));
}

/** Resumen de un mes frente al anterior, al mismo mes del año pasado y a la media */
export function monthSummary(list, m, today = todayLocal()) {
  const isCurrent = ym(today) === m;
  const day = isCurrent ? Number(today.slice(8, 10)) : 31;
  const cur = inMonth(list, m), prev = inMonth(list, prevMonth(m)), ly = inMonth(list, sameMonthLastYear(m));
  return {
    month: m, isCurrent, day,
    total: total(cur), count: cur.length,
    prev: { month: prevMonth(m), full: total(prev), sameDay: total(upToDay(prev, day)) },
    lastYear: { month: sameMonthLastYear(m), full: total(ly), sameDay: total(upToDay(ly, day)) },
    avg: historicAvg(list, m),
  };
}

/** Totales por categoría padre, con el desglose por subcategoría */
export function breakdown(list, tree) {
  const roots = new Map();
  for (const e of list) {
    const rid = tree.rootOf(e.category_id)?.id || 'none';
    let r = roots.get(rid);
    if (!r) roots.set(rid, (r = { id: rid, cents: 0, count: 0, subs: new Map() }));
    r.cents += e.amount_cents;
    r.count++;
    r.subs.set(e.category_id, (r.subs.get(e.category_id) || 0) + e.amount_cents);
  }
  return [...roots.values()]
    .map(r => ({ ...r, subs: [...r.subs].map(([id, cents]) => ({ id, cents })).sort((a, b) => b.cents - a.cents) }))
    .sort((a, b) => b.cents - a.cents);
}

/** Dos periodos lado a lado por categoría (y subcategoría) */
export function compareBreakdown(listA, listB, tree) {
  const a = breakdown(listA, tree), b = breakdown(listB, tree);
  const ids = new Set([...a, ...b].map(r => r.id));
  return [...ids].map(id => {
    const ra = a.find(r => r.id === id), rb = b.find(r => r.id === id);
    const subIds = new Set([...(ra?.subs || []), ...(rb?.subs || [])].map(s => s.id));
    const subs = [...subIds].map(sid => ({
      id: sid,
      a: ra?.subs.find(s => s.id === sid)?.cents || 0,
      b: rb?.subs.find(s => s.id === sid)?.cents || 0,
    })).sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b));
    return { id, a: ra?.cents || 0, b: rb?.cents || 0, subs };
  }).sort((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b));
}

/** Total de cada mes de un año (12 posiciones) */
export function yearByMonth(list, y) {
  const out = Array(12).fill(0);
  for (const e of list) if (e.date.startsWith(`${y}-`)) out[Number(e.date.slice(5, 7)) - 1] += e.amount_cents;
  return out;
}

/** Años con datos, del más reciente al más antiguo */
export const yearsOf = list => [...new Set(list.map(e => Number(e.date.slice(0, 4))))].sort((a, b) => b - a);

/** Mapa de calor años × meses. El mes en curso (a medias) no cuenta para la escala */
export function heatmap(list, currentYm = '') {
  const years = yearsOf(list);
  const grid = new Map(years.map(y => [y, yearByMonth(list, y)]));
  const values = years.flatMap(y => grid.get(y).filter((v, m) => v > 0 && `${y}-${String(m + 1).padStart(2, '0')}` !== currentYm));
  return { years, grid, max: Math.max(0, ...values), min: values.length ? Math.min(...values) : 0 };
}

/** Gasto total por etiqueta */
export function tagTotals(list) {
  const m = new Map();
  for (const e of list) for (const t of e.tags || []) {
    const r = m.get(t) || { tag: t, cents: 0, count: 0 };
    r.cents += e.amount_cents; r.count++;
    m.set(t, r);
  }
  return [...m.values()].sort((a, b) => b.cents - a.cents);
}

/** Resumen anual. Si es el año en curso, compara con el año anterior hasta la misma fecha */
export function annualSummary(list, y, tree, today = todayLocal()) {
  const isCurrent = Number(today.slice(0, 4)) === y;
  const mmdd = isCurrent ? today.slice(5) : '12-31';
  const cur = inYear(list, y), prev = inYear(list, y - 1);
  const months = yearByMonth(list, y);
  const monthsElapsed = isCurrent ? Number(today.slice(5, 7)) : 12;
  // Mes más caro/tranquilo solo entre meses cerrados (el mes en curso va a medias)
  const closed = isCurrent && monthsElapsed > 1 ? monthsElapsed - 1 : monthsElapsed;
  const active = months.slice(0, closed).map((cents, i) => ({ m: i, cents }));
  const sorted = [...active].sort((a, b) => b.cents - a.cents);
  const biggest = cur.reduce((max, e) => (!max || e.amount_cents > max.amount_cents ? e : max), null);
  const t = total(cur);
  return {
    year: y, isCurrent, total: t, count: cur.length,
    avgMonth: monthsElapsed ? Math.round(t / monthsElapsed) : 0,
    maxMonth: sorted[0] || null,
    minMonth: sorted.at(-1) || null,
    biggest,
    days: new Set(cur.map(e => e.date)).size,
    top: breakdown(cur, tree).slice(0, 5),
    tags: tagTotals(cur).slice(0, 5),
    prev: { full: total(prev), samePeriod: total(upToMonthDay(prev, mmdd)) },
    months,
  };
}

/** Evolución mensual de una categoría (padre incluye sus subcategorías) */
export function categorySeries(list, tree, catId) {
  const ids = new Set([catId, ...tree.subsOf(catId).map(s => s.id)]);
  return list.filter(e => ids.has(e.category_id));
}

/** Varios periodos a la vez por categoría: values[i] corresponde a lists[i] */
export function compareMany(lists, tree) {
  const maps = lists.map(l => new Map(breakdown(l, tree).map(r => [r.id, r])));
  const byMax = (x, y) => Math.max(...y.values) - Math.max(...x.values);
  return [...new Set(maps.flatMap(m => [...m.keys()]))].map(id => {
    const subs = maps.map(m => new Map((m.get(id)?.subs || []).map(s => [s.id, s.cents])));
    return {
      id,
      values: maps.map(m => m.get(id)?.cents || 0),
      subs: [...new Set(subs.flatMap(m => [...m.keys()]))].map(sid => ({ id: sid, values: subs.map(m => m.get(sid) || 0) })).sort(byMax),
    };
  }).sort(byMax);
}

/** Totales mes a mes ya sumados. Desde `until` (nº de meses) devuelve null para no pintar el futuro */
export function runningTotal(months, until = 12) {
  let acc = 0;
  return months.map((v, i) => { acc += v; return i < until ? acc : null; });
}

/** Primer día con datos (o null) */
export const firstDate = list => list.reduce((min, e) => (!min || e.date < min ? e.date : min), null);
