// Importa el historial (Excel de su app anterior o de esta app) en el perfil activo
import { save } from './mutations.js';
import { LEDGERS } from '../config/ledgers.js';
import { PALETTE } from '../config/defaultCategories.js';
import { norm } from '../lib/text.js';
import { newId } from '../lib/format.js';

const signature = (date, cents, note) => `${date}|${cents}|${norm(note)}`;

/** Prepara la importación sin escribir nada: equivalencias, duplicados y totales */
export function planImport(parsed, tree, existing, L = LEDGERS.expenses) {
  // Multiconjunto: dos cafés iguales el mismo día son dos gastos; solo se salta lo que ya está en la app
  const seen = new Map();
  for (const e of existing) { const k = signature(e.date, e.amount_cents, e.note); seen.set(k, (seen.get(k) || 0) + 1); }
  const groups = new Map();
  const rows = [];
  let duplicates = 0;
  for (const r of parsed.rows) {
    const sig = signature(r.date, r.cents, r.note);
    if (seen.get(sig) > 0) { seen.set(sig, seen.get(sig) - 1); duplicates++; continue; }
    const [parent, sub] = parsed.hasSub ? [r.cat || 'Otros', r.sub || null] : L.mapLegacy(r.cat, r.note);
    rows.push({ ...r, parent, sub });
    const key = `${r.cat}→${parent}›${sub || ''}`;
    const g = groups.get(key) || { from: r.cat || '(sin categoría)', parent, sub, count: 0, cents: 0, isNew: !findPath(tree, parent, sub).complete };
    g.count++; g.cents += r.cents;
    groups.set(key, g);
  }
  const years = [...new Set(rows.map(r => r.date.slice(0, 4)))].sort();
  return {
    rows, duplicates, years,
    total: rows.reduce((s, r) => s + r.cents, 0),
    groups: [...groups.values()].sort((a, b) => b.cents - a.cents),
  };
}

function findPath(tree, parentName, subName) {
  const parent = tree.roots.find(c => norm(c.name) === norm(parentName));
  const sub = parent && subName ? tree.subsOf(parent.id).find(c => norm(c.name) === norm(subName)) : null;
  return { parent, sub, complete: !!parent && (!subName || !!sub) };
}

/** Crea las categorías que falten y guarda los gastos o ingresos */
export async function applyImport(plan, tree, pid, L = LEDGERS.expenses) {
  const newCats = [];
  const parents = new Map(tree.roots.map(c => [norm(c.name), c]));
  const subs = new Map();
  let pos = tree.roots.length;

  const parentOf = name => {
    let p = parents.get(norm(name));
    if (!p) {
      p = { id: newId(), profile_id: pid, parent_id: null, name, icon: L.newIcon, color: PALETTE[pos % PALETTE.length], position: pos++, archived: false };
      parents.set(norm(name), p);
      newCats.push(p);
    }
    return p;
  };
  const subOf = (parent, name) => {
    const key = `${parent.id}|${norm(name)}`;
    let s = subs.get(key) || tree.subsOf(parent.id).find(c => norm(c.name) === norm(name));
    if (!s) {
      const siblings = [...tree.subsOf(parent.id), ...newCats.filter(c => c.parent_id === parent.id)];
      s = { id: newId(), profile_id: pid, parent_id: parent.id, name, icon: null, color: null, position: siblings.length, archived: false };
      newCats.push(s);
    }
    subs.set(key, s);
    return s;
  };

  const list = plan.rows.map(r => {
    const parent = parentOf(r.parent);
    const cat = r.sub ? subOf(parent, r.sub) : parent;
    return { profile_id: pid, category_id: cat.id, date: r.date, amount_cents: r.cents, note: r.note, tags: r.tags || [] };
  });

  if (newCats.length) await save(L.catTable, newCats);
  for (let i = 0; i < list.length; i += 500) await save(L.table, list.slice(i, i + 500));
  return { count: list.length, categories: newCats.length };
}
