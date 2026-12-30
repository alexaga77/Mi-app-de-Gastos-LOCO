// Año entre el cumpleaños anterior y este
export const yearRange = birthday => ({ from: `${Number(birthday.slice(0, 4)) - 1}${birthday.slice(4)}`, to: birthday });

/** Movimientos apuntados en cada uno de los 12 meses entre dos cumpleaños ([from, to)) */
export function monthlyCounts(items, { from, to }) {
  const base = Number(from.slice(0, 4)) * 12 + Number(from.slice(5, 7)) - 1;
  const day = Number(from.slice(8, 10));
  const counts = Array(12).fill(0);
  for (const { date } of items) {
    if (date < from || date >= to) continue;
    const m = Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1 - base;
    counts[Number(date.slice(8, 10)) < day ? m - 1 : m] += 1;
  }
  return counts;
}
