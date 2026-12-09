import { describe, expect, it } from 'vitest';
import { buildTree } from '../src/lib/tree.js';
import { buildDefaultCategories } from '../src/db/seed.js';
import { longestGap, wrappedStats } from '../src/features/wrapped/stats.js';

const cats = buildDefaultCategories('p');
const tree = buildTree(cats);
const id = (parent, sub) => { const r = cats.find(c => !c.parent_id && c.name === parent); return sub ? cats.find(c => c.parent_id === r.id && c.name === sub).id : r.id; };
const e = (date, euros, cat, note = '') => ({ id: `${date}-${euros}-${note}`, date, amount_cents: Math.round(euros * 100), category_id: cat, note, deleted: false });

const rent = id('Vivienda', 'Alquiler'), fuel = id('Coche', 'Gasolina'), coffee = id('Alimentación', 'Cafés trabajo'), food = id('Comer fuera');
const data = [
  e('2025-05-01', 100, fuel),
  ...['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(m => e(`2026-${m}-01`, 400, rent, 'Alquiler piso')),
  e('2026-03-10', 60, fuel, 'Galp'), e('2026-03-10', 5, coffee, 'Café'), e('2026-03-11', 1.5, coffee, 'Café'),
  e('2026-07-20', 45, food, 'Pizza'), e('2026-07-20', 2, coffee, 'Café'),
];

describe('Wrapped', () => {
  const s = wrappedStats(data, tree, 2026);

  it('suma el año y compara con el anterior', () => {
    expect(s.total).toBe(480000 + 6000 + 500 + 150 + 4500 + 200);
    expect(s.prevTotal).toBe(10000);
    expect(s.count).toBe(17);
  });

  it('deja la casa fuera del día más caro, el gasto más gordo y la categoría reina', () => {
    expect(s.categories[0].name).toBe('Vivienda');
    expect(s.top.name).toBe('Coche');
    expect(s.topIsHomeless).toBe(true);
    expect(s.topDay.date).toBe('2026-03-10');
    expect(s.topDay.main.name).toBe('Galp');
    expect(s.biggest.cents).toBe(6000);
  });

  it('cuenta cafés, la nota más repetida y el título', () => {
    expect(s.coffees.count).toBe(3);
    expect(s.topNote.note).toBe('Alquiler piso');
    expect(s.persona.title).toBe('Piloto de gasolinera');
  });

  it('sin gastos del año devuelve vacío', () => {
    expect(wrappedStats(data, tree, 2024).empty).toBe(true);
  });

  it('racha sin gastar, incluyendo el principio y el final del periodo', () => {
    expect(longestGap(['2026-01-05', '2026-01-06'], '2026-01-01', '2026-01-10')).toEqual({ days: 4, start: '2026-01-01', end: '2026-01-04' });
    expect(longestGap(['2026-01-09'], '2026-01-01', '2026-01-10').days).toBe(8);
  });
});
