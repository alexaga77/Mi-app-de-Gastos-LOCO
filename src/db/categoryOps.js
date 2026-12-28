// Operaciones del gestor de categorías (todas pasan por save/remove → se sincronizan)
// L = libro (gastos o ingresos): dice en qué tablas se escribe
import { db } from './db.js';
import { save, remove } from './mutations.js';
import { PALETTE } from '../config/defaultCategories.js';
import { norm } from '../lib/text.js';
import { LEDGERS } from '../config/ledgers.js';

const liveBy = async (table, index, value) => (await db[table].where(index).equals(value).toArray()).filter(r => !r.deleted);
const nextPos = siblings => (siblings.length ? Math.max(...siblings.map(s => s.position ?? 0)) + 1 : 0);

export function addCategory(tree, pid, { name, parentId = null, icon, color }, L = LEDGERS.expenses) {
  const siblings = parentId ? tree.subsOf(parentId) : tree.roots;
  return save(L.catTable, {
    profile_id: pid, parent_id: parentId, name: name.trim(),
    icon: parentId ? null : icon || L.newIcon, color: parentId ? null : color || PALETTE[tree.roots.length % PALETTE.length],
    position: nextPos(siblings), archived: false,
  });
}

export const updateCategory = (cat, patch, L = LEDGERS.expenses) => save(L.catTable, { ...cat, ...patch });

/** Sube (-1) o baja (+1) una categoría entre sus hermanas */
export async function reorder(siblings, cat, dir, L = LEDGERS.expenses) {
  const list = [...siblings];
  const i = list.findIndex(c => c.id === cat.id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  const changed = list.map((c, k) => ({ ...c, position: k })).filter((c, k) => siblings.find(s => s.id === c.id).position !== k);
  if (changed.length) await save(L.catTable, changed);
}

/** Cambia de padre (null = pasa a ser principal). Solo para categorías sin subcategorías */
export async function moveTo(tree, cat, parentId, L = LEDGERS.expenses) {
  if (tree.subsOf(cat.id).length) throw new Error('Primero mueve o fusiona sus subcategorías.');
  const siblings = parentId ? tree.subsOf(parentId) : tree.roots;
  const patch = { parent_id: parentId, position: nextPos(siblings) };
  if (!parentId) Object.assign(patch, { icon: cat.icon || L.newIcon, color: cat.color || PALETTE[tree.roots.length % PALETTE.length] });
  await save(L.catTable, { ...cat, ...patch });
}

/** Fusiona `source` en `target`: mueve sus movimientos, accesos rápidos y subcategorías, y borra `source` */
export async function mergeInto(tree, source, target, L = LEDGERS.expenses) {
  if (source.id === target.id) return;
  const subs = tree.subsOf(source.id);
  if (subs.length && target.parent_id) throw new Error('Una categoría con subcategorías solo se puede fusionar con otra principal.');

  const rows = await liveBy(L.table, 'category_id', source.id);
  if (rows.length) await save(L.table, rows.map(e => ({ ...e, category_id: target.id })));

  const shortcuts = (await db[L.quickTable].toArray()).filter(s => !s.deleted && s.category_id === source.id);
  if (shortcuts.length) await save(L.quickTable, shortcuts.map(s => ({ ...s, category_id: target.id })));

  const budgets = L.hasBudgets ? await liveBy('budgets', 'category_id', source.id) : [];
  if (budgets.length) await remove('budgets', budgets);

  // Subcategorías: si el destino ya tiene una con el mismo nombre se fusionan; si no, se mueven
  const targetSubs = tree.subsOf(target.id);
  let pos = nextPos(targetSubs);
  for (const s of subs) {
    const twin = targetSubs.find(t => norm(t.name) === norm(s.name));
    if (twin) await mergeInto({ ...tree, subsOf: () => [] }, s, twin, L);
    else await save(L.catTable, { ...s, parent_id: target.id, position: pos++ });
  }
  await remove(L.catTable, source);
}

/** Borra una categoría sin movimientos ni subcategorías */
export async function deleteCategory(tree, cat, count, L = LEDGERS.expenses) {
  if (count > 0 || tree.subsOf(cat.id).length) throw new Error(`Tiene ${L.many} o subcategorías: fusiónala con otra en lugar de borrarla.`);
  const budgets = L.hasBudgets ? await liveBy('budgets', 'category_id', cat.id) : [];
  if (budgets.length) await remove('budgets', budgets);
  await remove(L.catTable, cat);
}
