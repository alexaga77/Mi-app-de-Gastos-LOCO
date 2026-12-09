// Etiquetas: minúsculas, sin espacios dobles, sin "#"
export const cleanTag = t => t.replace(/^#/, '').trim().toLowerCase().replace(/\s+/g, ' ');

/** Etiquetas más usadas (para sugerir) */
export function popularTags(expenses, limit = 8) {
  const m = new Map();
  for (const e of expenses) for (const t of e.tags || []) m.set(t, (m.get(t) || 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([t]) => t);
}

/** Notas recientes de una categoría (sin repetir) para autocompletar */
export function noteSuggestions(expenses, categoryId, limit = 6) {
  const out = [];
  for (const e of expenses) {
    if (e.category_id !== categoryId || !e.note) continue;
    if (!out.some(n => n.toLowerCase() === e.note.toLowerCase())) out.push(e.note);
    if (out.length >= limit) break;
  }
  return out;
}
