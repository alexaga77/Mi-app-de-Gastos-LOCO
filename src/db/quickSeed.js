import { db } from './db.js';
import { save } from './mutations.js';
import { DEFAULT_QUICK } from '../config/quickExpenses.js';

const norm = s => (s || '').trim().toLowerCase();

/** Busca la categoría [padre, sub] por nombre; si falta la sub, usa el padre */
export function findCategory(categories, [parent, sub]) {
  const live = categories.filter(c => !c.deleted);
  const root = live.find(c => !c.parent_id && norm(c.name) === norm(parent));
  if (!root) return null;
  return (sub && live.find(c => c.parent_id === root.id && norm(c.name) === norm(sub))) || root;
}

/** Filas de gastos rápidos por defecto. Ids fijos por perfil: dos dispositivos no los duplican */
export function buildQuickRows(pid, categories, list = DEFAULT_QUICK) {
  return list.flatMap((q, i) => {
    const cat = findCategory(categories, q.path);
    return cat ? [{ id: `${pid}-qs-${i}`, profile_id: pid, name: q.name, category_id: cat.id, amount_cents: q.cents, note: q.note, tags: [], position: i }] : [];
  });
}

/** Solo si el perfil nunca ha tenido gastos rápidos (ni borrados): así no reaparecen los que quitó */
export async function seedQuickExpenses(pid) {
  if (!pid) return;
  const existing = await db.shortcuts.where('profile_id').equals(pid).count();
  if (existing) return;
  const categories = await db.categories.where('profile_id').equals(pid).toArray();
  const rows = buildQuickRows(pid, categories);
  if (rows.length) await save('shortcuts', rows);
}
