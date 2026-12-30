// Periodo = { from, to } en ISO, ambos incluidos. Todo lo que se compara o filtra usa esta forma
import { addDays, addMonthsClamped, dayDiff, daysInMonth, MONTHS_LOWER, MONTHS_SHORT, monthLabel, prevMonth, ym } from './dates.js';

const pad = n => String(n).padStart(2, '0');
const endOfMonth = m => `${m}-${pad(daysInMonth(Number(m.slice(0, 4)), Number(m.slice(5, 7))))}`;

export const monthP = m => ({ from: `${m}-01`, to: endOfMonth(m) });
export const monthsP = (a, b) => (a <= b ? { from: `${a}-01`, to: endOfMonth(b) } : monthsP(b, a));
export const yearP = y => ({ from: `${y}-01-01`, to: `${y}-12-31` });
export const quarterP = (y, q) => monthsP(`${y}-${pad(q * 3 - 2)}`, `${y}-${pad(q * 3)}`);
/** Últimos n meses naturales, con el de `today` incluido */
export const lastMonthsP = (n, today) => monthsP(ym(addMonthsClamped(`${ym(today)}-01`, 1 - n)), ym(today));

export const daysIn = p => dayDiff(p.to, p.from) + 1;
export const has = (p, iso) => iso >= p.from && iso <= p.to;
export const inPeriod = (list, p) => list.filter(e => has(p, e.date));
export const sameP = (a, b) => a.from === b.from && a.to === b.to;

const monthCount = p => (Number(p.to.slice(0, 4)) - Number(p.from.slice(0, 4))) * 12 + Number(p.to.slice(5, 7)) - Number(p.from.slice(5, 7)) + 1;

/** 'month' | 'quarter' | 'year' | 'months' (meses enteros) | 'days' */
export function kindOf(p) {
  if (!p.from.endsWith('-01') || p.to !== endOfMonth(ym(p.to))) return 'days';
  const n = monthCount(p), m = Number(p.from.slice(5, 7));
  if (n === 1) return 'month';
  if (n === 12 && m === 1) return 'year';
  if (n === 3 && m % 3 === 1) return 'quarter';
  return 'months';
}

const dayShort = iso => `${Number(iso.slice(8, 10))} ${MONTHS_SHORT[Number(iso.slice(5, 7)) - 1].toLowerCase()}`;
const monthShort = m => `${MONTHS_SHORT[Number(m.slice(5, 7)) - 1]} ${m.slice(2, 4)}`;

export function labelOf(p) {
  const y = p.from.slice(0, 4), y2 = p.to.slice(0, 4);
  switch (kindOf(p)) {
    case 'month': return monthLabel(ym(p.from));
    case 'year': return y;
    case 'quarter': return `${Math.ceil(Number(p.from.slice(5, 7)) / 3)}.º trimestre ${y}`;
    case 'months': return p.from.endsWith('-01-01') && p.to.endsWith('-12-31') ? `${y} – ${y2}` : `${monthShort(p.from)} – ${monthShort(p.to)}`;
    default: return p.from === p.to ? `${dayShort(p.from)} ${y}` : `${dayShort(p.from)}${y === y2 ? '' : ` ${y}`} – ${dayShort(p.to)} ${y2}`;
  }
}
/** Etiqueta corta para leyendas y tablas */
export function shortOf(p) {
  const k = kindOf(p);
  return k === 'month' ? monthShort(p.from) : k === 'quarter' ? `T${Math.ceil(Number(p.from.slice(5, 7)) / 3)} ${p.from.slice(2, 4)}` : labelOf(p);
}

/** Mueve el periodo n veces su propia duración (−1 = el anterior). Los meses enteros siguen siendo meses enteros */
export function shiftP(p, n) {
  if (kindOf(p) === 'days') { const d = daysIn(p) * n; return { from: addDays(p.from, d), to: addDays(p.to, d) }; }
  return shiftMonths(p, monthCount(p) * n);
}
/** Mismo tramo de hace `years` años */
export const yearsAgo = (p, years) => shiftMonths(p, -12 * years);

function shiftMonths(p, n) {
  const whole = kindOf(p) !== 'days';
  const to = whole ? endOfMonth(ym(addMonthsClamped(`${ym(p.to)}-01`, n))) : addMonthsClamped(p.to, n);
  return { from: addMonthsClamped(p.from, n), to };
}

/**
 * Con qué se compara `a`. cmp = { mode: 'prev' } | { mode: 'years', years: [2025, 2024] } | { mode: 'custom', period }
 * Si `a` está a medias y `fair` es true, los demás se cortan a la misma altura.
 */
export function comparisons(a, cmp, today, fair = true) {
  const cut = fair && has(a, today) && a.to > today ? today : null;
  const y = Number(a.from.slice(0, 4));
  const build = (p, cutAt) => ({ p, full: p, ...(cut && cutAt < p.to ? { p: { from: p.from, to: cutAt } } : {}) });
  if (cmp.mode === 'custom') return [build(cmp.period, cut && addDays(cmp.period.from, dayDiff(cut, a.from)))];
  if (cmp.mode === 'years') return cmp.years.map(year => build(yearsAgo(a, y - year), cut && addMonthsClamped(cut, (year - y) * 12)));
  const prev = shiftP(a, -1);
  return [build(prev, cut && (kindOf(a) === 'days' ? addDays(cut, -daysIn(a)) : addMonthsClamped(cut, -monthCount(a))))];
}

// ---------- Agrupar en el tiempo ----------
export const GRAINS = [
  { value: 'day', label: 'Días', days: 1 },
  { value: 'week', label: 'Semanas', days: 7 },
  { value: 'month', label: 'Meses', days: 30.4 },
  { value: 'quarter', label: 'Trimestres', days: 91.3 },
  { value: 'year', label: 'Años', days: 365.25 },
];

export const weekStart = iso => { const [y, m, d] = iso.split('-').map(Number); return addDays(iso, -((new Date(y, m - 1, d).getDay() + 6) % 7)); };

const keyOf = {
  day: iso => iso,
  week: weekStart,
  month: iso => iso.slice(0, 7),
  quarter: iso => `${iso.slice(0, 4)}-T${Math.ceil(Number(iso.slice(5, 7)) / 3)}`,
  year: iso => iso.slice(0, 4),
};
const spanOf = {
  day: iso => ({ from: iso, to: iso }),
  week: iso => { const from = weekStart(iso); return { from, to: addDays(from, 6) }; },
  month: iso => monthP(ym(iso)),
  quarter: iso => quarterP(Number(iso.slice(0, 4)), Math.ceil(Number(iso.slice(5, 7)) / 3)),
  year: iso => yearP(iso.slice(0, 4)),
};
const tickOf = {
  day: p => dayShort(p.from),
  week: p => dayShort(p.from),
  month: p => (p.from.slice(5, 7) === '01' ? monthShort(p.from) : MONTHS_SHORT[Number(p.from.slice(5, 7)) - 1]),
  quarter: p => shortOf(p),
  year: p => p.from.slice(0, 4),
};
const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const weekday = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };

/** Tramos seguidos de un periodo, también los vacíos: [{ from, to, tick, title, cents, count }] */
export function buckets(list, p, grain) {
  const out = [], index = new Map();
  for (let d = p.from; d <= p.to;) {
    const span = spanOf[grain](d);
    index.set(keyOf[grain](d), out.length);
    const clipped = { from: span.from < p.from ? p.from : span.from, to: span.to > p.to ? p.to : span.to };
    out.push({
      ...clipped, cents: 0, count: 0, tick: tickOf[grain](span),
      title: grain === 'day' ? `${WEEKDAYS[weekday(d)]} ${labelOf(span)}` : grain === 'week' ? `Semana del ${labelOf(span)}` : labelOf(span),
    });
    d = addDays(span.to, 1);
  }
  for (const e of list) {
    if (!has(p, e.date)) continue;
    const b = out[index.get(keyOf[grain](e.date))];
    b.cents += e.amount_cents; b.count++;
  }
  return out;
}

/** Detalle razonable para la duración: días en un mes, meses en un año… */
export function autoGrain(p) {
  const n = daysIn(p);
  return n <= 62 ? 'day' : n <= 210 ? 'week' : n <= 1600 ? 'month' : n <= 3700 ? 'quarter' : 'year';
}

/** Atajos del selector */
export function presets(today, first) {
  const m = ym(today), y = Number(today.slice(0, 4));
  return [
    { label: 'Este mes', p: monthP(m) },
    { label: 'Mes pasado', p: monthP(prevMonth(m)) },
    { label: 'Últimos 7 días', p: { from: addDays(today, -6), to: today } },
    { label: 'Últimos 30 días', p: { from: addDays(today, -29), to: today } },
    { label: 'Últimos 3 meses', p: lastMonthsP(3, today) },
    { label: 'Últimos 12 meses', p: lastMonthsP(12, today) },
    { label: 'Este año', p: yearP(y) },
    { label: 'Año pasado', p: yearP(y - 1) },
    { label: 'Todo', p: { from: `${ym(first || today)}-01`, to: endOfMonth(m) } },
  ];
}

export const longDate = iso => `${Number(iso.slice(8, 10))} de ${MONTHS_LOWER[Number(iso.slice(5, 7)) - 1]}`;
