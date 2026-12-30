// Lo medible de un periodo y de todo el historial. Funciones puras, en céntimos
import { addDays, dayDiff, daysInMonth, prevMonth, ym } from './dates.js';
import { breakdown, firstDate, inMonth, monthRange, monthTotals, total, upToDay } from './stats.js';
import { daysIn, inPeriod, monthP, weekday, weekStart } from './period.js';
import { norm } from './text.js';

const sum = a => a.reduce((s, v) => s + v, 0);
export const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2); };
const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.round(q * (s.length - 1))))]; };

export function byDay(list) {
  const m = new Map();
  for (const e of list) m.set(e.date, (m.get(e.date) || 0) + e.amount_cents);
  return m;
}

/** Parte del periodo que ya ha pasado y tiene historial detrás. null si no hay ninguna */
export function elapsed(p, list, today) {
  const first = firstDate(list);
  if (!first) return null;
  const from = p.from < first ? first : p.from, to = p.to > today ? today : p.to;
  return from <= to ? { from, to } : null;
}

/** Previsión de cierre del mes: lo que llevas + lo que sueles gastar desde este día hasta fin de mes (últimos 12 meses) */
export function forecastMonth(list, today) {
  const m = ym(today), day = Number(today.slice(8, 10));
  const closed = monthRange(list, prevMonth(m)).slice(1).slice(-12); // el primer mes del historial suele ir a medias
  if (closed.length < 3) return null;
  const spent = total(upToDay(inMonth(list, m), day));
  const left = closed.map(k => total(inMonth(list, k).filter(e => Number(e.date.slice(8, 10)) > day)));
  return { spent, value: spent + median(left), low: spent + quantile(left, 0.25), high: spent + quantile(left, 0.75), months: closed.length, day };
}

/** Previsión de cierre del año: lo que llevas + el ritmo diario del último año por los días que quedan */
export function forecastYear(list, today) {
  const y = today.slice(0, 4), back = addDays(today, -364), first = firstDate(list);
  if (!first || dayDiff(today, first) < 90) return null;
  const from = first > back ? first : back;
  const daily = total(inPeriod(list, { from, to: today })) / (dayDiff(today, from) + 1);
  const spent = total(inPeriod(list, { from: `${y}-01-01`, to: today }));
  const daysLeft = dayDiff(`${y}-12-31`, today);
  return { spent, value: Math.round(spent + daily * daysLeft), daysLeft };
}

/** Puesto del mes entre todos (1 = el más alto). El mes en curso se compara a estas alturas */
export function monthRank(list, m, today) {
  const cut = m === ym(today) ? Number(today.slice(8, 10)) : 31;
  const months = monthRange(list, ym(today)).slice(1).filter(k => k !== ym(today) || k === m);
  if (!months.includes(m) || months.length < 4) return null;
  const totals = months.map(k => ({ k, cents: total(upToDay(inMonth(list, k), cut)) }));
  const mine = totals.find(t => t.k === m).cents;
  return { rank: 1 + totals.filter(t => t.cents > mine).length, of: months.length, cut: cut < 31 ? cut : null };
}

/** Rachas de días seguidos sin movimientos */
export function streaks(list, span) {
  if (!span) return { longest: 0, current: 0 };
  const days = byDay(list);
  let run = 0, best = { longest: 0 };
  for (let d = span.from; d <= span.to; d = addDays(d, 1)) {
    if (days.has(d)) run = 0;
    else if (++run > best.longest) best = { longest: run, from: addDays(d, 1 - run), to: d };
  }
  return { ...best, current: run };
}

/** Media por día de la semana, de lunes a domingo */
export function byWeekday(list, span) {
  const out = Array.from({ length: 7 }, () => ({ cents: 0, count: 0, days: 0 }));
  if (!span) return out.map(d => ({ ...d, avg: 0 }));
  for (let d = span.from; d <= span.to; d = addDays(d, 1)) out[(weekday(d) + 6) % 7].days++;
  for (const e of inPeriod(list, span)) { const r = out[(weekday(e.date) + 6) % 7]; r.cents += e.amount_cents; r.count++; }
  return out.map(d => ({ ...d, avg: d.days ? Math.round(d.cents / d.days) : 0 }));
}

/** Total por día del mes (1 a 31) */
export function byMonthDay(list) {
  const out = Array(31).fill(0);
  for (const e of list) out[Number(e.date.slice(8, 10)) - 1] += e.amount_cents;
  return out;
}

/** Estacionalidad: media de cada mes natural frente a la media general (solo meses cerrados) */
export function seasonality(list, today) {
  const months = monthRange(list, prevMonth(ym(today))).slice(1);
  if (months.length < 12) return null;
  const totals = monthTotals(list);
  const mean = sum(months.map(m => totals.get(m) || 0)) / months.length;
  return Array.from({ length: 12 }, (_, i) => {
    const own = months.filter(m => Number(m.slice(5, 7)) === i + 1).map(m => totals.get(m) || 0);
    const avg = own.length ? Math.round(sum(own) / own.length) : 0;
    return { m: i, avg, years: own.length, index: mean ? (avg / mean - 1) * 100 : 0 };
  });
}

const SIZES = [[0, 500, '< 5 €'], [500, 1000, '5–10 €'], [1000, 2000, '10–20 €'], [2000, 5000, '20–50 €'], [5000, 10000, '50–100 €'], [10000, 30000, '100–300 €'], [30000, Infinity, '> 300 €']];
/** Cuántos movimientos hay de cada tamaño y cuánto suman */
export const bySize = list => SIZES.map(([min, max, label]) => {
  const own = list.filter(e => e.amount_cents >= min && e.amount_cents < max);
  return { label, min, max, count: own.length, cents: total(own) };
});

/** Qué parte del total suma el 20 % de movimientos más grandes */
export function top20Share(list) {
  if (list.length < 10) return null;
  const s = list.map(e => e.amount_cents).sort((a, b) => b - a), t = sum(s);
  return t ? (sum(s.slice(0, Math.round(s.length * 0.2))) / t) * 100 : null;
}

/** Notas que más se repiten: veces, total y media */
export function frequent(list, limit = 8) {
  const m = new Map();
  for (const e of list) {
    const k = norm(e.note || '').trim();
    if (!k) continue;
    const r = m.get(k) || { key: k, note: e.note, category_id: e.category_id, count: 0, cents: 0 };
    r.count++; r.cents += e.amount_cents;
    m.set(k, r);
  }
  return [...m.values()].filter(r => r.count > 1).map(r => ({ ...r, avg: Math.round(r.cents / r.count) }))
    .sort((a, b) => b.count - a.count || b.cents - a.cents).slice(0, limit);
}

/** Inflación personal: lo que costaba un apunte repetido en su primer año frente al último (medianas) */
export function ownInflation(list, limit = 8) {
  const m = new Map();
  for (const e of list) {
    const k = `${norm(e.note || '').trim()}|${e.category_id}`;
    if (k.startsWith('|')) continue;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(e);
  }
  const rows = [];
  for (const [key, own] of m) {
    const years = [...new Set(own.map(e => e.date.slice(0, 4)))].sort();
    const at = y => own.filter(e => e.date.startsWith(y)).map(e => e.amount_cents);
    const solid = years.filter(y => at(y).length >= 2); // con un solo apunte no se puede hablar de precio
    if (solid.length < 2) continue;
    const a = solid[0], b = solid.at(-1), before = median(at(a)), now = median(at(b));
    if (!before) continue;
    rows.push({ key, note: own[0].note, category_id: own[0].category_id, from: a, to: b, before, now, change: (now / before - 1) * 100, count: own.length });
  }
  return rows.sort((x, y) => y.count - x.count).slice(0, limit);
}

/** Categorías que más empujan el total arriba o abajo entre dos periodos */
export function movers(listA, listB, tree, divideB = 1) {
  const a = new Map(breakdown(listA, tree).map(r => [r.id, r.cents])), b = new Map(breakdown(listB, tree).map(r => [r.id, r.cents / divideB]));
  return [...new Set([...a.keys(), ...b.keys()])]
    .map(id => ({ id, a: a.get(id) || 0, b: Math.round(b.get(id) || 0), diff: Math.round((a.get(id) || 0) - (b.get(id) || 0)) }))
    .filter(r => r.diff).sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff));
}

const peak = map => [...map].reduce((best, [k, v]) => (!best || v > best.cents ? { key: k, cents: v } : best), null);

/** Récords del periodo */
export function records(list) {
  if (!list.length) return null;
  const weeks = new Map(), perDay = new Map();
  for (const e of list) {
    const w = weekStart(e.date);
    weeks.set(w, (weeks.get(w) || 0) + e.amount_cents);
    perDay.set(e.date, (perDay.get(e.date) || 0) + 1);
  }
  const biggest = list.reduce((m, e) => (e.amount_cents > m.amount_cents ? e : m));
  return { biggest, day: peak(byDay(list)), week: peak(weeks), month: peak(monthTotals(list)), busiest: peak(perDay) };
}

/** Cifras básicas de un periodo; las medias cuentan solo los días ya pasados */
export function figures(list, p, today) {
  const span = elapsed(p, list, today), own = inPeriod(list, p);
  const cents = total(own), days = span ? daysIn(span) : 0, amounts = own.map(e => e.amount_cents);
  const active = new Set(own.map(e => e.date)).size;
  return {
    list: own, span, cents, count: own.length, days, active, quiet: Math.max(0, days - active),
    perDay: days ? Math.round(cents / days) : 0, perMonth: days ? Math.round((cents / days) * 30.4375) : 0,
    ticket: own.length ? Math.round(cents / own.length) : 0, median: median(amounts), max: Math.max(0, ...amounts),
  };
}

/** Las métricas que se pueden fijar en Inicio. value devuelve { v, unit } o null si faltan datos */
export const METRICS = [
  { id: 'perDay', icon: '📆', label: 'Media al día', unit: 'eur2', of: f => f.perDay },
  { id: 'ticket', icon: '🧾', label: 'Media por apunte', unit: 'eur2', of: f => f.ticket },
  { id: 'quiet', icon: '🧘', label: 'Días a cero', unit: 'days', of: f => f.quiet },
  { id: 'streak', icon: '🔥', label: 'Racha más larga a cero', unit: 'days', of: f => streaks(f.list, f.span).longest },
  { id: 'count', icon: '✍️', label: 'Apuntes', unit: 'n', of: f => f.count },
  { id: 'median', icon: '🎯', label: 'Importe típico', unit: 'eur2', of: f => f.median },
  { id: 'max', icon: '🏔️', label: 'El más grande', unit: 'eur', of: f => f.max },
  { id: 'weekend', icon: '🍻', label: 'En fin de semana', unit: 'pct', of: f => (f.cents ? (total(f.list.filter(e => [0, 6].includes(weekday(e.date)))) / f.cents) * 100 : 0) },
  { id: 'top20', icon: '🥧', label: 'Lo que suma el 20 % mayor', unit: 'pct', of: f => top20Share(f.list) },
  { id: 'perMonth', icon: '🗓️', label: 'Ritmo mensual', unit: 'eur', of: f => f.perMonth },
];

/** Frases del mes para Inicio, de más a menos interesante. go indica qué abrir al tocar */
export function highlights(list, m, tree, today, L) {
  const out = [], cur = m === ym(today), cut = cur ? Number(today.slice(8, 10)) : 31;
  const now = upToDay(inMonth(list, m), cut);
  const back = monthRange(list, prevMonth(m)).slice(1).slice(-6);
  if (back.length >= 2 && now.length) {
    const past = back.flatMap(k => upToDay(inMonth(list, k), cut));
    const mv = movers(now, past, tree, back.length);
    for (const r of mv.filter(x => Math.abs(x.diff) >= 1500 && x.id !== 'none').slice(0, 2)) {
      out.push({ id: `mv-${r.id}`, icon: tree.iconOf(r.id), title: tree.nameOf(r.id), diff: r.diff, text: `que tu media de ${back.length} meses`, good: (r.diff > 0) === L.upIsGood, cat: r.id });
    }
  }
  const rank = monthRank(list, m, today);
  if (rank && now.length) {
    const low = rank.of - rank.rank + 1, top = rank.rank <= low;
    out.push({ id: 'rank', icon: '🏅', title: `${top ? rank.rank : low}.º de ${rank.of}`, text: `${top ? L.words.rankHigh : L.words.rankLow}${rank.cut && rank.cut < daysInMonth(Number(m.slice(0, 4)), Number(m.slice(5, 7))) ? ' a estas alturas' : ''}`, go: 'records' });
  }
  const span = elapsed(monthP(m), list, today);
  const st = streaks(now, span);
  if (st.longest >= 2) out.push({ id: 'streak', icon: '🔥', title: `${st.longest} días seguidos`, text: `sin ${L.many}${st.current === st.longest && cur ? ', y sigue la racha' : ''}`, go: 'calendar' });
  const biggest = now.reduce((x, e) => (!x || e.amount_cents > x.amount_cents ? e : x), null);
  if (biggest) out.push({ id: 'big', icon: tree.iconOf(biggest.category_id), title: biggest.note || tree.nameOf(biggest.category_id), cents: biggest.amount_cents, text: `${L.words.biggest.toLowerCase()} del mes`, row: biggest });
  return out;
}
