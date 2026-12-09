import { describe, expect, it } from 'vitest';
import { buildDefaultCategories } from '../src/db/seed.js';
import { buildQuickRows, findCategory } from '../src/db/quickSeed.js';
import { DEFAULT_QUICK } from '../src/config/quickExpenses.js';

describe('gastos rápidos por defecto', () => {
  const cats = buildDefaultCategories('p1');

  it('encuentra todas sus categorías en el árbol por defecto', () => {
    const rows = buildQuickRows('p1', cats);
    expect(rows).toHaveLength(DEFAULT_QUICK.length);
    const sub = id => cats.find(c => c.id === id);
    expect(sub(rows[0].category_id).name).toBe('Gasolina');
    expect(rows.find(r => r.name === 'Alquiler').amount_cents).toBe(38926);
  });

  it('usa ids fijos por perfil para no duplicar entre dispositivos', () => {
    expect(buildQuickRows('p1', cats).map(r => r.id)).toEqual(buildQuickRows('p1', cats).map(r => r.id));
    expect(buildQuickRows('p1', cats)[0].id).toBe('p1-qs-0');
  });

  it('si falta la subcategoría cae en la principal, y si falta todo se omite', () => {
    const noGym = cats.filter(c => c.name !== 'Gimnasio');
    expect(findCategory(noGym, ['Salud y deporte', 'Gimnasio']).name).toBe('Salud y deporte');
    expect(findCategory(cats, ['No existe', 'x'])).toBeNull();
  });
});
