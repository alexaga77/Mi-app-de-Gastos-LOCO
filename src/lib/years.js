// Con qué años se compara. sel = { mode: 1 | 2 | 3 | 'all' } o { mode: 'custom', years: [2025, 2023] }

/** Años disponibles para comparar con `base`: primero los anteriores (del más cercano al más lejano), luego los posteriores */
export function yearCandidates(years, base) {
  const others = [...new Set(years)].filter(y => y !== base);
  return [...others.filter(y => y < base).sort((a, b) => b - a), ...others.filter(y => y > base).sort((a, b) => a - b)];
}

/** Años elegidos, del más reciente al más antiguo. Nunca vacío: sin historial devuelve el año anterior */
export function pickYears(years, base, sel) {
  const options = yearCandidates(years, base);
  if (!options.length) return [base - 1];
  const custom = sel.mode === 'custom' ? options.filter(y => sel.years.includes(y)) : [];
  const picked = custom.length ? custom : sel.mode === 'all' ? options : options.slice(0, Number(sel.mode) || 1);
  return [...picked].sort((a, b) => b - a);
}

/** Quita o añade un año suelto. No deja la selección vacía */
export function toggleYear(years, base, sel, y) {
  const now = pickYears(years, base, sel);
  const next = now.includes(y) ? now.filter(x => x !== y) : [...now, y];
  return next.length ? { mode: 'custom', years: next } : sel;
}

/** Color fijo por año: no cambia al quitar o poner otros. Del quinto en adelante, gris */
export function yearColor(years, base, y, palette, rest = 'var(--chart-ref)') {
  return palette[Math.max(0, yearCandidates(years, base).indexOf(y))] || rest;
}
