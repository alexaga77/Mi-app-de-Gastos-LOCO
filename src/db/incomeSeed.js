import { db } from './db.js';
import { INCOME_TREE } from '../config/incomeCategories.js';

/** Categorías de ingresos por defecto. Ids fijos por perfil: dos dispositivos crean las mismas */
export function buildIncomeCategories(pid) {
  return INCOME_TREE.flatMap((p, i) => {
    const id = `${pid}-ic-${i}`;
    const base = { profile_id: pid, archived: false, deleted: false };
    return [
      { ...base, id, parent_id: null, name: p.name, icon: p.icon, color: p.color, position: i },
      ...p.subs.map((name, j) => ({ ...base, id: `${id}-${j}`, parent_id: id, name, icon: null, color: null, position: j })),
    ];
  });
}

/** Solo si el perfil nunca ha tenido ninguna. Todo en una transacción para no cruzarse con una bajada de la nube */
export async function seedIncomeCategories(pid) {
  const updated_at = new Date().toISOString();
  const added = await db.transaction('rw', db.income_categories, db.outbox, async () => {
    if (await db.income_categories.where('profile_id').equals(pid).count()) return false;
    const rows = buildIncomeCategories(pid).map(r => ({ ...r, updated_at }));
    await db.income_categories.bulkPut(rows);
    await db.outbox.bulkAdd(rows.map(r => ({ table: 'income_categories', id: r.id, seed: true })));
    return true;
  });
  if (added) window.dispatchEvent(new Event('mg:dirty'));
}
