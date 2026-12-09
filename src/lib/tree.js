/** Árbol de categorías con utilidades de consulta. */
export function buildTree(rows) {
  const byId = new Map(rows.map(c => [c.id, c]));
  const sort = (a, b) => (a.position ?? 0) - (b.position ?? 0) || a.name.localeCompare(b.name, 'es');
  const roots = rows.filter(c => !c.parent_id).sort(sort);
  const children = new Map(roots.map(r => [r.id, rows.filter(c => c.parent_id === r.id).sort(sort)]));
  const rootOf = id => { const c = byId.get(id); return c ? (c.parent_id ? byId.get(c.parent_id) || c : c) : null; };
  return {
    ready: rows.length > 0,
    byId, roots, children,
    active: roots.filter(r => !r.archived),
    rootOf,
    subsOf: id => children.get(id) || [],
    colorOf: id => rootOf(id)?.color || '#94a3b8',
    iconOf: id => rootOf(id)?.icon || '•',
    nameOf: id => byId.get(id)?.name || 'Sin categoría',
    labelOf: id => { const c = byId.get(id); if (!c) return 'Sin categoría'; const p = c.parent_id && byId.get(c.parent_id); return p ? `${p.name} › ${c.name}` : c.name; },
  };
}
