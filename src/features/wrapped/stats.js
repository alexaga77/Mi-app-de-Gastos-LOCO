// Estadísticas del Wrapped: todo sale de los gastos del año, en local
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const norm = s => (s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Equivalencias graciosas: precio aproximado de cada cosa en céntimos
export const EQUIV = { pizza: 1000, cafe: 150, litro: 155, cine: 900, kebab: 700 };

const dayIndex = iso => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 864e5);
const isoOf = idx => new Date(idx * 864e5).toISOString().slice(0, 10);

/** Raíz de una categoría (para agrupar subcategorías) */
function rootOf(tree, id) {
  const c = tree.byId.get(id);
  if (!c) return null;
  return c.parent_id ? tree.byId.get(c.parent_id) || c : c;
}

/** Racha más larga de días seguidos sin gastar dentro de [desde, hasta] */
export function longestGap(dates, from, to) {
  const days = [...new Set(dates)].map(dayIndex).sort((a, b) => a - b);
  let best = { days: 0, start: null, end: null };
  let prev = dayIndex(from) - 1;
  for (const d of [...days, dayIndex(to) + 1]) {
    const gap = d - prev - 1;
    if (gap > best.days) best = { days: gap, start: isoOf(prev + 1), end: isoOf(d - 1) };
    prev = Math.max(prev, d);
  }
  return best;
}

const matches = (e, tree, words) => {
  const text = norm(`${e.note} ${tree.byId.get(e.category_id)?.name || ''}`);
  return words.some(w => text.includes(w));
};

/**
 * Calcula todo lo que enseña el Wrapped.
 * @param expenses gastos vivos del perfil  @param tree árbol de categorías  @param year año a resumir
 * @param today fecha "hasta" para la racha (por defecto, fin de año)
 */
export function wrappedStats(expenses, tree, year, today = `${year}-12-31`) {
  const y = String(year);
  const list = expenses.filter(e => !e.deleted && e.date?.startsWith(y));
  // Si el año aún no ha acabado, se compara con el mismo tramo del año anterior
  const cut = today < `${y}-12-31` ? `${year - 1}${today.slice(4)}` : `${year - 1}-12-31`;
  const prev = expenses.filter(e => !e.deleted && e.date?.startsWith(String(year - 1)) && e.date.slice(0, 10) <= cut);
  const sum = arr => arr.reduce((s, e) => s + e.amount_cents, 0);
  const total = sum(list);
  const prevTotal = sum(prev);
  if (!list.length) return { year, empty: true };

  // Por categoría principal
  const byRoot = new Map();
  for (const e of list) {
    const r = rootOf(tree, e.category_id);
    const key = r?.id || 'none';
    const cur = byRoot.get(key) || { id: key, name: r?.name || 'Sin categoría', icon: r?.icon || '•', color: r?.color || '#94a3b8', cents: 0, count: 0 };
    cur.cents += e.amount_cents; cur.count++;
    byRoot.set(key, cur);
  }
  const categories = [...byRoot.values()].sort((a, b) => b.cents - a.cents).map(c => ({ ...c, pct: (c.cents / total) * 100 }));

  // El alquiler y la casa no tienen gracia: fuera del día más caro, el gasto más gordo y el título
  const isHome = e => { const r = rootOf(tree, e.category_id); return norm(r?.name).includes('vivienda') || norm(tree.byId.get(e.category_id)?.name).includes('alquiler'); };
  const fun = list.filter(e => !isHome(e));
  const funList = fun.length ? fun : list;
  const funCats = categories.filter(c => !norm(c.name).includes('vivienda'));
  const reina = funCats[0] || categories[0];

  // Por día (todos los gastos cuentan para la racha)
  const byDay = new Map();
  for (const e of list) {
    byDay.set(e.date, byDay.get(e.date) || { date: e.date, cents: 0, count: 0, items: [] });
  }
  const funDays = new Map();
  for (const e of funList) {
    const d = funDays.get(e.date) || { date: e.date, cents: 0, count: 0, items: [] };
    d.cents += e.amount_cents; d.count++; d.items.push(e);
    funDays.set(e.date, d);
  }
  const topDayRaw = [...funDays.values()].sort((a, b) => b.cents - a.cents)[0];
  const topDayItem = [...topDayRaw.items].sort((a, b) => b.amount_cents - a.amount_cents)[0];
  const topDay = { date: topDayRaw.date, cents: topDayRaw.cents, count: topDayRaw.count, main: { name: topDayItem.note || tree.byId.get(topDayItem.category_id)?.name || 'algo', cents: topDayItem.amount_cents } };

  // Por mes (solo meses con gastos para el más ahorrador)
  const months = Array.from({ length: 12 }, (_, i) => ({ month: i, name: MONTHS[i], cents: 0 }));
  for (const e of list) months[+e.date.slice(5, 7) - 1].cents += e.amount_cents;
  const active = months.filter(m => m.cents > 0);
  const maxMonth = [...active].sort((a, b) => b.cents - a.cents)[0];
  const minMonth = [...active].sort((a, b) => a.cents - b.cents)[0];

  // Día de la semana más gastón
  const week = Array.from({ length: 7 }, (_, i) => ({ day: WEEKDAYS[i], cents: 0, count: 0 }));
  for (const e of list) { const w = week[new Date(`${e.date}T12:00:00`).getDay()]; w.cents += e.amount_cents; w.count++; }
  const topWeekday = [...week].sort((a, b) => b.count - a.count)[0];

  // Nota más repetida (sin contar vacías)
  const notes = new Map();
  for (const e of list) { const n = (e.note || '').trim(); if (n) { const k = norm(n); const c = notes.get(k) || { note: n, count: 0 }; c.count++; notes.set(k, c); } }
  const topNote = [...notes.values()].sort((a, b) => b.count - a.count)[0] || null;

  // Equivalencias
  const coffees = list.filter(e => matches(e, tree, ['cafe', 'cafeteria']));
  const eatingOut = list.filter(e => { const r = rootOf(tree, e.category_id); return norm(r?.name).includes('comer fuera') || matches(e, tree, ['restaurante', 'mcdonald', 'burger', 'pizza']); });
  const fuel = list.filter(e => matches(e, tree, ['gasolina', 'diesel', 'combustible']));
  const biggest = [...funList].sort((a, b) => b.amount_cents - a.amount_cents)[0];
  const end = today < `${y}-12-31` ? today : `${y}-12-31`;
  const gap = longestGap(list.map(e => e.date), `${y}-01-01`, end);

  const daysInYear = dayIndex(`${y}-12-31`) - dayIndex(`${y}-01-01`) + 1;
  const daysWithSpend = byDay.size;

  return {
    year, empty: false,
    total, prevTotal, change: prevTotal ? ((total - prevTotal) / prevTotal) * 100 : null,
    count: list.length, perDay: Math.round(total / daysInYear), daysWithSpend, daysFree: daysInYear - daysWithSpend,
    categories, top: reina, topIsHomeless: reina !== categories[0],
    topDay, biggest: { name: biggest.note || tree.byId.get(biggest.category_id)?.name, cents: biggest.amount_cents, date: biggest.date },
    months, maxMonth, minMonth, topWeekday, topNote, gap,
    coffees: { count: coffees.length, cents: sum(coffees) },
    eatingOut: { count: eatingOut.length, cents: sum(eatingOut), pizzas: Math.round(sum(eatingOut) / EQUIV.pizza) },
    fuel: { count: fuel.length, cents: sum(fuel), litres: Math.round(sum(fuel) / EQUIV.litro), km: Math.round((sum(fuel) / EQUIV.litro) * 16) },
    persona: personaOf(reina, coffees.length, gap.days),
  };
}

/** Título final según su año */
export function personaOf(top, coffees, gapDays) {
  const n = norm(top?.name);
  if (coffees >= 150) return { title: 'Barista honorífico', line: 'Tu sangre ya es 40 % cafeína.' };
  if (n.includes('coche')) return { title: 'Piloto de gasolinera', line: 'La gasolinera te saluda por tu nombre.' };
  if (n.includes('comer fuera')) return { title: 'Crítico gastronómico', line: 'Tu cocina sigue nueva, sin estrenar.' };
  if (n.includes('alimentacion')) return { title: 'Cliente VIP del súper', line: 'En el súper ya te felicitan la Navidad.' };
  if (n.includes('vivienda')) return { title: 'Señor de la casa', line: 'Tu casero te manda saludos.' };
  if (n.includes('viajes')) return { title: 'Trotamundos', line: 'Tu maleta tiene más sellos que tu pasaporte.' };
  if (n.includes('compras')) return { title: 'Amigo del repartidor', line: 'El de Amazon ya sabe tu horario.' };
  if (n.includes('ocio')) return { title: 'Alma de la fiesta', line: 'Primero lo vives, luego lo apuntas.' };
  if (gapDays >= 10) return { title: 'Monje del ahorro', line: 'Días enteros sin gastar. Respeto.' };
  return { title: 'Contable de élite', line: 'Lo apuntas todo. Hacienda te teme.' };
}
