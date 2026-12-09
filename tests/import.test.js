import { describe, expect, it } from 'vitest';
import { mapLegacy } from '../src/config/legacyMap.js';
import { planImport } from '../src/db/importHistory.js';
import { DEFAULT_TREE } from '../src/config/defaultCategories.js';
import { buildTree } from '../src/lib/tree.js';

function defaultTree() {
  const rows = [];
  DEFAULT_TREE.forEach((p, i) => {
    rows.push({ id: `p${i}`, parent_id: null, name: p.name, position: i });
    p.subs.forEach((s, j) => rows.push({ id: `p${i}s${j}`, parent_id: `p${i}`, name: s, position: j }));
  });
  return buildTree(rows);
}

describe('mapLegacy', () => {
  it('usa la nota para afinar', () => {
    expect(mapLegacy('Alimentación', 'Cafés farma')).toEqual(['Alimentación', 'Cafés trabajo']);
    expect(mapLegacy('Alimentación', 'Mercadona')).toEqual(['Alimentación', 'Supermercado']);
    expect(mapLegacy('Gastos hogar', 'Luz noviembre')).toEqual(['Vivienda', 'Luz']);
    expect(mapLegacy('Transporte', 'Peaje AP9')).toEqual(['Coche', 'Peajes']);
    expect(mapLegacy('Mcfit')).toEqual(['Salud y deporte', 'Gimnasio']);
    expect(mapLegacy('Algo raro')).toEqual(['Algo raro', null]);
  });
  it('todas las equivalencias apuntan a categorías que existen por defecto', () => {
    const tree = defaultTree();
    const olds = ['Alquiler', 'Casa', 'Cafetería', 'Restaurante', 'Mcdonals', 'Gasolina', 'Gastos BMW', 'ITV', 'Peajes', 'Parking', 'Renfe', 'Mcfit', 'Salud', 'Peluquería', 'Rutina', 'Movil', 'Ropa', 'Amazon', 'Regalos', 'Ocio', 'Fiesta', 'Gaming'];
    for (const o of olds) {
      const [p, s] = mapLegacy(o);
      const parent = tree.roots.find(r => r.name === p);
      expect(parent, o).toBeTruthy();
      if (s) expect(tree.subsOf(parent.id).some(x => x.name === s), `${o} → ${s}`).toBe(true);
    }
  });
});

describe('planImport', () => {
  it('agrupa equivalencias y salta duplicados', () => {
    const tree = defaultTree();
    const parsed = { hasSub: false, rows: [
      { date: '2026-12-01', cents: 2340, cat: 'Alimentación', sub: '', note: 'Mercadona', tags: [] },
      { date: '2026-12-01', cents: 2340, cat: 'Alimentación', sub: '', note: 'Mercadona', tags: [] },
      { date: '2026-12-02', cents: 9000, cat: 'Escalada', sub: '', note: '', tags: [] },
    ] };
    // Dos filas iguales en el Excel son dos gastos (p. ej. dos cafés)
    expect(planImport(parsed, tree, []).rows).toHaveLength(3);
    // Si una ya está en la app, solo se salta esa
    const plan = planImport(parsed, tree, [{ date: '2026-12-01', amount_cents: 2340, note: 'mercadona' }]);
    expect(plan.rows).toHaveLength(2);
    expect(plan.duplicates).toBe(1);
    expect(plan.groups.find(g => g.from === 'Escalada')).toMatchObject({ parent: 'Escalada', sub: null, isNew: true });
    expect(plan.groups.find(g => g.from === 'Alimentación')).toMatchObject({ parent: 'Alimentación', sub: 'Supermercado', isNew: false });
  });
});
